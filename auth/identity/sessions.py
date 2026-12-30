from django.conf import settings
from django.contrib.sessions.middleware import SessionMiddleware
from django.urls import Resolver404, resolve


class ProjectSessions(SessionMiddleware):
    """Let Django handle expiry and revocation with one browser cookie per project."""

    def process_request(self, request):
        try:
            project = resolve(request.path_info).kwargs.get("project")
        except Resolver404:
            project = None
        request.project = project
        if project:
            name = settings.SESSION_COOKIE_NAME
            request.COOKIES.pop(name, None)
            key = request.COOKIES.get(project + "Session")
            if key:
                request.COOKIES[name] = key
        super().process_request(request)
        if request.session.session_key and request.session.get("project") != project:
            # A cookie presented to another project must never load or revoke its session.
            request.session = self.SessionStore()

    def process_response(self, request, response):
        response = super().process_response(request, response)
        name = settings.SESSION_COOKIE_NAME
        if request.project and name in response.cookies:
            cookie = response.cookies.pop(name)
            target = request.project + "Session"
            cookie.set(target, cookie.value, cookie.coded_value)
            response.cookies[target] = cookie
        return response
