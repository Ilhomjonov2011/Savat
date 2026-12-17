#!/usr/bin/env bash
# =============================================================================
#  SAVAT: serverga bitta buyruq bilan joylash
#
#    sudo ./deploy.sh            birinchi marta: savollar beradi, hammasini o'zi sozlaydi
#    sudo ./deploy.sh update     yangi kod kelgach: qayta quradi va yangilaydi (savolsiz)
#    sudo ./deploy.sh status     nima ishlayapti
#    sudo ./deploy.sh logs       backend loglari
#
#  Savolsiz (avtomatik) ishga tushirish uchun muhit o'zgaruvchilari:
#    SAVAT_DOMAIN (bo'sh = domensiz HTTP test), SAVAT_ADMIN_PHONE, SAVAT_ADMIN_NAME,
#    SAVAT_ADMIN_EMAIL, SAVAT_ADMIN_PASSWORD, SAVAT_YES=1 (tasdiqlashlarga "ha")
# =============================================================================
set -euo pipefail
cd "$(dirname "$0")"

COMPOSE=(docker compose -f docker-compose.prod.yml --env-file .env.production)
ENV_FILE=.env.production

b()    { printf '\033[1m%s\033[0m\n' "$*"; }
ok()   { printf '\033[32m✔ %s\033[0m\n' "$*"; }
warn() { printf '\033[33m! %s\033[0m\n' "$*"; }
die()  { printf '\033[31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

confirm() { # confirm "Savol" [default y|n]
  local def="${2:-y}" ans
  if [ "${SAVAT_YES:-}" = "1" ]; then [ "$def" = "y" ]; return; fi
  read -r -p "$1 [$( [ "$def" = y ] && echo 'H/y' || echo 'h/Y' )] " ans || true
  ans="${ans:-$def}"
  case "${ans,,}" in y|yes|h|ha) return 0 ;; *) return 1 ;; esac
}

need_root() { [ "$(id -u)" -eq 0 ] || die "Root huquqi kerak: sudo ./deploy.sh"; }

ensure_docker() {
  if ! command -v docker >/dev/null 2>&1; then
    warn "Docker o'rnatilmagan."
    confirm "Docker'ni hozir o'rnataymi? (rasmiy get.docker.com skripti)" y || die "Docker kerak. https://docs.docker.com/engine/install/"
    curl -fsSL https://get.docker.com | sh
  fi
  docker compose version >/dev/null 2>&1 || die "'docker compose' topilmadi. Docker'ni yangilang: https://docs.docker.com/engine/install/"
  systemctl enable --now docker >/dev/null 2>&1 || true
  ok "Docker tayyor: $(docker --version)"
}

# Next.js build 1-2 GB xotirali serverda xotira yetishmay to'xtashi mumkin: swap qo'shamiz
ensure_swap() {
  local mem_mb swap_mb
  mem_mb=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)
  swap_mb=$(awk '/SwapTotal/ {print int($2/1024)}' /proc/meminfo)
  if [ "$mem_mb" -lt 3000 ] && [ "$swap_mb" -lt 1000 ]; then
    warn "Xotira ${mem_mb} MB, swap yo'q. Qurish jarayoni xotira yetmay to'xtashi mumkin."
    if confirm "2 GB swap fayl yaratamizmi? (tavsiya etiladi)" y; then
      if [ ! -f /swapfile ]; then
        fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
        chmod 600 /swapfile && mkswap /swapfile >/dev/null
      fi
      swapon /swapfile 2>/dev/null || true
      grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
      ok "Swap yoqildi"
    fi
  fi
}

