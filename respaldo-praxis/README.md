# Respaldo de lo que hoy sirve PRAXIS para elike.com.ar

Copia de seguridad, hecha el 04/12/2026, de todo lo público que la web de ELIKE carga desde servicios de PRAXIS. **No cambia nada de la web**: la tienda sigue cargando lo de PRAXIS. Esto sirve para que, si un servicio de ellos se cae o se da de baja, ELIKE tenga con qué levantarla, y es la base para mudarlo a `app.elike.com.ar`.

## Qué hay

| Carpeta | Qué es | De dónde sale |
|---|---|---|
| `praxis-media/elike/` | Fotos, videos, logo y datos (`elike-datos.json`, `elike-ficha.json`) de ELIKE, versión más nueva | Carpeta `elike/` del repo público `github.com/mateoquirogav/praxis-media` (commit en `COMMIT_ORIGEN.txt`). El repo es compartido con otros clientes de PRAXIS: se copió **solo** la carpeta de ELIKE. |
| `en-vivo/praxis-cdn/i6s6ap.js` | Script del panel de instalaciones y de los bloques de la web (compara-ficha, hero, etc.) | `praxis-cdn.mateo11jesusquiroga.workers.dev/i6s6ap.js` |
| `en-vivo/praxis-ediciones/i6s6ap.json` | "Ediciones": textos y configuración de los bloques | `praxis-ediciones.pages.dev/e/i6s6ap` |
| `en-vivo/praxis-manuales/manuales.json` | Lista de manuales que muestra la web | `elike-manuales.praxis-estudio.pages.dev/manuales.json` |
| `en-vivo/media-fijada/<commit>/…` | Los archivos de `praxis-media` en la versión exacta (commit fijado) que usa hoy la web | jsDelivr, a partir de las referencias dentro del script y las ediciones |
| `en-vivo/SHA256SUMS`, `en-vivo/fecha.txt` | Huellas y fecha de la descarga | — |

`en-vivo/` lo baja la acción **Respaldo PRAXIS** (`.github/workflows/respaldo-praxis.yml` + `descargar.sh`). Para actualizarlo: pestaña *Actions* → *Respaldo PRAXIS* → *Run workflow* (rama `respaldo-praxis`).

## Lo que este respaldo NO tiene

- El **código fuente** sin minificar del script (lo público es la versión compilada: se puede alojar tal cual, pero modificarla es lento y riesgoso).
- La lógica del lado del servidor del Worker de Cloudflare, sus variables y secretos, si los hubiera.
- La herramienta con la que PRAXIS edita las "ediciones".

Eso hay que pedírselo a PRAXIS.

## Datos de control (04/12/2026, desde el navegador)

- `i6s6ap.js`: 723.670 caracteres, SHA-256 empieza con `47fbe52a035dbeb0`.
- `i6s6ap` (ediciones): 1.337 caracteres, SHA-256 empieza con `ed6cfc90d3703b2b`.
- 15 archivos de `praxis-media` referenciados con commit fijo.
