/**
 * ELIKE · Productos desde la "Matriz única de cerraduras"
 * ---------------------------------------------------------------------------------------
 * Este archivo se SUMA al proyecto de Apps Script "Elike - Reclamos técnicos".
 *
 * La lista de productos del formulario del cliente y del panel sale de la pestaña "Matriz"
 * de la planilla "Elike · Instalaciones (sistema PRAXIS)" (cuenta de ELIKE): la Matriz única
 * de cerraduras. Un modelo nuevo cargado en la matriz aparece solo, sin tocar código.
 *
 * - productosModelos_(): una opción por MODELO ("Cerradura Inteligente Elike SEUL"),
 *   para el formulario del cliente y el campo "Producto" del reclamo.
 * - productosSku_(): una opción por SKU ("Elike Seul Negro · LK0276-B"), para el
 *   registro de reemplazos de unidades (importa para el stock).
 * - Alarma, Sensor / accesorio y Otro producto quedan fijos al final (no están en la matriz).
 *
 * Configuración: propiedad del script MATRIZ_SHEET_ID = ID de la planilla de Instalaciones
 * (Configuración del proyecto → Propiedades del script).
 * Si la matriz no se puede leer, usa la lista de respaldo de abajo (la de siempre).
 * La lista queda en caché 10 minutos. Para ver un cambio de la matriz al instante,
 * ejecutar refrescarProductos() desde el editor (el registro dice cuántos modelos leyó).
 */

const PRODUCTOS_CFG = {
  PROP_MATRIZ: 'MATRIZ_SHEET_ID',
  HOJA: 'Matriz',
  CACHE_KEY: 'productos_matriz_v1',
  CACHE_SEG: 600,
  PREFIJO: 'Cerradura Inteligente Elike ',
  EXTRAS: ['Alarma inteligente Elike', 'Sensor / accesorio Elike', 'Otro producto Elike'],
  RESPALDO: ['BOSTON', 'CHICAGO', 'LISBOA', 'MONACO', 'NIZA', 'PARIS', 'ROMA']
};

/** Lista para el cliente y el reclamo: un modelo por opción. */
function productosModelos_(refrescar) {
  return productosMatriz_(refrescar).modelos;
}

/** Lista para reemplazos: [{ label, sku, nombre, modelo }], un SKU por opción. */
function productosSku_(refrescar) {
  return productosMatriz_(refrescar).skus;
}

function refrescarProductos() {
  const p = productosMatriz_(true);
  Logger.log(p.origen + ' · ' + p.modelos.length + ' modelos · ' + p.skus.length + ' SKU');
  return p;
}

function productosMatriz_(refrescar) {
  const cache = CacheService.getScriptCache();
  if (!refrescar) {
    const c = cache.get(PRODUCTOS_CFG.CACHE_KEY);
    if (c) return JSON.parse(c);
  }
  let p;
  try {
    p = leerMatriz_();
  } catch (err) {
    console.warn('Matriz de cerraduras: uso la lista de respaldo. ' + ((err && err.message) || err));
    p = respaldoProductos_();
  }
  try { cache.put(PRODUCTOS_CFG.CACHE_KEY, JSON.stringify(p), PRODUCTOS_CFG.CACHE_SEG); } catch (e) { /* nada */ }
  return p;
}

function leerMatriz_() {
  const id = PropertiesService.getScriptProperties().getProperty(PRODUCTOS_CFG.PROP_MATRIZ);
  if (!id) throw new Error('Falta la propiedad ' + PRODUCTOS_CFG.PROP_MATRIZ + '.');
  const hoja = SpreadsheetApp.openById(id).getSheetByName(PRODUCTOS_CFG.HOJA);
  if (!hoja) throw new Error('No encuentro la hoja "' + PRODUCTOS_CFG.HOJA + '".');
  return armarProductos_(hoja.getDataRange().getDisplayValues());
}

/** Recibe las filas de la hoja (con encabezados) y arma { modelos, skus, origen }. */
function armarProductos_(filas) {
  // La fila de encabezados es la primera (de las 5 de arriba) que tiene "SKU" y "Modelo".
  let h = -1, cSku = -1, cMod = -1;
  for (let i = 0; i < Math.min(5, filas.length) && h < 0; i++) {
    const enc = filas[i].map(v => String(v).trim().toLowerCase());
    if (enc.indexOf('sku') !== -1 && enc.indexOf('modelo') !== -1) {
      h = i; cSku = enc.indexOf('sku'); cMod = enc.indexOf('modelo');
    }
  }
  if (h < 0) throw new Error('La hoja no tiene las columnas "SKU" y "Modelo".');

  const modelos = [], skus = [], vistos = {};
  filas.slice(h + 1).forEach(f => {
    const sku = String(f[cSku] || '').trim().toUpperCase();
    const nombre = String(f[cMod] || '').trim();
    if (!sku || !nombre) return;
    const modelo = PRODUCTOS_CFG.PREFIJO + claveModelo_(nombre);
    if (!vistos[modelo]) { vistos[modelo] = true; modelos.push(modelo); }
    skus.push({ label: nombre + ' · ' + sku, sku: sku, nombre: nombre, modelo: modelo });
  });
  if (!modelos.length) throw new Error('La matriz no tiene filas con SKU y Modelo.');

  const orden = (a, b) => a.localeCompare(b, 'es');
  modelos.sort(orden);
  skus.sort((a, b) => orden(a.modelo, b.modelo) || orden(a.label, b.label));
  return conExtras_({ modelos: modelos, skus: skus, origen: 'matriz' });
}

/** "Elike Seul Negro" → "SEUL" · "Elike Tokio Vip" → "TOKIO" · "Elike Mónaco" → "MONACO" */
function claveModelo_(nombre) {
  const sinMarca = nombre.replace(/^\s*elike\s+/i, '');
  const ciudad = sinMarca.split(/\s+/)[0] || sinMarca;
  return ciudad.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
}

function respaldoProductos_() {
  const modelos = PRODUCTOS_CFG.RESPALDO.map(c => PRODUCTOS_CFG.PREFIJO + c);
  const skus = modelos.map(m => ({ label: m, sku: '', nombre: m, modelo: m }));
  return conExtras_({ modelos: modelos, skus: skus, origen: 'respaldo' });
}

function conExtras_(p) {
  PRODUCTOS_CFG.EXTRAS.forEach(x => {
    p.modelos.push(x);
    p.skus.push({ label: x, sku: '', nombre: x, modelo: x });
  });
  return p;
}
