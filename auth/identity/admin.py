from django.contrib.admin import AdminSite
from django.contrib.auth import logout
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.forms import AdminUserCreationForm, PasswordChangeForm
from django.contrib.auth.views import PasswordChangeView
from django.shortcuts import redirect

from .models import Account


class PasswordChange(PasswordChangeView):
    form_class = PasswordChangeForm

    def form_valid(self, form):
        form.save()
        logout(self.request)
        return redirect("admin:login")


class AccountsSite(AdminSite):
    def password_change(self, request, extra_context=None):
        return PasswordChange.as_view(extra_context=self.each_context(request))(request)


class ProjectAccountForm(AdminUserCreationForm):
    def clean_username(self):
        # The model enforces uniqueness within the selected project.
        return self.cleaned_data["username"]


class AccountAdmin(UserAdmin):
    add_form = ProjectAccountForm
    list_display = ("username", "project", "is_staff", "is_active")
    list_filter = ("project", *UserAdmin.list_filter)

    fieldsets = (*UserAdmin.fieldsets, ("项目账号", {"fields": ("project", "expiresAt")}))
    add_fieldsets = (*UserAdmin.add_fieldsets, ("项目账号", {"fields": ("project", "expiresAt")}))

    def get_readonly_fields(self, request, obj=None):
        return ("project",) if obj and obj.project else ()

    def user_change_password(self, request, id, form_url=""):
        own = str(request.user.pk) == id
        response = super().user_change_password(request, id, form_url)
        if own and request.method == "POST" and response.status_code == 302:
            logout(request)
            return redirect("admin:login")
        return response


site = AccountsSite()
site.register(Account, AccountAdmin)
