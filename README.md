# elike-web

Código propio de ELIKE que corre sobre la tienda de Tiendanube (elike.com.ar).

## Cargador — `elike.js`

Es lo único que va en el sello del footer de Tiendanube (todas las páginas). En cualquier página, si la URL llega con un punto, coma, paréntesis, comillas o espacio pegado al final (típico de links pegados en WhatsApp: `elike.com.ar/solicitar-instalacion.`), redirige a la URL limpia en vez de mostrar el 404 de Tiendanube; también corrige errores de tipeo conocidos (`ALIAS`, ej. `/solicitar-instalaciones/`). Fuera de eso pesa ~2 KB y **no hace nada** salvo en estas rutas, que además marca con `noindex`:

| Ruta | Qué muestra |
|---|---|
| `/panel-reclamos/` | Panel interno (carga `reclamos/panel.js`) |
| `/reclamo/` | Formulario de reclamo técnico para clientes (Apps Script embebido) |
| `/seguimiento/` | Seguimiento del reclamo para clientes (Apps Script embebido; acepta `?id=`) |

Línea del sello:
```html
<script src="https://cdn.jsdelivr.net/gh/elike-ar/elike-web@<commit>/elike.js" defer></script>
```
El cargador toma `reclamos/panel.js` del mismo commit, así que hay un solo hash para actualizar.

Para embeber el formulario, el `doGet` del Apps Script usa `XFrameOptionsMode.ALLOWALL` y `Formulario.html` / `Seguimiento.html` llevan al final `apps-script/alto-embebido.html` (avisa el alto para que no haya doble scroll).

## Panel de reclamos — `reclamos/panel.js`

Panel interno para gestionar los reclamos técnicos. Está en `elike.com.ar/panel-reclamos/`.

```
elike.com.ar/panel-reclamos/   ← página de Tiendanube (contenido vacío)
        │  footer → "sello personalizado" carga reclamos/panel.js desde jsDelivr
        ▼
cdn.jsdelivr.net/gh/elike-ar/elike-web@<commit>/reclamos/panel.js
        │  POST {accion, pin, ...}
        ▼
Apps Script "Elike - Reclamos técnicos" (cuenta gustavo.retegui@elike-ar.com)
  ├─ Código.gs  → formulario del cliente, seguimiento, lógica de reclamos
  └─ Api.gs     → API JSON del panel (copia en apps-script/Api.gs)
        │
        ├─ Planilla "Elike - Reclamos técnicos"  (lectura/escritura)
        └─ Planilla "Elike · Instalaciones (sistema PRAXIS)"  (SOLO lectura: técnicos e instalaciones)
```

### Qué hace

- **El cliente** carga el reclamo con el formulario de siempre (link del Apps Script) y lo sigue en la página de seguimiento.
- **Estados**: *Recibido* → *Derivada al técnico* → *Resuelto* / *No procede*.
- **Derivar al técnico**: al pasar un reclamo a *Derivada al técnico* (con técnico elegido) y guardar, el panel abre WhatsApp con un mensaje para el técnico: datos del cliente (con link a su WhatsApp), dirección, producto, compra, instalación vinculada, falla reportada y link a las fotos/videos (la carpeta de ese reclamo se comparte por link, solo lectura; se desactiva con `API_CFG.COMPARTIR_ADJUNTOS`). El teléfono del técnico sale de la columna `tel` de la pestaña *Instaladores*. El botón *Reenviar WhatsApp* lo vuelve a armar. Cada envío queda en el *Historial*.
- **ELIKE** en el panel: cambia el estado, asigna el técnico (la lista sale de la pestaña *Instaladores* del sistema de instalaciones), agenda la visita, carga el diagnóstico y la solución, registra cambios de producto, deja un mensaje para el cliente y notas internas.
- **Vínculo con la instalación**: cada reclamo busca automáticamente su instalación ELIKE por **teléfono** (normalizado: +54, 9, 0 y 15 no importan). Si no coincide, se busca a mano (ELK-xxxx, nombre o teléfono) y se vincula. Los vínculos manuales quedan en la hoja *Vínculos* de la planilla de reclamos.
- Cada cambio queda en la hoja *Historial* con quién lo hizo.

### Productos (Matriz única de cerraduras)

La lista de productos sale de la **Matriz única de cerraduras** (ver la sección de abajo), con `apps-script/Productos.gs`. Un modelo nuevo cargado en la matriz aparece solo (caché de 10 minutos; `refrescarProductos()` lo fuerza).

