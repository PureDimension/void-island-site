from datetime import timedelta
from uuid import uuid4

from django.conf import settings
from django.contrib.auth import aauthenticate
from django.contrib.sessions.models import Session
from django.core.cache import cache
from django.test import Client, TestCase
from django.utils import timezone

from .models import Account

URL = "/api/v1/auth/aether/session"
EYE = "/api/v1/auth/lepidEye/session"
ACTIVITY = "/internal/auth/aether/activity"


class SessionContract(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = Account.objects.create_user(project="aether", username="permanent-name", password="example password")

    def setUp(self):
        cache.clear()
        self.browser = Client(enforce_csrf_checks=True)

    def signin(self, browser, url=URL, **changes):
        data = {"account": self.user.username, "password": "example password", **changes}
        return browser.post(url, data, content_type="application/json", HTTP_ORIGIN=settings.SITE_ORIGIN)

    def test_login_and_single_device_logout(self):
        second = Client()
        self.assertEqual(self.signin(self.browser).json()["user"]["account"], self.user.username)
        cookie = self.browser.cookies["aetherSession"].value
        self.assertTrue(self.browser.cookies["aetherSession"]["httponly"])
        self.signin(second)
        for _ in range(2):
            self.assertEqual(self.browser.delete(URL, HTTP_ORIGIN=settings.SITE_ORIGIN).status_code, 204)
        self.browser.cookies["aetherSession"] = cookie
        self.assertIsNone(self.browser.get(URL).json()["user"])
        self.assertEqual(second.get(URL).json()["user"]["id"], str(self.user.pk))

    def test_read_and_activity(self):
        self.signin(self.browser)
        row = Session.objects.get()
        near = timezone.now() + timedelta(seconds=60)
        Session.objects.update(expire_date=near)
        self.browser.get(URL + "?active=true")
        self.assertEqual(self.browser.post(ACTIVITY).status_code, 403)
        mirrored = self.browser.get(URL, HTTP_X_SYNC_EXPIRY="1")
        self.assertIn("aetherSession", mirrored.cookies)
        row.refresh_from_db()
        self.assertEqual(row.expire_date, near)
        response = self.browser.post(ACTIVITY, HTTP_X_AUTH_SERVICE=settings.INTERNAL_KEY)
        self.assertIsNotNone(response.json()["user"])
        self.assertIn("aetherSession", response.cookies)
        row.refresh_from_db()
        self.assertGreater(row.expire_date, near)
        Session.objects.update(expire_date=timezone.now())
        self.assertIsNone(self.browser.post(ACTIVITY, HTTP_X_AUTH_SERVICE=settings.INTERNAL_KEY).json()["user"])

    def test_ticket_expiry(self):
        ticket = Account.objects.create_user(project="aether", username="123456789", password="example password",
                                            expiresAt=timezone.now() + timedelta(hours=72))
        self.assertEqual(self.signin(self.browser, account=ticket.username).status_code, 200)
        Account.objects.filter(pk=ticket.pk).update(expiresAt=timezone.now())
        self.assertIsNone(self.browser.post(ACTIVITY, HTTP_X_AUTH_SERVICE=settings.INTERNAL_KEY).json()["user"])
        self.assertEqual(self.signin(self.browser, account=ticket.username).status_code, 401)

    def test_revocation_survives_reactivation(self):
        self.signin(self.browser)
        self.user.is_active = False
        self.user.save()
        self.user.is_active = True
        self.user.save()
        self.assertIsNone(self.browser.get(URL).json()["user"])
        self.signin(self.browser)
        self.user.set_password("a new password")
        self.user.save()
        self.assertIsNone(self.browser.get(URL).json()["user"])
        self.assertEqual(self.signin(self.browser).status_code, 401)

    def test_origin_payload_and_limit(self):
        self.assertEqual(self.browser.post(URL).status_code, 403)
        self.assertEqual(self.browser.post(URL, HTTP_ORIGIN=settings.SITE_ORIGIN).status_code, 400)
        cache.set("login:127.0.0.1", 30, 60)
        self.assertEqual(self.signin(self.browser).status_code, 429)

    def test_admin_changes_own_password(self):
        admin = Account.objects.create_superuser(username="admin", password="example password")
        other = Client()
        for device in (self.browser, other):
            self.assertTrue(device.login(username=admin.username, password="example password"))
        # Django's default admin keeps the changing device signed in; our contract revokes both.
        response = other.post("/auth-admin/password_change/", {
            "old_password": "example password", "new_password1": "new long password",
            "new_password2": "new long password",
        })
        self.assertEqual(response.status_code, 302)
        for device in (self.browser, other):
            self.assertEqual(device.get("/auth-admin/").status_code, 302)

    def test_internal_account_provisioning(self):
        deadline = timezone.now() + timedelta(hours=72)
        data = {"account": "123456789", "password": "generated secret", "expiresAt": deadline.isoformat()}
        url = "/internal/auth/aether/accounts"
        def issue(browser, **headers):
            return browser.post(url, data, content_type="application/json", **headers)
        internal = {"HTTP_X_AUTH_SERVICE": settings.INTERNAL_KEY}
        self.assertEqual(issue(self.browser).status_code, 403)
        result = issue(self.browser, **internal)
        self.assertEqual(result.status_code, 201)
        self.assertEqual(self.browser.get(URL).json()["user"]["expiresAt"], deadline.isoformat())
        self.assertTrue(Account.objects.get(username=data["account"]).check_password(data["password"]))
        self.assertEqual(issue(self.browser, **internal).json()["error"]["code"], "alreadySignedIn")
        self.assertEqual(issue(Client(), **internal).json()["error"]["code"], "accountTaken")
        cache.set("issue:127.0.0.1", 10, 60)
        self.assertEqual(issue(Client(), **internal).status_code, 429)

    def test_permanent_ticket_creation_and_login(self):
        url = "/internal/auth/aether/accounts"
        data = {"account": "星车Ａ", "password": "ticket password", "expiresAt": None, "publicId": str(uuid4())}
        Account.objects.create_user(project="lepidEye", username="星车A", password="eye password")

        def issue(browser, **changes):
            return browser.post(url, {**data, **changes}, content_type="application/json",
                                HTTP_X_AUTH_SERVICE=settings.INTERNAL_KEY)

        self.assertEqual(issue(self.browser, account="空 格").status_code, 400)
        result = issue(self.browser)
        self.assertEqual(result.status_code, 201)
        user = result.json()["user"]
        self.assertEqual(user["account"], "星车A")
        self.assertEqual(user["id"], data["publicId"])
        statusUrl = url + "/" + user["id"]
        self.assertEqual(Client().get(statusUrl).status_code, 403)
        self.assertTrue(Client().get(statusUrl, HTTP_X_AUTH_SERVICE=settings.INTERNAL_KEY).json()["exists"])
        self.assertIsNone(user["expiresAt"])
        self.assertEqual(self.browser.get(URL).json()["user"], user)
        self.assertIsNone(self.browser.get(EYE).json()["user"])
        self.assertEqual(issue(Client(), password="different").json()["error"]["code"], "accountTaken")
        self.browser.delete(URL, HTTP_ORIGIN=settings.SITE_ORIGIN)
        self.assertEqual(self.signin(self.browser, account=data["account"], password=data["password"]).json()["user"], user)
        self.assertEqual(self.signin(Client(), EYE, account=user["account"], password=data["password"]).status_code, 401)
        saved = Account.objects.get(publicId=user["id"])
        self.assertTrue(saved.check_password(data["password"]))
        self.assertFalse(saved.is_staff or saved.is_superuser)

    def test_project_accounts_and_sessions_are_independent(self):
        eye = Account.objects.create_user(project="lepidEye", username=self.user.username, password="eye password")
        browser = self.browser
        self.assertEqual(self.signin(browser, EYE).status_code, 401)
        self.assertEqual(self.signin(browser, URL, password="eye password").status_code, 401)
        self.assertEqual(self.signin(browser).status_code, 200)
        self.assertIsNone(browser.get(EYE).json()["user"])
        # Even a misplaced cookie cannot read, renew or log out the original session.
        browser.cookies["lepidEyeSession"] = browser.cookies["aetherSession"].value
        self.assertIsNone(browser.get(EYE).json()["user"])
        response = browser.post("/internal/auth/lepidEye/activity", HTTP_X_AUTH_SERVICE=settings.INTERNAL_KEY)
        self.assertIsNone(response.json()["user"])
        browser.delete(EYE, HTTP_ORIGIN=settings.SITE_ORIGIN)
        self.assertEqual(browser.get(URL).json()["user"]["id"], str(self.user.pk))
        self.assertEqual(self.signin(browser, EYE, password="eye password").status_code, 200)
        browser.delete(URL, HTTP_ORIGIN=settings.SITE_ORIGIN)
        self.assertIsNone(browser.get(URL).json()["user"])
        self.assertEqual(browser.get(EYE).json()["user"]["id"], str(eye.pk))

    async def test_async_login_uses_the_same_project_lookup(self):
        username = self.user.username
        eye = await Account.objects.acreate_user(project="lepidEye", username=username, password="eye password")
        self.assertEqual(await aauthenticate(project="lepidEye", username=username, password="eye password"), eye)
        self.assertIsNone(await aauthenticate(project="aether", username=username, password="eye password"))
        self.assertIsNone(await aauthenticate(username=username, password="eye password"))

    def test_unassigned_account_requires_review(self):
        unknown = Account.objects.create_user(username="legacy", password="previous password")
        for url in (URL, EYE):
            self.assertEqual(self.signin(self.browser, url, account=unknown.username, password="previous password").status_code, 401)
