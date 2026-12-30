"""Offline import of legacy train accounts. Default to a read-only preview."""
import argparse
import os
import sys
from collections import Counter
from datetime import timezone as utc
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "auth"))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "settings")
import django
django.setup()

from django.db import connection, transaction
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from identity.models import Account


def migrate(database, apply):
    counts = Counter()
    with connection.cursor() as sql:
        sql.execute("ATTACH DATABASE %s AS train", [str(database.resolve(strict=True))])
        try:
            with transaction.atomic():
                ddl = (root / "server/project/aether/passengers.sql").read_text()
                sql.execute(ddl.replace("EXISTS aetherPassengers", "EXISTS train.aetherPassengers"))
                sql.execute("SELECT uuid, username, password_hash, role, profile, current_avatar, unlocked_avatars, CAST(expired_at AS TEXT) FROM train.users ORDER BY id")
                for account, name, password, role, profile, avatar, avatars, expires in sql.fetchall():
                    admin = role == "admin"
                    deadline = parse_datetime(expires) if expires else None
                    if expires and deadline is None:
                        raise ValueError(f"无法识别账号 {account} 的截止时间")
                    if deadline and timezone.is_naive(deadline):
                        deadline = deadline.replace(tzinfo=utc.utc)
                    if admin and account == "1" and expires and expires.startswith("2099-12-31"):
                        deadline = None  # The original bootstrap administrator used this sentinel.
                    if deadline and deadline <= timezone.now():
                        counts["已过期"] += 1
                        continue
                    sql.execute("SELECT identityId FROM train.aetherPassengers WHERE uuid = %s", [account])
                    linked = sql.fetchone()
                    if linked and Account.objects.filter(pk=linked[0], project="aether", username=account).exists():
                        counts["已导入"] += 1
                        continue
                    sql.execute("SELECT 1 FROM train.aetherPassengers WHERE username = %s", [name])
                    if linked or sql.fetchone() or Account.objects.filter(project="aether", username=account).exists():
                        print(f"账号 {account} 存在关联或昵称冲突，请人工核对")
                        counts["待核对"] += 1
                        continue
                    # Original passwords were stored as plain text. All train admins
                    # receive an unusable password until the owner resets it.
                    user = Account.objects.create_user(project="aether", username=account, password=None if admin else password,
                                                       expiresAt=deadline)
                    sql.execute("""INSERT INTO train.aetherPassengers
                        (identityId, uuid, username, role, profile, currentAvatar, unlockedAvatars)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)""",
                                [str(user.pk), account, name, role, profile, avatar, avatars])
                    counts["管理员待设密码" if admin else "普通账号"] += 1
                if not apply:
                    transaction.set_rollback(True)
        finally:
            sql.execute("DETACH DATABASE train")
    return counts


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    print("正式导入" if args.apply else "迁移预演（回滚所有变更）", dict(migrate(args.database, args.apply)))
