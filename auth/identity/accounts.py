from asgiref.sync import sync_to_async
from django.contrib.auth.backends import ModelBackend
from django.utils import timezone

from .models import Account


class Backend(ModelBackend):
    def authenticate(self, request, username=None, password=None, project="", **kwargs):
        if username is None or password is None:
            return None
        try:
            user = Account.objects.get_by_natural_key(username=Account.normalize_username(username), project=project)
        except Account.DoesNotExist:
            Account().set_password(password)
            return None
        if user.check_password(password) and self.user_can_authenticate(user):
            return user

    aauthenticate = sync_to_async(authenticate)

    def user_can_authenticate(self, user):
        return super().user_can_authenticate(user) and (
            user.expiresAt is None or timezone.now() < user.expiresAt
        )


def resolveSession(request, *, active=False):
    user = request.user
    if not user.is_authenticated or user.project != request.project:
        return None
    if active:
        request.session.modified = True
    return {"id": str(user.publicId or user.pk), "account": user.username,
            "expiresAt": user.expiresAt.isoformat() if user.expiresAt else None}
