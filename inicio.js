/* ==========================================================
   Página de inicio de Tu Estampa SF
   - Colores y precios desde el panel (Supabase o este dispositivo).
   - Enlaces de WhatsApp con el número del negocio (tienda/config.js).
   - Precios de respaldo: si la base falla o tarda, los últimos guardados.
   - Precio por cantidad, «Para quién», otros productos y galería
     (todo editable en Panel → Ajustes → Tienda).
   - Chispas del header y botón fijo en celular.
   ========================================================== */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '$ ' + Math.round(Number(n) || 0).toLocaleString('es-AR');
  const roundUp = (x, r) => (r > 0 ? Math.ceil(x / r) * r : Math.round(x));
  const CFG = Object.assign({ supabaseUrl: '', supabaseKey: '', whatsapp: '' }, window.TIENDA_CONFIG || {});

  /* Valores iniciales (los mismos del panel) */
  const COLORES = [
    { nombre: 'Blanca', hex: '#f4f2ee' }, { nombre: 'Negra', hex: '#1d1d1f' }, { nombre: 'Azul marino', hex: '#1b2a6e' },
    { nombre: 'Gris melange', hex: '#9ea3ab' }, { nombre: 'Beige', hex: '#e8d9bf' }, { nombre: 'Verde inglés', hex: '#1f4d3a' },
  ];
  const COTIZADOR = { metro: 14000, ancho: 60, merma: 15, ganancia: 100, fijo: 1500, diseno: 5000, redondeo: 500 };

  /* Fotos de cada color (img/colores/<nombre>-percha.webp y -modelo.webp) */
  const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const FOTOS = ['blanca', 'negra', 'azul-marino', 'gris-melange', 'beige', 'verde-ingles'];

  async function cargarDatos() {
    let modelo = { precio: 20000, colores: COLORES };
    let cotizador = COTIZADOR;
    let tienda = {};
    if (CFG.supabaseUrl && CFG.supabaseKey && window.supabase) {
      try {
        const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey);
        const tarde = new Promise((_, rej) => setTimeout(() => rej(new Error('Supabase no responde')), 6000));
        const [{ data: mods }, { data: cfg }] = await Promise.race([Promise.all([
          sb.from('modelos').select('*').eq('activo', true),
          sb.from('config').select('*'),
        ]), tarde]);
        if (mods && mods.length) modelo = mods[0];
        (cfg || []).forEach((r) => {
          if (r.clave === 'cotizador') cotizador = { ...COTIZADOR, ...r.valor };
          if (r.clave === 'tienda') tienda = r.valor || {};
        });
        if (window.TENeg) TENeg.guardarCache({ modelos: mods && mods.length ? mods : null, cotizador, tienda });
        return { modelo, cotizador, tienda };
      } catch (e) {
        // La base falla o tarda: se usan los últimos precios que llegaron
        console.warn('Supabase no disponible; se usan los últimos precios guardados', e);
        const c = cacheGuardada();
        if (c) return c;
        return { modelo, cotizador, tienda };
      }
    }
    try {
      const d = JSON.parse(localStorage.getItem('te_panel_data_v1') || 'null');
      const mods = d && d.modelos ? d.modelos.filter((m) => m.activo !== false) : [];
      if (mods.length) modelo = mods[0];
      if (d && d.config && d.config.cotizador) cotizador = { ...COTIZADOR, ...d.config.cotizador };
      if (d && d.config && d.config.tienda) tienda = d.config.tienda;
    } catch (e) { /* sin datos del panel */ }
    return { modelo, cotizador, tienda };
  }

  /* Últimos datos que llegaron de la base (precios de respaldo) */
  function cacheGuardada() {
    const c = window.TENeg ? TENeg.leerCache() : null;
    if (!c) return null;
    return {
      modelo: c.modelos && c.modelos.length ? c.modelos[0] : { precio: 20000, colores: COLORES },
      cotizador: { ...COTIZADOR, ...(c.cotizador || {}) },
      tienda: c.tienda || {},
    };
  }

  function precioEstampa(c, ancho, alto) {
    const costoCm2 = c.metro / (c.ancho * 100) * (1 + c.merma / 100);
    return roundUp(ancho * alto * costoCm2 * (1 + c.ganancia / 100) + c.fijo, c.redondeo);
  }

  function waNumber(n) {
    let d = String(n || '').replace(/\D/g, '');
    if (d && !d.startsWith('54')) d = '549' + d.replace(/^0/, '');
    return d;
  }
  function waPretty(d) {
    const local = d.replace(/^549/, '');
    return local.length === 10 ? `${local.slice(0, 3)} ${local.slice(3, 6)}-${local.slice(6)}` : local;
  }

  function renderColores(colores) {
    $('#color-grid').innerHTML = colores.map((c) => {
      const s = slug(c.nombre);
      const tieneFoto = FOTOS.includes(s);
      const foto = tieneFoto
        ? `<img src="img/colores/${s}-percha.webp" alt="Remera ${esc(c.nombre.toLowerCase())} lisa" width="246" height="242" loading="lazy"><img src="img/colores/${s}-modelo.webp" alt="" width="246" height="244" loading="lazy" aria-hidden="true">`
        : `<span style="position:absolute;inset:0;background:${esc(c.hex)}"></span>`;
      return `<a class="color-card" href="tienda/index.html?color=${encodeURIComponent(c.nombre)}">
        <div class="color-photo">${foto}</div>
        <div class="color-info"><span class="color-dot" style="background:${esc(c.hex)}"></span><strong>${esc(c.nombre)}</strong><span>Diseñar →</span></div>
      </a>`;
    }).join('');
  }

  function sparks() {
    const energy = $('.header-energy');
    if (!energy) return;
    const dur = [3.8, 4.5, 5.2, 5.9];
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('i');
      s.className = 'header-energy-spark';
      s.style.left = ((i * 37) % 100) + '%';
      s.style.top = (15 + ((i * 23) % 70)) + '%';
      s.style.animationDelay = (-0.67 * i).toFixed(2) + 's';
      s.style.animationDuration = dur[i % 4] + 's';
      energy.appendChild(s);
    }
  }

  /* En celular aparecen dos botones fijos (remera / DTF) al pasar las opciones de la portada */
  function stickyCta() {
    const btn = $('.home-sticky');
    const hero = $('.hero-choices');
    if (!btn || !hero || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(([e]) => btn.classList.toggle('is-visible', !e.isIntersecting)).observe(hero);
  }

  function pintarPrecios(modelo, cotizador) {
    $('#p-remera').textContent = money(modelo.precio);
    $('#p-chica').textContent = money(precioEstampa(cotizador, 9, 9));
    $('#p-mediana').textContent = money(precioEstampa(cotizador, 20, 20));
    $('#p-grande').textContent = money(precioEstampa(cotizador, 28, 28));
  }

  /* Tabla de precio por cantidad */
  function renderCantidad(tienda) {
    const d = TENeg.descuentos(tienda);
    $('#cant-tabla').hidden = !d.length;
    $('#cant-filas').innerHTML = d.map((x) => `<tr><td>${x.desde} o más prendas</td><td>${String(x.pct).replace('.', ',')} % menos</td></tr>`).join('');
  }

  /* «Para quién»: cada grupo con su mensaje de WhatsApp ya escrito */
  function renderGrupos(wa) {
    TENeg.GRUPOS.forEach((g) => {
      const a = $(`[data-grupo-wa="${g.id}"]`);
      if (a) a.href = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(g.msg)}` : 'https://www.instagram.com/tuestampasf';
    });
  }

  /* Otros productos sublimables (los activos en el panel) */
  const ICONOS = {
    taza: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M9 12h24v22a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6Z"/><path d="M33 17h4a5 5 0 0 1 0 10h-4"/><path d="M15 5c0 2 2 2 2 4M21 5c0 2 2 2 2 4M27 5c0 2 2 2 2 4" stroke-linecap="round"/></svg>',
    termo: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="16" y="4" width="16" height="7" rx="2"/><path d="M15 11h18v29a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4Z"/><path d="M15 20h18M15 33h18"/></svg>',
    camiseta: '<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M17 6 8 11 4 21l7 3v18h26V24l7-3-4-10-9-5c-1 3-4 5-7 5s-6-2-7-5Z"/><text x="24" y="35" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor" stroke="none" font-family="Inter, Arial">10</text></svg>',
  };
  function renderOtros(tienda, wa) {
    const lista = TENeg.seccion(tienda, 'otros') ? TENeg.otros(tienda).filter((o) => o.on) : [];
    $('#otros').hidden = !lista.length;
    $('#otros-grid').innerHTML = lista.map((o) => `<article class="otro-card">
        <span class="otro-ico" aria-hidden="true">${ICONOS[o.icono] || ''}</span>
        <h3>${esc(o.nombre)}</h3>
        <p>${esc(o.texto)}</p>
        <p class="otro-precio">${Number(o.precio) > 0 ? `Desde <b>${money(o.precio)}</b>` : 'Consultá el precio'}</p>
        <a class="grupo-wa" href="${wa ? `https://wa.me/${wa}?text=${encodeURIComponent('¡Hola Tu Estampa SF! ' + o.msg)}` : 'https://www.instagram.com/tuestampasf'}" target="_blank" rel="noopener">Consultar por WhatsApp</a>
      </article>`).join('');
  }

  /* Galería de trabajos: fotos reales cargadas en el panel. Sin fotos, la sección no se muestra. */
  function renderGaleria(tienda) {
    const fotos = ((tienda && tienda.galeria) || []).filter((f) => f && f.url);
    $('#trabajos').hidden = !fotos.length;
    $('#galeria').innerHTML = fotos.map((f, i) => `<figure class="foto-marco">
        <button type="button" class="foto-abrir" data-i="${i}" aria-label="Ver en grande${f.texto ? ': ' + esc(f.texto) : ''}">
          <img src="${esc(f.url)}" alt="${esc(f.texto || 'Trabajo de Tu Estampa SF')}" loading="lazy" decoding="async">
        </button>
        <figcaption><span>${esc(f.texto || 'Tu Estampa SF')}</span><small>Nº ${String(i + 1).padStart(2, '0')}</small></figcaption>
      </figure>`).join('');
    $$('#galeria .foto-abrir').forEach((b) => b.addEventListener('click', () => abrirVisor(fotos, Number(b.dataset.i))));
  }

  /* Visor: la foto completa (sin recortar) sobre fondo oscuro, con anterior / siguiente y deslizar */
  let visorFotos = [], visorI = 0;
  function mostrarVisor() {
    const f = visorFotos[visorI];
    $('#visor-img').src = f.url;
    $('#visor-img').alt = f.texto || 'Trabajo de Tu Estampa SF';
    $('#visor-txt').textContent = `${f.texto || 'Tu Estampa SF'} · ${visorI + 1} de ${visorFotos.length}`;
    $('#visor-prev').hidden = $('#visor-next').hidden = visorFotos.length < 2;
  }
  function abrirVisor(fotos, i) {
    const d = $('#visor');
    visorFotos = fotos; visorI = i;
    mostrarVisor();
    if (typeof d.showModal === 'function') d.showModal(); else window.open(fotos[i].url, '_blank', 'noopener');
  }
  function iniciarVisor() {
    const d = $('#visor');
    const mover = (k) => { visorI = (visorI + k + visorFotos.length) % visorFotos.length; mostrarVisor(); };
    $('#visor-x').addEventListener('click', () => d.close());
    $('#visor-prev').addEventListener('click', () => mover(-1));
    $('#visor-next').addEventListener('click', () => mover(1));
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });   // tocar afuera cierra
    d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') mover(-1); if (e.key === 'ArrowRight') mover(1); });
    let x0 = null;
    d.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    d.addEventListener('touchend', (e) => { if (x0 === null || visorFotos.length < 2) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1); x0 = null; });
  }

  /* Secciones que el dueño ocultó en Panel → Ajustes → Secciones de la portada */
  function renderSecciones(tienda) {
    $('#grupos').hidden = !TENeg.seccion(tienda, 'grupos');
    $('#tecnicas').hidden = !TENeg.seccion(tienda, 'tecnicas');
    $$('a[href="#grupos"]').forEach((a) => { a.hidden = !TENeg.seccion(tienda, 'grupos'); });
  }

  function pintarTodo({ modelo, cotizador, tienda }, wa) {
    renderColores(modelo.colores && modelo.colores.length ? modelo.colores : COLORES);
    pintarPrecios(modelo, cotizador);
    renderCantidad(tienda);
    renderOtros(tienda, wa);
    renderGaleria(tienda);
    renderSecciones(tienda);
  }

  async function init() {
    sparks();
    stickyCta();
    const wa = waNumber(CFG.whatsapp);   // un solo número: tienda/config.js
    $$('[data-wa]').forEach((a) => {
      if (wa) a.href = `https://wa.me/${wa}?text=${encodeURIComponent('¡Hola Tu Estampa SF! Quería consultar por un estampado.')}`;
      else a.href = 'https://www.instagram.com/tuestampasf';
    });
    if (wa) $('#wa-text').textContent = waPretty(wa);
    renderGrupos(wa);
    iniciarVisor();
    // Primero lo último guardado (o los valores de siempre): nunca hay precios vacíos mientras carga
    pintarTodo(cacheGuardada() || { modelo: { precio: 20000, colores: COLORES }, cotizador: COTIZADOR, tienda: {} }, wa);
    pintarTodo(await cargarDatos(), wa);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
