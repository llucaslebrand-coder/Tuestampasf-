/* ==========================================================
   Datos del negocio que comparten la portada, la tienda y el panel
   (window.TENeg):
   - Talles: número del 1 al 10 con su letra (1 = S … 10 = 7XL).
   - Técnicas: DTF (algodón y colores oscuros) o sublimación
     (poliéster claro), con su explicación corta.
   - Descuento por cantidad (escalones editables en el panel).
   - Otros productos sublimables (se prenden y apagan en el panel).
   - Precios de respaldo: se guardan los últimos que llegaron de la
     base para mostrarlos si la base falla o tarda.
   Todo lo editable vive en la configuración «tienda» de Supabase,
   que la tienda puede leer sin iniciar sesión.
   ========================================================== */
(function () {
  'use strict';

  /* ---------- Talles reales ---------- */
  const LETRAS = { 1: 'S', 2: 'M', 3: 'L', 4: 'XL', 5: 'XXL', 6: '3XL', 7: '4XL', 8: '5XL', 9: '6XL', 10: '7XL' };
  const letra = (t) => LETRAS[String(t).trim()] || '';
  /* «3 (L)»; si el talle ya es una letra o no está en la tabla, queda igual */
  const talle = (t) => (letra(t) ? `${t} (${letra(t)})` : String(t));
  /* «S al 7XL» para un rango de talles */
  function rangoTalles(ts) {
    const l = (ts || []).map(letra).filter(Boolean);
    return l.length > 1 ? `${l[0]} al ${l[l.length - 1]}` : 'S al 7XL';
  }

  /* ---------- Técnicas ---------- */
  const TECNICAS = {
    dtf: {
      nombre: 'DTF', titulo: 'Estampado DTF',
      corto: 'Para algodón y cualquier color, también oscuros.',
      texto: 'Se imprime tu diseño en un film y se fija a la tela con calor. Va sobre algodón, mezclas y poliéster, en cualquier color (también negro), con colores vivos y blanco de verdad.',
    },
    sublimacion: {
      nombre: 'Sublimación', titulo: 'Sublimado',
      corto: 'Para poliéster claro: la tinta queda dentro de la tela.',
      texto: 'La tinta se transforma en gas con el calor y se mete en la fibra: no se siente al tacto y no se sale ni se cuartea. Solo funciona sobre poliéster (o tazas y termos preparados) de color blanco o claro.',
    },
  };
  const TELAS = { algodon: 'Algodón', poliester: 'Poliéster', mezcla: 'Mezcla (algodón y poliéster)', nose: 'No sé' };
  /* Claro u oscuro según la luminancia del color */
  function esClaro(hex) {
    const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(String(hex || '').trim());
    if (!m) return true;
    const [r, g, b] = m.slice(1).map((x) => parseInt(x, 16) / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.62;
  }
  /* Sublimación solo en poliéster claro; todo lo demás va en DTF */
  const tecnica = (tela, hex) => (tela === 'poliester' && esClaro(hex) ? 'sublimacion' : 'dtf');

  /* ---------- Descuento por cantidad ---------- */
  const DESCUENTOS_INICIALES = [{ desde: 10, pct: 5 }, { desde: 20, pct: 10 }];
  function descuentos(tienda) {
    const d = tienda && Array.isArray(tienda.descuentos) ? tienda.descuentos : DESCUENTOS_INICIALES;
    return d.map((x) => ({ desde: Math.round(Number(x.desde) || 0), pct: Math.min(60, Math.max(0, Number(x.pct) || 0)) }))
      .filter((x) => x.desde > 1 && x.pct > 0).sort((a, b) => a.desde - b.desde);
  }
  /* Porcentaje que corresponde a "n" prendas (el escalón más alto alcanzado) */
  const pctPara = (n, tienda) => descuentos(tienda).reduce((a, x) => (n >= x.desde ? x.pct : a), 0);
  /* El próximo escalón (para avisar «sumando 3 más tenés 5 % menos») */
  const proximo = (n, tienda) => descuentos(tienda).find((x) => n < x.desde) || null;

  /* ---------- Otros productos sublimables ---------- */
  const OTROS = [
    { id: 'tazas', nombre: 'Tazas sublimadas', texto: 'Tazas blancas de cerámica con tu foto, frase o logo. Ideales para regalar.', icono: 'taza', msg: 'Quería consultar por tazas sublimadas personalizadas.' },
    { id: 'termos', nombre: 'Termos y botellas', texto: 'Termos y botellas de acero sublimables, con nombre o diseño a todo color.', icono: 'termo', msg: 'Quería consultar por termos o botellas personalizadas.' },
    { id: 'camisetas', nombre: 'Camisetas deportivas', texto: 'Camisetas de poliéster sublimadas, con nombre y número para cada jugador.', icono: 'camiseta', msg: 'Quería consultar por camisetas deportivas con nombre y número.' },
  ];
  /* Lista con lo cargado en el panel: { id: { on, precio } } (sin cargar = activo, precio a consultar) */
  const otros = (tienda) => OTROS.map((o) => ({ ...o, on: true, precio: 0, ...(((tienda || {}).otros || {})[o.id] || {}) }));

  /* ---------- Para quién (grupos) ---------- */
  const GRUPOS = [
    { id: 'egresados', nombre: 'Egresados', texto: 'Remeras y buzos de la promo con el nombre de cada uno.', msg: '¡Hola Tu Estampa SF! Quiero cotizar remeras para egresados. Somos __ chicos, el colegio es __ y las necesitamos para el __.' },
    { id: 'equipos', nombre: 'Equipos y clubes', texto: 'Camisetas con nombre y número, remeras de entrenamiento y de la hinchada.', msg: '¡Hola Tu Estampa SF! Quiero cotizar camisetas para un equipo / club. Somos __ jugadores y las necesitamos para el __.' },
    { id: 'empresas', nombre: 'Empresas', texto: 'Remeras de trabajo y uniformes con tu logo, en todos los talles.', msg: '¡Hola Tu Estampa SF! Quiero cotizar remeras con el logo de mi empresa. Serían unas __ prendas.' },
    { id: 'eventos', nombre: 'Eventos', texto: 'Cumpleaños, despedidas, viajes, maratones y peñas.', msg: '¡Hola Tu Estampa SF! Quiero cotizar remeras para un evento (__). Serían unas __ y las necesito para el __.' },
  ];

  /* ---------- Secciones de la portada que se pueden ocultar desde el panel ---------- */
  const SECCIONES = [
    { id: 'grupos', nombre: 'Para quién (egresados, equipos, empresas, eventos)', ayuda: 'Los 4 botones de WhatsApp para pedidos grandes.' },
    { id: 'otros', nombre: 'Otros productos (tazas, termos, camisetas)', ayuda: 'Además se puede apagar cada producto por separado.' },
    { id: 'tecnicas', nombre: '¿DTF o sublimado? (explicación)', ayuda: 'Las dos tarjetas que explican la diferencia.' },
  ];
  /* Sin cargar = se muestra */
  const seccion = (tienda, id) => (((tienda || {}).secciones || {})[id]) !== false;

  /* ---------- Precios de respaldo ----------
     Lo último que llegó de la base (modelos y configuración). Si la base
     falla o tarda, la web usa esto y nunca muestra precios vacíos. */
  const CACHE = 'te_precios_cache_v1';
  function guardarCache(datos) {
    try { localStorage.setItem(CACHE, JSON.stringify({ ...datos, t: Date.now() })); } catch (e) { /* sin almacenamiento */ }
  }
  function leerCache() {
    try { return JSON.parse(localStorage.getItem(CACHE) || 'null'); } catch (e) { return null; }
  }

  window.TENeg = {
    LETRAS, letra, talle, rangoTalles,
    TECNICAS, TELAS, esClaro, tecnica,
    DESCUENTOS_INICIALES, descuentos, pctPara, proximo,
    OTROS, otros, GRUPOS, SECCIONES, seccion,
    guardarCache, leerCache,
  };
})();
