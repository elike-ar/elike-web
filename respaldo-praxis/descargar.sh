#!/usr/bin/env bash
# Respaldo de lo que PRAXIS sirve hoy para elike.com.ar (todo público).
# Lo corre la acción de GitHub "Respaldo PRAXIS"; también se puede correr a mano desde la raíz del repo.
set -euo pipefail

D="respaldo-praxis/en-vivo"
REF="https://www.elike.com.ar/"
mkdir -p "$D/praxis-cdn" "$D/praxis-ediciones" "$D/media-fijada"

# 1) Script del panel y de los bloques de la web (cargado desde el sello de Tiendanube)
curl -fsSL -H "Referer: $REF" -H "Origin: https://www.elike.com.ar" \
  "https://praxis-cdn.mateo11jesusquiroga.workers.dev/i6s6ap.js" -o "$D/praxis-cdn/i6s6ap.js"

# 2) "Ediciones": textos y configuración de los bloques
curl -fsSL -H "Referer: $REF" -H "Origin: https://www.elike.com.ar" \
  "https://praxis-ediciones.pages.dev/e/i6s6ap" -o "$D/praxis-ediciones/i6s6ap.json"

# 2b) Lista de manuales (sitio aparte de PRAXIS)
mkdir -p "$D/praxis-manuales"
curl -fsSL -H "Referer: $REF" "https://elike-manuales.praxis-estudio.pages.dev/manuales.json" \
  -o "$D/praxis-manuales/manuales.json" || echo "No se pudo bajar manuales.json" >&2

# 3) Fotos, videos y datos con la versión exacta (commit fijado) que usa hoy la web
grep -ohE 'praxis-media@[0-9a-f]{7,40}/[A-Za-z0-9._/-]+' \
  "$D/praxis-cdn/i6s6ap.js" "$D/praxis-ediciones/i6s6ap.json" | sort -u > "$D/media-fijada/lista.txt" || true
while read -r ref; do
  [ -z "$ref" ] && continue
  resto="${ref#praxis-media@}"; commit="${resto%%/*}"; archivo="${resto#*/}"
  mkdir -p "$D/media-fijada/$commit/$(dirname "$archivo")"
  curl -fsSL "https://cdn.jsdelivr.net/gh/mateoquirogav/praxis-media@$commit/$archivo" \
    -o "$D/media-fijada/$commit/$archivo" || echo "No se pudo bajar: $ref" >&2
done < "$D/media-fijada/lista.txt"

# 4) Huellas para comprobar que la copia es idéntica
( cd "$D" && find . -type f ! -name SHA256SUMS ! -name fecha.txt -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
date -u +"%Y-%m-%dT%H:%M:%SZ" > "$D/fecha.txt"
echo "Listo: $(wc -l < "$D/SHA256SUMS") archivos"
