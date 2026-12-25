#!/bin/sh
# Daily database dump, kept for a week.
set -eu
cd /opt/twiggy/current
file=/opt/twiggy/backups/twiggy-$(date +%F).sql.gz
docker compose exec -T postgres pg_dump -U twiggy -d twiggy | gzip > "$file.part"
mv "$file.part" "$file"
chmod 600 "$file"
find /opt/twiggy/backups -name 'twiggy-*.sql.gz' -mtime +7 -delete
