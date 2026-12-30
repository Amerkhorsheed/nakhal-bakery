#!/usr/bin/env bash
# ينشر ملفات البناء فقط، ويبدّل الإصدار بعد نجاح فحص إعدادات الخادم.
set -euo pipefail
cd "$(dirname "$0")/.."
origin="https://nakhal.amerkhorsheed.tech"
target="${1:?Usage: ./deploy/publish.sh user@server}"
folder="apps/nakhal-bakery"
release="$(date -u +%Y%m%dT%H%M%SZ)-$$"
ssh_opts=(-o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=10)
export RSYNC_RSH="ssh ${ssh_opts[*]}"

npm test
SITE_ORIGIN="$origin" npm run build
test -s dist/index.html
test -s dist/menu/index.html
test -s dist/story/index.html
test -s dist/sandwich/hard/plain.html
test -s dist/404.html
test -d dist/assets
ssh "${ssh_opts[@]}" "$target" "
  set -eu
  cd '$folder'
  test -s secrets/cloudflared.token
  mkdir -p site/releases config
  chmod 755 site site/releases config
  mkdir 'site/releases/$release'
"
rsync -rpt --chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r dist/ "$target:$folder/site/releases/$release/"
rsync -pt --chmod=Fu=rw,Fgo=r deploy/compose.yaml "$target:$folder/"
rsync -pt --chmod=Fu=rw,Fgo=r deploy/nginx.conf "$target:$folder/config/"
ssh "${ssh_opts[@]}" "$target" bash -s -- "$folder" "$release" <<'REMOTE'
set -eu
{
cd "$1"
export DEPLOY_UID="$(id -u)" DEPLOY_GID="$(id -g)"
release="$2"
exec 9>.release-lock
flock -x 9
docker compose config -q
docker compose run -T --rm --no-deps --pull never web -t
test -s "site/releases/$release/index.html"
test -s "site/releases/$release/menu/index.html"
test -s "site/releases/$release/story/index.html"
previous=$(readlink site/current || true)
activate() {
    ln -s "$1" "site/candidate-$release"
    mv -Tf "site/candidate-$release" site/current
}
activate "releases/$release"
if ! docker compose up -d --pull never --wait --wait-timeout 60 ||
   ! docker compose exec -T web nginx -c /etc/nakhal/nginx.conf -s reload ||
   ! docker compose exec -T web wget -q -O /dev/null http://127.0.0.1:8080/; then
    if [ -n "$previous" ]; then activate "$previous"; fi
    exit 1
fi
printf 'Active release %s\n' "$(readlink site/current)"
} </dev/null
REMOTE
