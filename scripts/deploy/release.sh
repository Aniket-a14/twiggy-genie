#!/bin/sh
# Runs on the server: switches to the release in the given folder and waits until it is healthy.
set -eu
release=$1
cd "$release"
ln -sfn /opt/twiggy/.env .env
docker compose -f docker-compose.yml -f infra/compose/production.yml up -d --build --wait --remove-orphans
ln -sfn "$release" /opt/twiggy/current
