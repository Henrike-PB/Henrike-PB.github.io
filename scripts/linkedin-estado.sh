#!/usr/bin/env bash
# Estado dos posts do LinkedIn publicado junto com o site, em /linkedin-estado/
# (linkedin.json + imagens). É a "memória" da pipeline: o deploy compara a
# lista nova com a do site no ar e, se a busca falhar, recupera a do site no
# ar em vez da cópia do repositório (que fica velha).
#
#   linkedin-estado.sh decidir    grava publicar=true|false em $GITHUB_OUTPUT
#   linkedin-estado.sh exportar   copia o estado para dist/linkedin-estado/
#
# Env (decidir): EVENTO (github.event_name), BUSCA (outcome da busca), SITE_URL.
set -euo pipefail

JSON=src/data/linkedin.json
IMG=src/assets/linkedin
NOME_IMG='^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$'

baixar_estado() { # $1: pasta destino; baixa json + imagens do site no ar
  local dest=$1 base="$SITE_URL/linkedin-estado"
  mkdir -p "$dest/img"
  curl -fsS --max-time 20 "$base/linkedin.json" -o "$dest/linkedin.json" || return 1
  jq -e 'type == "array" and length > 0' "$dest/linkedin.json" >/dev/null || return 1
  local nome
  for nome in $(jq -r '.[].image // empty' "$dest/linkedin.json"); do
    [[ $nome =~ $NOME_IMG ]] || return 1
    curl -fsS --max-time 20 "$base/img/$nome" -o "$dest/img/$nome" || return 1
  done
}

restaurar() { # $1: pasta baixada -> src/
  local orig=$1
  cp "$orig/linkedin.json" "$JSON"
  find "$IMG" -maxdepth 1 -type f ! -name '.*' -delete
  cp "$orig"/img/* "$IMG"/ 2>/dev/null || true
}

decidir() {
  local no_ar publicar motivo nova antiga="-"
  no_ar=$(mktemp -d)
  nova=$(sha256sum "$JSON" | cut -d' ' -f1)
  if baixar_estado "$no_ar"; then
    antiga=$(sha256sum "$no_ar/linkedin.json" | cut -d' ' -f1)
  else
    no_ar=""
  fi

  if [ "$BUSCA" = "success" ]; then
    if [ "$EVENTO" = "schedule" ] && [ "$nova" = "$antiga" ]; then
      publicar=false; motivo="Nenhum post novo; nada a publicar."
    elif [ "$EVENTO" = "schedule" ]; then
      publicar=true; motivo="Lista de posts mudou; publicando."
    else
      publicar=true; motivo="$EVENTO: sempre publica."
    fi
  elif [ "$EVENTO" = "schedule" ]; then
    publicar=false; motivo="Busca do LinkedIn falhou; o site no ar fica como está."
    echo "::warning::$motivo"
  elif [ -n "$no_ar" ]; then
    restaurar "$no_ar"
    publicar=true; motivo="$EVENTO: busca falhou; publica com os posts que já estavam no ar."
    echo "::warning::$motivo"
  else
    publicar=true; motivo="$EVENTO: busca falhou e o site no ar não respondeu; publica com a cópia do repositório."
    echo "::warning::$motivo"
  fi

  echo "publicar=$publicar" >> "$GITHUB_OUTPUT"
  echo "$motivo"
  {
    echo "## LinkedIn"
    echo "$motivo"
    echo ""
    echo "- assinatura nova: \`${nova:0:12}\`"
    echo "- assinatura no ar: \`${antiga:0:12}\`"
  } >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
}

exportar() {
  local dest=dist/linkedin-estado nome
  mkdir -p "$dest/img"
  cp "$JSON" "$dest/linkedin.json"
  for nome in $(jq -r '.[].image // empty' "$JSON"); do
    cp "$IMG/$nome" "$dest/img/"
  done
}

"$@"
