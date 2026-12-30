import os
from pathlib import Path
from urllib.parse import urlsplit

SECRET_KEY = os.environ["AUTH_SECRET"]
SITE_ORIGIN = os.environ["AUTH_ORIGIN"].rstrip("/")
ALLOWED_HOSTS = [urlsplit(SITE_ORIGIN).hostname, "localhost", "127.0.0.1"]
ROOT_URLCONF = "urls"
INSTALLED_APPS = [
    "django.contrib.auth", "django.contrib.contenttypes", "django.contrib.sessions",
    "django.contrib.admin", "django.contrib.messages", "django.contrib.staticfiles", "identity",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "identity.sessions.ProjectSessions",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
]
DATABASES = {"default": {
    "ENGINE": "django.db.backends.sqlite3",
    "NAME": os.getenv("AUTH_DB", Path(__file__).with_name("accounts.sqlite3")),
}}
AUTH_USER_MODEL = "identity.Account"
AUTHENTICATION_BACKENDS = ["identity.accounts.Backend"]
USE_TZ = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
SESSION_COOKIE_NAME = "authAdminSession"
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SECURE = urlsplit(SITE_ORIGIN).scheme == "https"
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_EXPIRE_AT_BROWSER_CLOSE = False
SESSION_COOKIE_AGE = int(os.getenv("AUTH_IDLE_SECONDS", 30 * 86400))
INTERNAL_KEY = os.environ["AUTH_INTERNAL_KEY"]
if not INTERNAL_KEY or not SECRET_KEY:
    raise ValueError("Empty authentication secret")

STATIC_URL = "/auth-static/"
STATIC_ROOT = Path(__file__).with_name("static")
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages",
    ]},
}]
CSRF_COOKIE_SECURE = SESSION_COOKIE_SECURE
