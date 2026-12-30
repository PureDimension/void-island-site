from identity.admin import site
from django.urls import path, re_path
from identity import views

project = r"(?P<project>lepidEye|aether)"
urlpatterns = [
    path("auth-admin/", site.urls),
    re_path(rf"^api/v1/auth/{project}/session$", views.session),
    path("internal/auth/aether/accounts", views.createAccount, {"project": "aether"}),
    path("internal/auth/aether/accounts/<uuid:publicId>", views.accountExists, {"project": "aether"}),
    re_path(rf"^internal/auth/{project}/activity$", views.activity),
]
