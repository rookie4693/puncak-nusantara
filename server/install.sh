#!/usr/bin/env bash
# Pemasang server Duel Otak Puncak Nusantara untuk Ubuntu 24.04.
#
# Pemakaian (sebagai root atau dengan sudo):
#   curl -fsSL https://raw.githubusercontent.com/rookie4693/puncak-nusantara/main/server/install.sh | sudo bash -s duel.domainmu.com
#
# Tanpa nama domain, skrip memakai alamat <ip-vps>.sslip.io supaya tetap dapat sertifikat HTTPS.
# Yang dipasang: Node.js dan Caddy dari repositori Ubuntu, layanan systemd "puncak-duel",
# dan Caddy sebagai pintu HTTPS (port 80 dan 443). Aman dijalankan ulang untuk memperbarui server.
set -euo pipefail

REPO_RAW="https://raw.githubusercontent.com/rookie4693/puncak-nusantara/main/server"
ORIGIN="https://rookie4693.github.io"
DIR=/opt/puncak-duel
PORT=8787
DOMAIN="${1:-}"

say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31mGagal: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || die "jalankan dengan sudo."
. /etc/os-release
[ "${ID:-}" = ubuntu ] || die "skrip ini dibuat untuk Ubuntu (terdeteksi: ${PRETTY_NAME:-?})."

say "Memasang paket (curl, Node.js, Caddy)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q curl ca-certificates nodejs npm caddy >/dev/null
node -v

if [ -z "$DOMAIN" ]; then
  IP=$(curl -4 -fsS --max-time 10 https://api.ipify.org || true)
  [ -n "$IP" ] || die "tidak bisa mengetahui IP publik VPS. Jalankan ulang dengan nama domain."
  DOMAIN="$(echo "$IP" | tr . -).sslip.io"
  say "Tanpa domain: memakai $DOMAIN"
fi
echo "$DOMAIN" | grep -Eq '^[a-z0-9.-]+\.[a-z]{2,}$' || die "nama domain tidak valid: $DOMAIN"

say "Memeriksa port 80 dan 443"
BUSY=$(ss -ltnpH '( sport = :80 or sport = :443 )' 2>/dev/null | grep -v '"caddy"' || true)
USE_CADDY=1
if [ -n "$BUSY" ]; then
  USE_CADDY=0
  echo "Port 80/443 sudah dipakai program lain:"; echo "$BUSY"
  echo "Caddy tidak akan diaktifkan. Server duel tetap dipasang di 127.0.0.1:$PORT."
fi

say "Memasang server duel di $DIR"
id puncak >/dev/null 2>&1 || useradd --system --home "$DIR" --shell /usr/sbin/nologin puncak
mkdir -p "$DIR"
for f in duel-server.js package.json package-lock.json; do
  curl -fsSL "$REPO_RAW/$f" -o "$DIR/$f.new" && mv "$DIR/$f.new" "$DIR/$f"
done
cd "$DIR" && npm ci --omit=dev --no-audit --no-fund --loglevel=error
chown -R puncak:puncak "$DIR"

cat > /etc/systemd/system/puncak-duel.service <<UNIT
[Unit]
Description=Puncak Nusantara duel server
After=network.target

[Service]
User=puncak
WorkingDirectory=$DIR
Environment=PORT=$PORT HOST=127.0.0.1 ALLOWED_ORIGINS=$ORIGIN
ExecStart=/usr/bin/node $DIR/duel-server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectControlGroups=true
RestrictSUIDSGID=true
MemoryMax=256M

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now puncak-duel >/dev/null
systemctl restart puncak-duel
sleep 1
curl -fsS "http://127.0.0.1:$PORT/health" >/dev/null || die "server duel tidak menyala. Lihat: journalctl -u puncak-duel -n 50"

if [ "$USE_CADDY" = 1 ]; then
  say "Menyiapkan HTTPS untuk $DOMAIN lewat Caddy"
  CF=/etc/caddy/Caddyfile
  BLOCK="$DOMAIN {
	reverse_proxy 127.0.0.1:$PORT
}"
  if [ -f "$CF" ] && grep -q '^:80' "$CF" && ! grep -q 'reverse_proxy' "$CF"; then
    # Caddyfile bawaan paket (halaman selamat datang): ganti
    cp "$CF" "$CF.bawaan"; echo "$BLOCK" > "$CF"
  elif ! grep -q "^$DOMAIN {" "$CF" 2>/dev/null; then
    printf '\n%s\n' "$BLOCK" >> "$CF"
  fi
  caddy validate --config "$CF" --adapter caddyfile >/dev/null 2>&1 || die "Caddyfile tidak valid. Periksa $CF"
  if command -v ufw >/dev/null && ufw status | grep -q 'Status: active'; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi
  systemctl enable caddy >/dev/null; systemctl reload caddy 2>/dev/null || systemctl restart caddy
  say "Menunggu sertifikat HTTPS (bisa sampai satu menit)"
  OK=0
  for i in $(seq 1 30); do
    if curl -fsS --max-time 5 "https://$DOMAIN/health" >/dev/null 2>&1; then OK=1; break; fi
    sleep 3
  done
  if [ "$OK" = 1 ]; then
    say "Selesai. Server duel aktif."
  else
    echo "Server duel menyala, tapi https://$DOMAIN belum bisa dibuka dari VPS ini."
    echo "Pastikan DNS $DOMAIN mengarah ke IP VPS dan port 80/443 terbuka di firewall penyedia VPS."
    echo "Log Caddy: journalctl -u caddy -n 50"
  fi
  echo
  echo "Alamat server duel:  wss://$DOMAIN/duel"
  echo "Coba di HP:          $ORIGIN/puncak-nusantara/?duel=wss://$DOMAIN/duel"
  echo "Kirim alamat wss:// di atas ke Claude supaya dipasang permanen di gim."
else
  cat <<NGINX

Tambahkan blok ini ke konfigurasi nginx untuk $DOMAIN (di dalam server { ... } yang memakai HTTPS):

    location /duel {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_read_timeout 120s;
    }

Lalu: nginx -t && systemctl reload nginx
Alamat server duel nantinya: wss://$DOMAIN/duel
NGINX
fi
