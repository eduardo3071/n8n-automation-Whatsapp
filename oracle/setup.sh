#!/usr/bin/env bash
# Instala Ollama + Caddy (HTTPS com chave de acesso) numa VM Ubuntu da Oracle Cloud (Always Free, ARM).
#
# Uso (na VM, como root):
#   sudo DOMAIN=ia.seudominio.com.br bash setup.sh
#   sudo bash setup.sh            # sem DOMAIN: usa <ip-publico>.sslip.io
#
# Variáveis opcionais:
#   DOMAIN          endereço público que o n8n vai usar (padrão: <ip>.sslip.io)
#   OLLAMA_API_KEY  chave exigida pelo proxy (padrão: gerada aleatoriamente)
#   CHAT_MODEL      modelo de conversa  (padrão: qwen2.5:7b)
#   VISION_MODEL    modelo para imagens (padrão: gemma3:4b)
set -euo pipefail

CHAT_MODEL="${CHAT_MODEL:-qwen2.5:7b}"
VISION_MODEL="${VISION_MODEL:-gemma3:4b}"
KEY_FILE=/root/ollama-api-key.txt

log() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mERRO: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "rode com sudo."
command -v apt-get >/dev/null || die "este script é para Ubuntu."

log "Atualizando o sistema"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https openssl iptables-persistent

# ---------- Endereço público ----------
if [ -z "${DOMAIN:-}" ]; then
  PUBLIC_IP="$(curl -fsS https://api.ipify.org)" || die "não consegui descobrir o IP público; informe DOMAIN=..."
  DOMAIN="${PUBLIC_IP//./-}.sslip.io"
fi
log "Endereço público: https://${DOMAIN}"

# ---------- Chave de acesso ----------
if [ -z "${OLLAMA_API_KEY:-}" ]; then
  if [ -s "$KEY_FILE" ]; then
    OLLAMA_API_KEY="$(cat "$KEY_FILE")"
  else
    OLLAMA_API_KEY="$(openssl rand -hex 32)"
  fi
fi
umask 077
printf '%s\n' "$OLLAMA_API_KEY" > "$KEY_FILE"
umask 022

# ---------- Firewall interno da imagem Oracle (bloqueia tudo exceto SSH por padrão) ----------
log "Liberando portas 80 e 443 no firewall da VM"
for port in 80 443; do
  if ! iptables -C INPUT -p tcp -m state --state NEW --dport "$port" -j ACCEPT 2>/dev/null; then
    reject_line="$(iptables -L INPUT --line-numbers -n | awk '$2=="REJECT"{print $1; exit}')"
    if [ -n "$reject_line" ]; then
      iptables -I INPUT "$reject_line" -p tcp -m state --state NEW --dport "$port" -j ACCEPT
    else
      iptables -A INPUT -p tcp -m state --state NEW --dport "$port" -j ACCEPT
    fi
  fi
done
netfilter-persistent save

# ---------- Ollama ----------
if ! command -v ollama >/dev/null; then
  log "Instalando Ollama"
  curl -fsSL https://ollama.com/install.sh | sh
fi

log "Configurando Ollama (somente acesso local, modelos sempre carregados)"
mkdir -p /etc/systemd/system/ollama.service.d
cat > /etc/systemd/system/ollama.service.d/override.conf <<EOF
[Service]
Environment="OLLAMA_HOST=127.0.0.1:11434"
Environment="OLLAMA_KEEP_ALIVE=-1"
Environment="OLLAMA_MAX_LOADED_MODELS=2"
Environment="OLLAMA_NUM_PARALLEL=1"
EOF
systemctl daemon-reload
systemctl enable ollama
systemctl restart ollama

for _ in $(seq 1 30); do
  curl -fsS http://127.0.0.1:11434/api/version >/dev/null 2>&1 && break
  sleep 2
done
curl -fsS http://127.0.0.1:11434/api/version >/dev/null || die "o Ollama não iniciou (veja: journalctl -u ollama)."

log "Baixando modelos: ${CHAT_MODEL} e ${VISION_MODEL} (pode levar alguns minutos)"
ollama pull "$CHAT_MODEL"
[ "$VISION_MODEL" = "$CHAT_MODEL" ] || ollama pull "$VISION_MODEL"

# ---------- Caddy (HTTPS automático + verificação da chave) ----------
if ! command -v caddy >/dev/null; then
  log "Instalando Caddy"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' \
    | gpg --batch --yes --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' \
    > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

log "Configurando Caddy"
cat > /etc/caddy/Caddyfile <<EOF
${DOMAIN} {
	@sem_chave not header Authorization "Bearer ${OLLAMA_API_KEY}"
	respond @sem_chave "Unauthorized" 401

	reverse_proxy 127.0.0.1:11434 {
		# O Ollama recusa pedidos cujo Host não seja local
		header_up Host localhost:11434
		flush_interval -1
	}
}
EOF
chown root:caddy /etc/caddy/Caddyfile
chmod 640 /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl enable caddy
systemctl restart caddy

log "Aquecendo os modelos (primeira resposta é mais lenta)"
for m in "$CHAT_MODEL" "$VISION_MODEL"; do
  curl -fsS http://127.0.0.1:11434/api/generate -d "{\"model\":\"$m\",\"prompt\":\"oi\",\"stream\":false}" >/dev/null || true
done

cat <<EOF

========================================================================
 Pronto! Dados para a credencial "Ollama" no n8n:

   Base URL : https://${DOMAIN}
   API Key  : ${OLLAMA_API_KEY}

 (a chave também ficou salva em ${KEY_FILE})

 Modelos instalados:
   chat   : ${CHAT_MODEL}
   imagem : ${VISION_MODEL}

 Teste de fora da VM (deve listar os modelos):
   curl -H "Authorization: Bearer <API Key>" https://${DOMAIN}/api/tags

 Se o HTTPS não responder, confira as portas 80 e 443 na Security List
 da VCN no painel da Oracle (passo 3 do README).
========================================================================
EOF
