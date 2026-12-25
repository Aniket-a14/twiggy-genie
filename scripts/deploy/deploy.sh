#!/bin/sh
# Usage: scripts/deploy/deploy.sh ubuntu@<server> [ssh key]. Deploys the committed code only.
# Roll back with: ssh <server> 'sh /opt/twiggy/releases/<old>/scripts/deploy/release.sh /opt/twiggy/releases/<old>'
set -eu
server=$1
key=${2:-}
remote() { ssh ${key:+-i "$key"} "$server" "$@"; }

git diff --quiet HEAD || { echo "Commit your changes first." >&2; exit 1; }
release=/opt/twiggy/releases/$(git rev-parse --short HEAD)
remote "mkdir -p $release"
git archive HEAD | remote "tar -x -C $release"
remote "sh $release/scripts/deploy/release.sh $release"
echo "Deployed $release"
