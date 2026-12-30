#!/bin/bash
# Install as /usr/local/bin/void-island-deploy for the production webhook.
set -euo pipefail

cd /var/www/void-island-site
exec > >(tee -a deploy_status.log) 2>&1
exec 9>/var/lock/void-island-deploy.lock
flock 9

if [ -f /etc/environment ]; then
    . /etc/environment
fi

echo "[$(date -Is)] DEPLOY START"
test "$(git branch --show-current)" = main
git fetch origin refs/heads/main
git merge --ff-only FETCH_HEAD
test "$(git rev-parse HEAD)" = "$(git rev-parse FETCH_HEAD)"
exec bash ./scripts/deploy-site.sh
