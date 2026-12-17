#!/usr/bin/env bash
# Baza va yuklangan rasmlarning zaxira nusxasi. Har kuni avtomatik ishlaydi (deploy.sh o'rnatadi).
# Qo'lda:  ./deploy/backup.sh      Papka: BACKUP_DIR (odatda /var/backups/savat), 14 kundan eskilari o'chiriladi.
# MUHIM: bu nusxalar shu serverning o'zida turadi. Ularni vaqti-vaqti bilan BOSHQA joyga ko'chirib turing:
#   scp root@SERVER:/var/backups/savat/* ./zaxira/
set -euo pipefail
cd "$(dirname "$0")/.."
DIR="${BACKUP_DIR:-/var/backups/savat}"
DATE=$(date +%F_%H%M)
COMPOSE=(docker compose -f docker-compose.prod.yml --env-file .env.production)
mkdir -p "$DIR"

DB_FILE="$DIR/db-$DATE.sql.gz"
"${COMPOSE[@]}" exec -T postgres pg_dump -U savat savat | gzip > "$DB_FILE"
[ -s "$DB_FILE" ] && [ "$(stat -c %s "$DB_FILE")" -gt 200 ] || { rm -f "$DB_FILE"; echo "XATO: baza zaxirasi bo'sh chiqdi" >&2; exit 1; }

VOL=$(docker volume ls -q | grep -E '(^|_)uploads$' | head -1 || true)
if [ -n "$VOL" ]; then
  docker run --rm -v "$VOL":/data:ro -v "$DIR":/backup alpine tar czf "/backup/uploads-$DATE.tar.gz" -C /data .
fi
find "$DIR" -type f \( -name 'db-*.sql.gz' -o -name 'uploads-*.tar.gz' \) -mtime +14 -delete
echo "Zaxira tayyor: $DB_FILE ($(du -h "$DB_FILE" | cut -f1))"