- **Formulario del cliente y reclamo**: una opción por modelo (`Cerradura Inteligente Elike SEUL`), más Alarma, Sensor / accesorio y Otro producto.
- **Reemplazos y producto entregado**: una opción por SKU (`Elike Seul Negro · LK0276-B`). Al registrar un reemplazo desde un reclamo, si el modelo tiene un solo SKU se completa solo; si tiene varios, se elige a mano.
- Configuración: propiedad del script `MATRIZ_SHEET_ID` = ID de la planilla *Elike · Instalaciones (sistema PRAXIS)* (lee su pestaña **Matriz**), y en `Código.gs` la función `productos_()` devuelve `productosModelos_()`. Si la matriz no se puede leer, se usa la lista de respaldo de `Productos.gs`.

## Matriz única de cerraduras

Hay **una sola** matriz: la pestaña **Matriz** de la planilla *Elike · Instalaciones (sistema PRAXIS)* (cuenta gustavo.retegui@elike-ar.com). Una fila por SKU, una columna por dato; cada fila con su Estado (*Revisado*). Todo lo que muestra datos de cerraduras sale de ahí:

| Qué | Cómo lee la matriz |
|---|---|
| Comparador (`/comparador`) y test de compatibilidad (`/test-de-compatibilidad`) | Worker de Cloudflare **elike-matriz** (cron cada 10 min) → pide la matriz al Apps Script (`?accion=matriz`) → si cambió, regenera `elike-datos.json` en el bucket R2 **elike-medios** (`medios.elike.com.ar`), guardando una copia en `respaldo/`. Si `elike-datos.json` trae la comparativa con `fuente: matriz`, la web no consulta la pestaña *Comparativa*. |
| Asesor IA de respond.io | El mismo Worker publica `matriz_cerraduras.md` y `compatibilidad_puertas.md`. |
| Sistema de reclamos (formulario, panel, reemplazos) | `apps-script/Productos.gs` (propiedad `MATRIZ_SHEET_ID`). |
| Fichas de producto en Tiendanube | **A mano.** La tabla `ek2-spec` de cada descripción (Accesos, Conectividad, Seguridad, Construcción, Energía) es texto de Tiendanube; el bloque *Medidas* lo agrega la web desde los datos. Si cambia en la matriz algo que figura en una ficha, hay que editar la ficha. |

Criterios para las fichas:
- Una página con varias versiones (SKU) muestra las dos cuando un dato cambia entre ellas: *Bluetooth (Paris) / WiFi (Paris Doble Huella)*; si las versiones se llaman igual, *WiFi o Bluetooth (según versión)* y *Tuya (versión WiFi) / TTLock (versión Bluetooth)* (Boston, Budapest).
- Para editar la tabla en el admin de Tiendanube hay que escribir sobre la celda (el editor descarta los cambios que no vienen del teclado).

El archivo `Matriz-unica-cerraduras-Elike.xlsx` (Drive personal, 14/12/2026) es el borrador del que salió la matriz: **no** es fuente de nada.

### Reemplazos de unidades

Pestaña **Reemplazos de unidades** del panel y hoja **Reemplazos** de la planilla (`apps-script/Reemplazos.gs`). Una fila por unidad reemplazada (RP-0001…):

- Desde la ficha de un reclamo → **Registrar reemplazo** (datos del reclamo precargados). El reclamo queda con "¿Cambio de producto?" = Sí, producto entregado y fecha del cambio, y el movimiento va al Historial.
- Sin reclamo → **+ Cargar reemplazo** (carga manual).
- Se registra el **origen de la unidad nueva** (Depósito / Stock instalador) y la **devolución de la unidad con falla** (Pendiente / Recibida en depósito / No aplica + fecha de recepción). Filtros: devolución pendiente, del stock del instalador, todos.

### Seguridad

- El PIN del panel (propiedad `PANEL_PIN` del Apps Script, 8 caracteres) se valida **en el servidor en cada acción**. Después de 10 intentos fallidos el panel se bloquea 10 minutos.
- El código de este repo no tiene datos ni claves: los datos solo los devuelve el Apps Script con el PIN correcto.
- Para cambiar el PIN: botón **Cambiar PIN** del panel (pide el PIN actual; el nuevo tiene 6 a 20 letras o números y vale para todos los equipos). También se puede desde la planilla: menú *ELIKE Reclamos* → *Generar un PIN nuevo*, o editando la propiedad `PANEL_PIN` en Configuración del proyecto.

### Publicar un cambio

1. Commit y push a `main`.
2. Copiar el hash del commit y actualizarlo en la línea de `elike.js` del sello (Tiendanube → Diseño → Editar diseño → Pie de página → "Código Javascript o HTML del sello", debajo de la línea de Praxis).
   Fijar el commit (en vez de `@main`) evita la caché de jsDelivr y permite volver atrás cambiando solo el hash.

### Cambios en el Apps Script (`apps-script/Api.gs`)

Pegar el archivo en el proyecto *Elike - Reclamos técnicos* → Implementar → Administrar implementaciones → editar → *Nueva versión* → Implementar. La URL del web app no cambia.
