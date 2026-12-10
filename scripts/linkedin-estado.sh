#!/usr/bin/env bash
# Estado dos posts do LinkedIn publicado junto com o site, em /linkedin-estado/
# (linkedin.json + imagens). É a "memória" da pipeline (carga incremental): o
# deploy parte do estado do site no ar, junta os posts novos e só publica se
# mudou. A cópia do repositório é só o último recurso, se o site não responder.
#
#   linkedin-estado.sh restaurar  traz o estado do site no ar para src/ (antes da
#                                 busca, que junta os posts novos a ele) e grava
#                                 assinatura=<sha256 do ar> em $GITHUB_OUTPUT
#   linkedin-estado.sh decidir    grava publicar=true|false em $GITHUB_OUTPUT
#   linkedin-estado.sh exportar   copia o estado para dist/linkedin-estado/
#
# Env: SITE_URL (restaurar); EVENTO (github.event_name), BUSCA (outcome da
# busca), RESULTADO (nada-novo, se a Apify não tinha nada novo) e NO_AR
# (assinatura do site no ar) em decidir.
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

restaurar() {
  local no_ar
  no_ar=$(mktemp -d)
  if baixar_estado "$no_ar"; then
    cp "$no_ar/linkedin.json" "$JSON"
    find "$IMG" -maxdepth 1 -type f ! -name '.*' -delete
    cp "$no_ar"/img/* "$IMG"/ 2>/dev/null || true
    echo "assinatura=$(sha256sum "$JSON" | cut -d' ' -f1)" >> "$GITHUB_OUTPUT"
    echo "Estado do site no ar restaurado ($(jq length "$JSON") posts)."
  else
    echo "assinatura=" >> "$GITHUB_OUTPUT"
    echo "::warning::Site no ar sem estado do LinkedIn; usando a cópia do repositório."
  fi
}

decidir() {
  local publicar motivo nova
  nova=$(sha256sum "$JSON" | cut -d' ' -f1)

  if [ "$EVENTO" = "push" ]; then
    publicar=true; motivo="push: publica com os posts do site no ar, sem consultar a Apify."
  elif [ "$BUSCA" = "success" ]; then
    if [ "$EVENTO" != "schedule" ]; then
      publicar=true; motivo="$EVENTO: sempre publica."
    elif [ "$nova" = "$NO_AR" ]; then
      publicar=false; motivo="Nenhum post novo; nada a publicar."
    else
      publicar=true; motivo="Lista de posts mudou; publicando."
    fi
  elif [ "$RESULTADO" = "nada-novo" ]; then
    publicar=$([ "$EVENTO" = "schedule" ] && echo false || echo true)
    motivo="Nenhum post novo (a Apify não tinha nada novo desde a última leitura)."
  else
    publicar=$([ "$EVENTO" = "schedule" ] && echo false || echo true)
    motivo="Busca do LinkedIn falhou; os posts do site no ar ficam como estão."
    echo "::warning::$motivo"
  fi

  echo "publicar=$publicar" >> "$GITHUB_OUTPUT"
  echo "$motivo (publicar=$publicar)"
  {
    echo "## LinkedIn"
    echo "$motivo"
    echo ""
    echo "- publicar: $publicar"
    echo "- assinatura nova: \`${nova:0:12}\`"
    echo "- assinatura no ar: \`${NO_AR:0:12}\`"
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