server_ip() { curl -4 -fsS --max-time 6 https://api.ipify.org 2>/dev/null || hostname -I 2>/dev/null | awk '{print $1}'; }

rand() { openssl rand -base64 "$1" | tr -d '\n=+/' | cut -c1-"$2"; }

ask() { # ask "Savol" "env-nomi" -> qiymat (env bo'lsa o'shani oladi)
  local name="$2" val
  if [ -n "${!name+x}" ]; then printf '%s' "${!name}"; return; fi
  read -r -p "$1 " val || true
  printf '%s' "$val"
}

create_env() {
  b "Sozlamalar"
  local domain phone name email pass pass2 ip public secure
  domain=$(ask "Domeningiz (masalan savat.uz). Domen hali yo'q bo'lsa, shunchaki Enter bosing (IP orqali HTTP test):" SAVAT_DOMAIN)
  domain=$(printf '%s' "$domain" | tr 'A-Z' 'a-z' | sed -E 's#^https?://##; s#/.*$##; s#^www\.##')
  ip=$(server_ip)
  if [ -n "$domain" ]; then
    [[ "$domain" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || die "Domen noto'g'ri yozilgan: $domain"
    local resolved; resolved=$(getent hosts "$domain" | awk '{print $1}' | head -1 || true)
    if [ -z "$resolved" ]; then warn "$domain hali hech qaysi IP ga yo'naltirilmagan. DNS da A yozuvi: $domain -> $ip bo'lishi kerak."
    elif [ "$resolved" != "$ip" ]; then warn "$domain -> $resolved, lekin bu server IP si $ip. DNS to'g'rimi? (HTTPS sertifikat olinmasligi mumkin)"
    else ok "DNS to'g'ri: $domain -> $ip"; fi
    DOMAIN_VAL="$domain"; public="https://$domain"; secure=true
  else
    warn "Domensiz rejim: sayt http://$ip da ochiladi (HTTPS yo'q). Faqat sinash uchun; haqiqiy foydalanuvchilar uchun domen kerak."
    DOMAIN_VAL=":80"; public="http://$ip"; secure=false
  fi

  name=$(ask "Admin ismi:" SAVAT_ADMIN_NAME); name="${name:-Super Admin}"
  phone=$(ask "Admin telefon raqami (masalan +998 90 123 45 67):" SAVAT_ADMIN_PHONE)
  phone=$(printf '%s' "$phone" | tr -cd '0-9')
  [ "${#phone}" -eq 9 ] && phone="998$phone" # "94 105 63 40" yozilsa ham qabul qilinadi
  [[ "$phone" =~ ^998[0-9]{9}$ ]] || die "Telefon raqam noto'g'ri. Namuna: +998 90 123 45 67"
  email=$(ask "Admin email (ixtiyoriy, Enter bosing o'tkazib yuborish uchun):" SAVAT_ADMIN_EMAIL)
  if [ -n "${SAVAT_ADMIN_PASSWORD:-}" ]; then pass="$SAVAT_ADMIN_PASSWORD"
  else
    read -r -s -p "Admin paroli (kamida 8 belgi, ekranda ko'rinmaydi): " pass; echo
    read -r -s -p "Parolni qayta yozing: " pass2; echo
    [ "$pass" = "$pass2" ] || die "Parollar bir xil emas."
  fi
  [ "${#pass}" -ge 8 ] || die "Parol kamida 8 belgi bo'lsin."
  case "$pass" in *$'\n'*|*'"'*|*"'"*|*'$'*|*'\\'*|*'#'*|*' '*) die "Parolda bo'sh joy va \" ' \$ \\ # belgilari bo'lmasin (sozlama fayliga xavfsiz yozish uchun).";; esac

  umask 077
  cat > "$ENV_FILE" <<ENVEOF
# ./deploy.sh tomonidan yaratildi. SIR: hech kimga bermang va GitHub'ga yuklamang.
DOMAIN=$DOMAIN_VAL
PUBLIC_URL=$public
COOKIE_SECURE=$secure
POSTGRES_PASSWORD=$(rand 32 32)
JWT_ACCESS_SECRET=$(rand 64 64)
ADMIN_NAME=$name
ADMIN_PHONE=$phone
ADMIN_EMAIL=$email
ADMIN_PASSWORD=$pass
ENVEOF
  chmod 600 "$ENV_FILE"
  ok "$ENV_FILE yaratildi (parollar tasodifiy, fayl faqat root uchun ochiq)"
}

maybe_firewall() {
  command -v ufw >/dev/null 2>&1 || return 0
  ufw status 2>/dev/null | grep -q "Status: active" && return 0
  if confirm "Brandmauerni yoqamizmi (faqat 22, 80, 443 portlar ochiq)? SSH ulanishingiz uzilmaydi" n; then
    ufw allow 22/tcp >/dev/null && ufw allow 80/tcp >/dev/null && ufw allow 443/tcp >/dev/null
    ufw --force enable >/dev/null && ok "Brandmauer yoqildi"
  fi
}

wait_healthy() {
  b "Xizmatlar ishga tushishini kutamiz..."
  local i
  for i in $(seq 1 60); do
    if "${COMPOSE[@]}" exec -T api node -e "fetch('http://localhost:4000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then
      ok "Backend ishlayapti"; break
    fi
    [ "$i" -eq 60 ] && { "${COMPOSE[@]}" logs --tail=60 api || true; die "Backend 2 daqiqada ishga tushmadi. Yuqoridagi loglarga qarang."; }
    sleep 2
  done
  for i in $(seq 1 30); do
    if "${COMPOSE[@]}" exec -T web node -e "fetch('http://localhost:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then ok "Sayt ishlayapti"; return; fi
    [ "$i" -eq 30 ] && { "${COMPOSE[@]}" logs --tail=40 web || true; die "Sayt ishga tushmadi."; }
    sleep 2
  done
}

create_admin() {
  grep -q '^ADMIN_PASSWORD=.' "$ENV_FILE" || return 0
  b "Admin hisobi yaratilmoqda..."
  "${COMPOSE[@]}" run --rm api node dist/db/create-admin.js
  sed -i '/^ADMIN_PASSWORD=/d' "$ENV_FILE" # parol endi fayldan ham o'chiriladi
  ok "Admin yaratildi. Parol sozlama faylidan o'chirildi."
}

install_backup_cron() {
  chmod +x deploy/backup.sh deploy/restore.sh 2>/dev/null || true
  if ! command -v crontab >/dev/null 2>&1; then
    warn "cron o'rnatilmagan, avtomatik zaxira yoqilmadi. O'rnatish: apt install -y cron, keyin ./deploy.sh ni qayta ishga tushiring."
    return 0
  fi
  crontab -l 2>/dev/null | grep -q 'deploy/backup.sh' && return 0
  if confirm "Har kuni tunda avtomatik zaxira (backup) olishni yoqamizmi? (juda tavsiya etiladi)" y; then
    (crontab -l 2>/dev/null; echo "15 3 * * * cd $(pwd) && ./deploy/backup.sh >> /var/log/savat-backup.log 2>&1") | crontab -
    ok "Har kuni 03:15 da zaxira olinadi (/var/backups/savat, 14 kun saqlanadi)"
  fi
}

summary() {
  local domain public
  domain=$(grep '^DOMAIN=' "$ENV_FILE" | cut -d= -f2-); public=$(grep '^PUBLIC_URL=' "$ENV_FILE" | cut -d= -f2-)
  echo; b "================ TAYYOR ================"
  echo "Sayt:        $public"
  echo "Admin panel: $public/admin   (kirish: telefon raqam + siz yozgan parol)"
  echo
  if [ "$domain" = ":80" ]; then
    warn "Bu HTTP-test rejimi. Domen olgach: DNS ni sozlang, keyin .env.production da DOMAIN, PUBLIC_URL (https://...) va COOKIE_SECURE=true qiling va './deploy.sh update' ni ishga tushiring."
  else
    echo "HTTPS sertifikat birinchi so'rovda 10-60 soniyada olinadi. Agar sayt ochilmasa: DNS to'g'ri yo'naltirilganini va 80/443 portlar ochiqligini tekshiring."
  fi
  echo
  echo "Yangilash:   sudo ./deploy.sh update"
  echo "Holat:       sudo ./deploy.sh status      Loglar: sudo ./deploy.sh logs"
  echo "Zaxira:      ./deploy/backup.sh           Tiklash: ./deploy/restore.sh <fayl.sql.gz>"
  echo
  warn "Birinchi vazifa: admin panelga kirib kategoriyalar va mahsulotlar qo'shing (bu server bo'sh bazadan boshlanadi)."
}

# ------------------------------------------------------------------ asosiy
case "${1:-install}" in
  status) "${COMPOSE[@]}" ps; exit 0 ;;
  logs)   "${COMPOSE[@]}" logs -f --tail=100 api; exit 0 ;;
  update)
    need_root; [ -f "$ENV_FILE" ] || die "$ENV_FILE topilmadi. Avval './deploy.sh' ni ishga tushiring."
    ensure_docker
    b "Qayta quriladi va yangilanadi (baza va rasmlar saqlanib qoladi)..."
    "${COMPOSE[@]}" up -d --build
    wait_healthy; ok "Yangilandi"; exit 0 ;;
  install) ;;
  *) die "Noma'lum buyruq: $1 (install | update | status | logs)" ;;
esac

need_root
b "SAVAT: serverga joylash"
ensure_docker
ensure_swap
if [ -f "$ENV_FILE" ]; then ok "Mavjud $ENV_FILE ishlatiladi"; else create_env; fi
maybe_firewall
b "Qurilmoqda (birinchi marta 5-10 daqiqa)..."
"${COMPOSE[@]}" up -d --build
wait_healthy
create_admin
install_backup_cron
summary
