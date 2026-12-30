# 账号服务

独立 Django 应用和 SQLite 库，行为见[认证契约](../docs/auth-contract.md)。蝶眼和天境列车共用认证服务，账号按所属项目独立管理。蝶眼账号由站长创建。天境访客可以自选账号申请永久车票，也可以领取 72 小时临时车票。

## 本地运行

从仓库根目录进入 `auth/` 后执行（Python 3.12+）：

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
export AUTH_SECRET="$(python -c 'import secrets;print(secrets.token_hex(48))')"
export AUTH_INTERNAL_KEY="$(python -c 'import secrets;print(secrets.token_hex(32))')"
export AUTH_ORIGIN=http://localhost:3000
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 127.0.0.1:8011 --insecure
```

在 http://localhost:8011/auth-admin/ 管理用户、截止时间和密码。用登录 API 测试普通用户时，POST 和 DELETE 必须带与 AUTH_ORIGIN 完全相同的 Origin；POST 发送 JSON。无需邮箱。AUTH_DB 可覆盖默认的 accounts.sqlite3，AUTH_IDLE_SECONDS 默认 30 天。维护数据库时定期运行 manage.py clearsessions。

在管理后台创建业务账号时选择所属项目。同名的天境账号和蝶眼账号可以使用不同密码。管理后台的登录账号使用空项目并开启员工权限。升级旧共享库时，原记录、密码和 ID 保留，旧会话失效。对于原有业务账号，先按已核实的归属在后台指定项目，再使用原密码登录。仅访问过某页面或拥有九位数字账号，都不足以判定归属。已分配项目的账号只能在其所属项目中使用。

## 接入

Node 与 Django 使用相同的 AUTH_ORIGIN 和 AUTH_INTERNAL_KEY。Node 默认通过 http://127.0.0.1:8011 访问认证服务，可用 AUTH_SERVICE_URL 指定其他内网地址。蝶眼从业务库 lepid_eye_account_roles 按 account_id 读取 low、medium、high 或 creator 权限，未分配的账号使用 low。旧链接中的 key 已停用。

公开会话路径为 /api/v1/auth/{project}/session，project 取 lepidEye 或 aether。GET 仅读，POST 登录，DELETE 撤销本设备。业务后端可向仅限内网的 POST /internal/auth/{project}/activity 转发当前 Cookie，设置 X-Auth-Service 为 AUTH_INTERNAL_KEY。返回同样的 {user}；有效活动返回的新 Set-Cookie 要传给浏览器。天境在已认证的 Socket 操作中续期，浏览器收到通知后通过 GET 和 X-Sync-Expiry: 1 取回数据库中的现有截止时间。心跳、刷新和读取身份沿用原截止时间。受信业务服务可调用 POST /internal/auth/aether/accounts 创建天境账号并建立会话，expiresAt 为空时账号长期有效。浏览器传入的活动标记一律无效。

部署时只在回环地址提供 WSGI 应用 wsgi:application，通过同源 HTTPS 反向代理开放公共路径，保留原始 Host。管理后台仅向维护者开放，/internal/ 不得转发到公网。生产固定两个独立密钥，设置 HTTPS 的 AUTH_ORIGIN，collectstatic 后由代理提供 /auth-static/。绑定单 worker，登录限流使用进程内缓存（每来源地址每分钟 30 次）；如果代理隐藏了客户端 IP，此限制会成为共享预算，应在可信入口配置按真实客户端的限流。SQLite 文件和备份限服务用户访问。

生产使用 [void-island-auth.service](void-island-auth.service)。以 `void-island-auth` 系统用户运行，Python 虚拟环境在 `/opt/void-island-auth/venv`，其中安装本目录依赖和 Gunicorn。将 `AUTH_ORIGIN`、`AUTH_SERVICE_URL`、`AUTH_INTERNAL_KEY` 写入 `/etc/void-island-auth-shared.env`。将 `AUTH_SECRET` 和 `AUTH_DB=/var/lib/void-island-auth/accounts.sqlite3` 写入 `/etc/void-island-auth.env`。两个文件仅允许 root 读取。启用服务后，网站部署会依次构建应用、重启认证服务并运行数据库迁移、重启网站、检查两个项目的会话接口。

## 验证

在已设置上述环境变量的终端运行 python manage.py test。测试使用独立测试数据库。
