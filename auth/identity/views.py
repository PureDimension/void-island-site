import json
from uuid import UUID

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.contrib.sessions.models import Session
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.utils.http import http_date
from django.http import JsonResponse, HttpResponse
from django.utils.crypto import constant_time_compare
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods, require_POST

from .accounts import resolveSession
from .models import Account


def error(status, code, message):
    return JsonResponse({"error": {"code": code, "message": message}}, status=status)


def overLimit(request, operation, limit):
    key = operation + ":" + request.META.get("REMOTE_ADDR", "")
    if cache.add(key, 1, 60):
        return False
    try:
        return cache.incr(key) > limit
    except ValueError:
        return False  # The one-minute window expired between the two cache calls.


def trusted(request):
    return constant_time_compare(request.headers.get("X-Auth-Service", ""), settings.INTERNAL_KEY)


@csrf_exempt
@never_cache
@require_http_methods(["GET", "POST", "DELETE"])
def session(request, project):
    if request.method == "GET":
        user = resolveSession(request)
        response = JsonResponse({"user": user})
        # Socket actions can extend the database session. Mirror its actual deadline
        # into the browser cookie without extending the session on a read.
        if user and request.headers.get("X-Sync-Expiry") == "1":
            key = request.session.session_key
            deadline = Session.objects.filter(pk=key).values_list("expire_date", flat=True).first()
            if deadline:
                response.set_cookie(settings.SESSION_COOKIE_NAME, key, expires=http_date(deadline.timestamp()),
                                    secure=settings.SESSION_COOKIE_SECURE, httponly=True,
                                    samesite=settings.SESSION_COOKIE_SAMESITE)
        return response
    # Require an exact browser Origin on every public mutation, including login.
    if request.headers.get("Origin") != settings.SITE_ORIGIN:
        return error(403, "invalidOrigin", "请求来源无效")
    if request.method == "DELETE":
        logout(request)
        return HttpResponse(status=204)
    try:
        if request.content_type != "application/json":
            raise ValueError
        data = json.loads(request.body)
        if not isinstance(data, dict) or set(data) != {"account", "password"} or not all(
            isinstance(value, str) and value for value in data.values()
        ):
            raise ValueError
    except (TypeError, ValueError):
        return error(400, "invalidRequest", "需要账号和密码")

    # One worker, fixed one-minute window. Never trust a browser-supplied forwarded IP.
    if overLimit(request, "login", 30):
        return error(429, "rateLimited", "尝试过于频繁")
    user = authenticate(request, project=project, username=data["account"], password=data["password"])
    if user is None:
        return error(401, "invalidCredentials", "账号或密码无效")
    login(request, user)
    request.session["project"] = project
    return JsonResponse({"user": resolveSession(request)})


@csrf_exempt
@never_cache
@require_POST
def activity(request, project):
    if not trusted(request):
        return error(403, "forbidden", "仅限服务端调用")
    return JsonResponse({"user": resolveSession(request, active=True)})


@csrf_exempt
@never_cache
@require_POST
def createAccount(request, project):
    if not trusted(request):
        return error(403, "forbidden", "仅限服务端调用")
    if request.user.is_authenticated:
        return error(409, "alreadySignedIn", "请先退出当前账号")
    if overLimit(request, "issue", 10):
        return error(429, "rateLimited", "领取过于频繁")
    try:
        data = json.loads(request.body)
        publicId = UUID(data["publicId"]) if "publicId" in data else None
        name, password, expiry = data["account"], data["password"], data["expiresAt"]
        if not all(isinstance(v, str) and v for v in (name, password)):
            raise ValueError
        name = Account.normalize_username(name)
        Account._meta.get_field("username").clean(name, None)
        deadline = parse_datetime(expiry) if expiry is not None else None
        if expiry is not None and (deadline is None or deadline <= timezone.now()):
            raise ValueError
    except ValidationError:
        return error(400, "invalidAccount", "账号最多 150 个字符，可使用文字、数字及 @ . + - _")
    except (ValueError, TypeError, KeyError, AttributeError):
        return error(400, "invalidRequest", "账号参数有误")
    try:
        with transaction.atomic():
            user = Account.objects.create_user(project=project, username=name, password=password, expiresAt=deadline, publicId=publicId)
            login(request, user)
            request.session["project"] = project
    except IntegrityError:
        return error(409, "accountTaken", "账号已被占用")
    return JsonResponse({"user": resolveSession(request)}, status=201)

@never_cache
@require_http_methods(["GET"])
def accountExists(request, project, publicId):
    if not trusted(request):
        return error(403, "forbidden", "仅限服务端调用")
    return JsonResponse({"exists": Account.objects.filter(project=project, publicId=publicId).exists()})
