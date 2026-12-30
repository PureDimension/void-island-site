import uuid

from asgiref.sync import sync_to_async
from django.contrib.auth.models import AbstractUser, UserManager
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.db import models
from django.utils.crypto import salted_hmac


class AccountManager(UserManager):
    def get_by_natural_key(self, username, project=""):
        return self.get(project=project, username=username)

    aget_by_natural_key = sync_to_async(get_by_natural_key)


class Account(AbstractUser):
    projects = (("lepidEye", "蝶眼"), ("aether", "天境列车"))
    username = models.CharField("账号", max_length=150, validators=[UnicodeUsernameValidator()])
    project = models.CharField("所属项目", max_length=20, choices=projects, blank=True, default="")
    objects = AccountManager()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["project", "username"], name="uniqueProjectAccount")]

    publicId = models.UUIDField(null=True, unique=True, editable=False)
    expiresAt = models.DateTimeField(null=True, blank=True)
    generation = models.UUIDField(default=uuid.uuid4, editable=False)
    REQUIRED_FIELDS = []

    def natural_key(self):
        return (self.username, self.project)

    def save(self, *args, **kwargs):
        fields = kwargs.get("update_fields")
        if not self.is_active and (fields is None or "is_active" in fields):
            self.generation = uuid.uuid4()
            if fields is not None:
                kwargs["update_fields"] = set(fields) | {"generation"}
        super().save(*args, **kwargs)

    def _get_session_auth_hash(self, secret=None):
        # Both password changes and disabling the account invalidate every prior session.
        return salted_hmac("island.auth.session", f"{self.project}:{self.generation}:{self.password}",
                           secret=secret, algorithm="sha256").hexdigest()
