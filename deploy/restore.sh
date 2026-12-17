#!/usr/bin/env bash
# Bazani zaxira fayldan tiklash.   ./deploy/restore.sh /var/backups/savat/db-2026-12-20_0315.sql.gz
# OGOHLANTIRISH: hozirgi baza to'liq o'chirilib, fayldagi holat tiklanadi.
set -euo pipefail
cd "$(dirname "$0")/.."
FILE="${1:-}"
[ -f "$FILE" ] || { echo "Foydalanish: ./deploy/restore.sh <db-....sql.gz>" >&2; exit 1; }
COMPOSE=(docker compose -f docker-compose.prod.yml --env-file .env.production)
echo "DIQQAT: hozirgi baza o'chiriladi va $FILE dagi holat tiklanadi."
read -r -p "Davom etish uchun HA deb yozing: " ans
[ "$ans" = "HA" ] || { echo "Bekor qilindi."; exit 1; }

"${COMPOSE[@]}" stop api web
"${COMPOSE[@]}" exec -T postgres psql -U savat -d postgres -c "DROP DATABASE IF EXISTS savat WITH (FORCE);" -c "CREATE DATABASE savat OWNER savat;"
gunzip -c "$FILE" | "${COMPOSE[@]}" exec -T postgres psql -U savat -d savat -v ON_ERROR_STOP=1 >/dev/null
"${COMPOSE[@]}" start api web
echo "Tiklandi. Rasmlarni tiklash kerak bo'lsa: docker run --rm -v <hajm>_uploads:/data -v \$(pwd):/b alpine tar xzf /b/uploads-....tar.gz -C /data"
