#!/bin/bash
set -euo pipefail

set -a
if [ -f /etc/void-island-site.env ]; then
    . /etc/void-island-site.env
fi
. /etc/void-island-auth-shared.env
set +a

commit=$(git rev-parse --short HEAD)
echo "[$(date -Is)] Building $commit"
bash ./commit-log-generate.sh
npm ci --include=dev --no-audit --no-fund
npm run build

/opt/void-island-auth/venv/bin/pip --disable-pip-version-check --no-input install -r auth/requirements.txt
systemctl restart void-island-auth.service

check() {
    curl --fail --silent --show-error --retry 5 --retry-connrefused --max-time 3 "$1" >/dev/null
}

check "$AUTH_SERVICE_URL/api/v1/auth/aether/session"

export NODE_ENV=production
if pm2 describe void-island >/dev/null 2>&1; then
    pm2 restart void-island --update-env
else
    pm2 start server.js --name void-island --node-args="--max-old-space-size=1024"
fi

site="http://127.0.0.1:${PORT:-3000}"
check "$site/api/v1/home"
check "$site/api/v1/auth/aether/session"
check "$site/api/v1/auth/lepidEye/session"
pm2 save
echo "[$(date -Is)] DEPLOY SUCCESS (Commit: $commit)"
