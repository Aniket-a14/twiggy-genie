#!/bin/sh
# Run once on a fresh Ubuntu server, as root: installs Docker, adds swap and schedules backups.
set -eu

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq docker.io docker-compose-v2 docker-buildx
usermod -aG docker ubuntu

if [ ! -f /swapfile ]; then
  fallocate -l 4G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

install -d -o ubuntu -g ubuntu -m 750 /opt/twiggy /opt/twiggy/releases /opt/twiggy/backups

cat > /etc/cron.d/twiggy-backup <<'CRON'
30 20 * * * ubuntu /opt/twiggy/current/scripts/deploy/backup.sh >> /opt/twiggy/backups/backup.log 2>&1
CRON
