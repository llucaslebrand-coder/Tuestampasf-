/* ==========================================================
   Panel Tu Estampa SF — pedidos, stock, etiquetas con código
   de barras, cotizador DTF, modelos y editor de imágenes.

   Datos: modo local (en este dispositivo) o Supabase (nube).

   Índice
    1. Utilidades
    2. Datos iniciales (modelos, colores, talles, cotizador)
    3. Almacenamiento (local / Supabase)
    4. Navegación y vistas
    5. Inicio
    6. Pedidos
    7. Stock y escáner
    8. Etiquetas con código de barras
    9. Cotizador DTF
   10. Modelos y precios
   11. Editor de imágenes
   12. Ajustes (nube y copias de seguridad)
   13. Inicio de la app
   ========================================================== */
(function () {
  'use strict';

  /* =========================================================
     1. UTILIDADES
     ========================================================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '$ ' + Math.round(Number(n) || 0).toLocaleString('es-AR');
  const num = (n, d = 2) => (Math.round((Number(n) || 0) * 10 ** d) / 10 ** d).toLocaleString('es-AR');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmtDate = (d) => new Date(d).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  const fmtDateTime = (d) => new Date(d).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const roundUp = (x, r) => (r > 0 ? Math.ceil(x / r) * r : Math.round(x));

  function loadScript(src) {
    return new Promise((res, rej) => {
      if ($(`script[src="${src}"]`)) { res(); return; }
      const s = document.createElement('script');
      s.src = src;
      s.onload = res;
      s.onerror = () => rej(new Error('No se pudo cargar ' + src));
      document.head.appendChild(s);
    });
  }

  let toastTimer = 0;
  function toast(text, isError) {
    const el = $('#toast');
    el.textContent = text;
    el.style.background = isError ? '#9b2c1f' : '';
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3600);
  }

  /* Ventana genérica: título + contenido (HTML) + función para conectar eventos */
  function openModal(title, html, mount) {
    $('#modal-title').textContent = title;
    const body = $('#modal-body');
    body.innerHTML = html;
    const dlg = $('#modal');
    if (!dlg.open) dlg.showModal();
    if (mount) mount(body, dlg);
  }
  const closeModal = () => $('#modal').close();

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  const ICON = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.6 3-5.5 6-5.5s5.4 1.9 6 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.6c2.6-.3 4.8 1.4 5.5 4.9"/>',
    cart: '<path d="M3 4h2l2.4 11h11l2-8H6.3"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    orders: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.5-4.5"/>',
    stock: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 18 9 5 9-5" opacity=".5"/>',
    barcode: '<path d="M4 5v14M7 5v14M10 5v14M14 5v14M16 5v14M20 5v14"/>',
    quote: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h6"/>',
    shirt: '<path d="m8.2 5 2.3-2h3l2.3 2 4.2 1.8-2 4-2.2-1V21H8.2V9.8L6 10.8l-2-4Z"/>',
    edit: '<path d="m14 6 4-4a2.1 2.1 0 0 1 3 3l-4 4-6 6-3-3 6-6Z"/><path d="M8 13c-5-1-3 6-6 7 4 2 9-1 8-5"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

  /* =========================================================
     2. DATOS INICIALES
     ========================================================= */
  const COLORES_INICIALES = [
    { nombre: 'Blanca', sigla: 'BLAN', hex: '#f4f2ee' },
    { nombre: 'Negra', sigla: 'NEGR', hex: '#1d1d1f' },
    { nombre: 'Azul marino', sigla: 'AZUL', hex: '#1b2a6e' },
    { nombre: 'Gris melange', sigla: 'GRIS', hex: '#9ea3ab' },
    { nombre: 'Beige', sigla: 'BEIG', hex: '#e8d9bf' },
    { nombre: 'Verde inglés', sigla: 'VERD', hex: '#1f4d3a' },
  ];
  const TALLES_INICIALES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
  const COTIZADOR_INICIAL = {
    metro: 14000,      // lo que te cobran el metro de DTF
    ancho: 60,         // ancho del rollo en cm
    merma: 15,         // % extra por separaciones y desperdicio
    ganancia: 100,     // % de ganancia sobre el costo del DTF
    fijo: 1500,        // fijo por estampa (planchado, tiempo)
    servicio: 2000,    // estampado sobre una prenda que trae el cliente (por planchada)
    diseno: 5000,      // cargo por armar el diseño (opcional)
    redondeo: 500,     // redondear precios hacia arriba
    // DTF a la venta (página «Imprimí tu DTF» de la tienda)
    dtfModo: 'metro',  // 'metro' (lienzo por metro) o 'sueltas' (cada estampa por su tamaño)
    dtfAncho: 59,      // ancho útil del lienzo que vendés (cm)
    dtfMin: 100,       // largo mínimo (cm)
    dtfPaso: 50,       // el largo aumenta de a (cm)
    dtfMetro: 0,       // precio de venta del metro (0 = costo del metro + tu ganancia)
    dtfFijo: 500,      // sueltas: fijo por estampa (recorte, tiempo)
    dtfMinimo: 0,      // sueltas: pedido mínimo en pesos (0 = sin mínimo)
    // Stickers DTF UV (página «Stickers UV» de la tienda)
    uvModo: 'sueltas', // 'sueltas' (cada sticker por su tamaño) o 'metro'
    uvCosto: 12000,    // lo que te cuesta el metro de film UV
    uvRollo: 27,       // ancho del rollo UV (cm)
    uvAncho: 26,       // ancho útil que vendés (cm)
    uvMin: 50, uvPaso: 25, uvMetro: 0,   // por metro: mínimo, paso y precio del metro (0 = automático)
    uvFijo: 300,       // por sticker: fijo por unidad (recorte, tiempo)
    uvMinimo: 0,       // pedido mínimo en pesos (0 = sin mínimo)
  };
  const ESTADOS = [
    ['sena', 'Esperando seña'], ['nuevo', 'Nuevo'], ['confirmado', 'Confirmado'], ['produccion', 'En producción'],
    ['listo', 'Listo para entregar'], ['entregado', 'Entregado'], ['cancelado', 'Cancelado'],
  ];
  const estadoLabel = (e) => (ESTADOS.find(([k]) => k === e) || [e, e])[1];
  const ZONAS = ['Pecho', 'Espalda', 'Frente completo', 'Manga', 'Nuca', 'Otra'];

  /* Código de barras de cada remera: MODELO-COLOR-TALLE con palabras fáciles de leer
     al estampar, por ejemplo OVER-NEGR-03 (oversize negra talle 3) o UNIS-BLAN-10. */
  const codigoDe = (modelo, color, talle) => `${modelo.sigla}-${color.sigla}-${String(talle).padStart(2, '0')}`;
  const limpioSigla = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '');
  /* Sigla de 4 letras del modelo: OVER para oversize, UNIS para unisex, si no la palabra que lo distingue */
  function siglaModelo(nombre) {
    const ps = limpioSigla(nombre).split(/\s+/).filter(Boolean);
    if (ps.some((p) => p.startsWith('OVERSIZ'))) return 'OVER';
    if (ps.some((p) => p.startsWith('UNISEX'))) return 'UNIS';
    const clave = ps.filter((p) => !['REMERA', 'REMERAS', 'DE', 'LA', 'EL'].includes(p));
    return (clave[clave.length - 1] || ps[0] || 'MODE').slice(0, 4);
  }
  /* Sigla de 4 letras del color (BLAN, NEGR, AZUL…), sin repetir dentro del modelo */
  function siglaColor(nombre, usadas = []) {
    const ps = limpioSigla(nombre).split(/\s+/).filter(Boolean);
    const prueba = [(ps[0] || 'COLO').slice(0, 4), ps[1] ? (ps[0].slice(0, 2) + ps[1].slice(0, 2)) : null, ps[1] ? (ps[0].slice(0, 3) + ps[1][0]) : null].filter(Boolean);
    for (const s of prueba) if (!usadas.includes(s)) return s;
    let n = 2;
    while (usadas.includes(prueba[0].slice(0, 3) + n)) n++;
    return prueba[0].slice(0, 3) + n;
  }
  /* Vuelve a calcular los códigos de las remeras de esos modelos. Los códigos
     viejos se guardan para que las etiquetas ya impresas se sigan leyendo. */
  async function regenerarCodigos(modelos) {
    const viejos = { ...((Store.data.config.codigosViejos || {}).mapa || {}) };
    const cambian = [];
    Store.data.variantes.forEach((v) => {
      const m = modelos.find((x) => x.id === v.modelo_id);
      const c = m && m.colores.find((x) => x.nombre === v.color);
      if (!c) return;
      const nuevo = codigoDe(m, c, v.talle);
      if (nuevo !== v.codigo) { viejos[v.codigo.toUpperCase()] = v.id; cambian.push({ ...v, codigo: nuevo }); }
    });
    if (!cambian.length) return 0;
    await Store.setConfig('codigosViejos', { mapa: viejos });
    await Store.saveMany('variantes', cambian);
    return cambian.length;
  }
  /* Busca una remera por su código (también por un código viejo de una etiqueta impresa antes) */
  function varianteDeCodigo(code) {
    const c = String(code || '').trim().toUpperCase();
    const v = Store.data.variantes.find((x) => x.codigo.toUpperCase() === c);
    if (v) return v;
    const id = ((Store.data.config.codigosViejos || {}).mapa || {})[c];
    return id ? Store.data.variantes.find((x) => x.id === id) || null : null;
  }
  /* Pasa todos los modelos al formato nuevo (sigla de 4 letras en modelo y color) */
  async function pasarCodigosNuevos() {
    const modelos = [];
    for (const m of Store.data.modelos) {
      const usadas = [];
      const colores = m.colores.map((c) => { const s = c.sigla && c.sigla.length === 4 ? c.sigla : siglaColor(c.nombre, usadas); usadas.push(s); return { ...c, sigla: s }; });
      const sigla = m.sigla && m.sigla.length === 4 ? m.sigla : siglaModelo(m.nombre);
      const nm = { ...m, sigla, colores };
      if (JSON.stringify(nm) !== JSON.stringify(m)) await Store.save('modelos', nm);
      modelos.push(nm);
    }
    return regenerarCodigos(modelos);
  }

  function nuevoModelo(nombre, sigla, costo, precio, colores, talles) {
    return { id: uid(), nombre, sigla, costo, precio, colores, talles, activo: true, creado: new Date().toISOString() };
  }
  function variantesDe(modelo, existentes = []) {
    const out = [];
    modelo.colores.forEach((c) => modelo.talles.forEach((t) => {
      const ya = existentes.find((v) => v.modelo_id === modelo.id && v.color === c.nombre && v.talle === t);
      if (!ya) out.push({ id: uid(), modelo_id: modelo.id, color: c.nombre, talle: t, codigo: codigoDe(modelo, c, t), stock: 0, minimo: 2, actualizado: new Date().toISOString() });
    }));
    return out;
  }

  /* =========================================================
     3. ALMACENAMIENTO
     Local: localStorage (+ IndexedDB para imágenes).
     Nube: Supabase (tablas del archivo supabase/schema.sql).
     ========================================================= */
  const LS_DATA = 'te_panel_data_v1';
  const LS_CONN = 'te_panel_supabase';
  const TABLES = ['modelos', 'variantes', 'movimientos', 'pedidos'];

  const idb = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        const r = indexedDB.open('te-panel', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('img');
        r.onsuccess = () => { this.db = r.result; res(r.result); };
        r.onerror = () => rej(r.error);
      });
    },
    async op(mode, fn) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const tx = db.transaction('img', mode);
        const q = fn(tx.objectStore('img'));
        tx.oncomplete = () => res(q && q.result);
        tx.onerror = () => rej(tx.error);
      });
    },
    put: (k, v) => idb.op('readwrite', (s) => s.put(v, k)),
    get: (k) => idb.op('readonly', (s) => s.get(k)),
    del: (k) => idb.op('readwrite', (s) => s.delete(k)),
  };

  const Store = {
    mode: 'local',
    sb: null,
    user: null,
    data: { modelos: [], variantes: [], movimientos: [], pedidos: [], config: {} },

    /* Conexión: la guardada en este navegador o, si no hay, la de tienda/config.js */
    conn() {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(LS_CONN) || 'null'); } catch (e) { saved = null; }
      if (saved && saved.off) return null;   // el usuario eligió "Desconectar"
      if (saved && saved.url) return saved;
      const t = window.TIENDA_CONFIG || {};
      return t.supabaseUrl && t.supabaseKey ? { url: t.supabaseUrl, key: t.supabaseKey } : null;
    },

    /* Devuelve 'ok' o 'login' (falta iniciar sesión en la nube) */
    async init() {
      const c = this.conn();
      const forceLocal = sessionStorage.getItem('te_force_local') === '1';
      if (c && c.url && c.key && !forceLocal && window.supabase) {
        this.sb = window.supabase.createClient(c.url, c.key);
        const { data } = await this.sb.auth.getSession();
        if (!data.session) return 'login';
        this.user = data.session.user;
        this.mode = 'cloud';
        await this.loadCloud();
      } else {
        this.mode = 'local';
        this.loadLocal();
      }
      await this.seed();
      return 'ok';
    },

    loadLocal() {
      try {
        const d = JSON.parse(localStorage.getItem(LS_DATA) || 'null');
        if (d) this.data = { ...this.data, ...d };
      } catch (e) { /* datos dañados: se empieza de cero */ }
    },
    persistLocal() {
      if (this.mode !== 'local') return;
      try {
        // Se conservan los últimos 3000 movimientos para no llenar el almacenamiento
        this.data.movimientos = this.data.movimientos.slice(-3000);
        localStorage.setItem(LS_DATA, JSON.stringify(this.data));
      } catch (e) { toast('No se pudo guardar en este dispositivo (espacio lleno).', true); }
    },

    async loadCloud() {
      for (const t of TABLES) {
        let q = this.sb.from(t).select('*');
        if (t === 'movimientos') q = q.order('fecha', { ascending: false }).limit(1000);
        const { data, error } = await q;
        if (error) throw error;
        this.data[t] = t === 'movimientos' ? data.reverse() : data;
      }
      const { data: cfg, error } = await this.sb.from('config').select('*');
      if (error) throw error;
      this.data.config = Object.fromEntries((cfg || []).map((r) => [r.clave, r.valor]));
    },

    async seed() {
      if (this.data.modelos.length) return;
      const m = nuevoModelo('Remera unisex', 'UNIS', 9000, 20000, COLORES_INICIALES, TALLES_INICIALES);
      m.id = 'unisex';   // mismo id que el catálogo inicial de la tienda
      await this.save('modelos', m);
      await this.saveMany('variantes', variantesDe(m));
      if (!this.data.config.cotizador) await this.setConfig('cotizador', COTIZADOR_INICIAL);
    },

    put(table, row) {
      const list = this.data[table];
      const i = list.findIndex((r) => r.id === row.id);
      if (i >= 0) list[i] = row; else list.push(row);
    },
    async save(table, row) {
      this.put(table, row);
      if (this.mode === 'cloud') {
        const { data, error } = await this.sb.from(table).upsert(row).select().single();
        if (error) { toast('No se pudo guardar en la nube: ' + error.message, true); return false; }
        this.put(table, data);   // trae campos que completa la base (ej. número de pedido)
        return data;
      }
      this.persistLocal();
      return row;
    },
    async saveMany(table, rows) {
      if (!rows.length) return true;
      rows.forEach((r) => this.put(table, r));
      if (this.mode === 'cloud') {
        for (let i = 0; i < rows.length; i += 200) {
          const { error } = await this.sb.from(table).upsert(rows.slice(i, i + 200));
          if (error) { toast('No se pudo guardar en la nube: ' + error.message, true); return false; }
        }
        return true;
      }
      this.persistLocal();
      return true;
    },
    async remove(table, id) {
      this.data[table] = this.data[table].filter((r) => r.id !== id);
      if (this.mode === 'cloud') {
        const { error } = await this.sb.from(table).delete().eq('id', id);
        if (error) { toast('No se pudo borrar en la nube: ' + error.message, true); return false; }
        return true;
      }
      this.persistLocal();
      return true;
    },
    async setConfig(clave, valor) {
      this.data.config[clave] = valor;
      if (this.mode === 'cloud') {
        const { error } = await this.sb.from('config').upsert({ clave, valor });
        if (error) toast('No se pudo guardar la configuración: ' + error.message, true);
        return;
      }
      this.persistLocal();
    },

    /* Imágenes de pedidos */
    async putImage(file) {
      const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
      const id = `${uid()}.${ext}`;
      if (this.mode === 'cloud') {
        const path = `panel/${id}`;
        const { error } = await this.sb.storage.from('pedidos').upload(path, file, { contentType: file.type });
        if (error) throw error;
        return { ref: 'sb:' + path, name: file.name };
      }
      await idb.put(id, file);
      return { ref: 'idb:' + id, name: file.name };
    },
    async imageBlob(ref) {
      if (ref.startsWith('idb:')) return idb.get(ref.slice(4));
      if (ref.startsWith('sb:') && this.sb) {
        const { data, error } = await this.sb.storage.from('pedidos').download(ref.slice(3));
        if (error) throw error;
        return data;
      }
      return null;
    },
    async removeImage(ref) {
      if (ref.startsWith('idb:')) return idb.del(ref.slice(4));
      if (ref.startsWith('sb:') && this.sb) return this.sb.storage.from('pedidos').remove([ref.slice(3)]);
      return null;
    },
  };

  /* Cambio de stock con registro en el historial */
  async function changeStock(v, delta, motivo, detalle = '') {
    if (!delta) return;
    const nv = { ...v, stock: v.stock + delta, actualizado: new Date().toISOString() };
    await Store.save('variantes', nv);
    await Store.save('movimientos', { id: uid(), fecha: new Date().toISOString(), variante_id: v.id, cantidad: delta, motivo, detalle });
    return nv;
  }
  async function setStock(v, value, motivo, detalle) {
    return changeStock(v, value - v.stock, motivo, detalle);
  }

  const modeloDe = (id) => Store.data.modelos.find((m) => m.id === id);
  const colorDe = (modelo, nombre) => (modelo && modelo.colores.find((c) => c.nombre === nombre)) || { nombre, hex: '#ccc', sigla: '?' };
  const varianteLabel = (v) => { const m = modeloDe(v.modelo_id); return `${m ? m.nombre : 'Remera'} · ${v.color} · Talle ${v.talle}`; };
  const cotizador = () => ({ ...COTIZADOR_INICIAL, ...(Store.data.config.cotizador || {}) });
  /* Precio y costo por talle: si un talle tiene valores propios (Modelos y precios),
     se usan esos; si no, los del modelo. Se guardan en la config "cotizador"
     (porTalle) para que la tienda también los lea. */
  const ajusteTalle = (m, t) => (((cotizador().porTalle || {})[m && m.id]) || {})[t] || {};
  const precioTalle = (m, t) => (Number(ajusteTalle(m, t).precio) > 0 ? Number(ajusteTalle(m, t).precio) : Number((m || {}).precio) || 0);
  /* Talles seguidos con el mismo costo y precio distintos al del modelo: [{ ts, costo, precio }] */
  function gruposTalle(m) {
    const gs = [];
    (m.talles || []).forEach((t, i) => {
      const costo = costoTalle(m, t), precio = precioTalle(m, t);
      if (costo === Number(m.costo) && precio === Number(m.precio)) return;
      const g = gs[gs.length - 1];
      if (g && g.costo === costo && g.precio === precio && m.talles.indexOf(g.ts[g.ts.length - 1]) === i - 1) g.ts.push(t);
      else gs.push({ ts: [t], costo, precio });
    });
    return gs;
  }
  const costoTalle = (m, t) => (Number(ajusteTalle(m, t).costo) > 0 ? Number(ajusteTalle(m, t).costo) : Number((m || {}).costo) || 0);

  /* =========================================================
     4. NAVEGACIÓN Y VISTAS
     ========================================================= */
  const VIEWS = [
    { id: 'inicio', label: 'Inicio', sub: 'Resumen del negocio', icon: 'home', render: renderInicio },
    { id: 'consulta', label: 'Consulta rápida', sub: 'Qué talles hay', icon: 'search', render: renderConsulta },
    { id: 'pedidos', label: 'Pedidos', sub: 'Clientes y producción', icon: 'orders', render: renderPedidos },
    { id: 'resultados', label: 'Resultados', sub: 'Ventas y rentabilidad', icon: 'chart', render: renderResultados },
    { id: 'vendedores', label: 'Vendedores', sub: 'Links y comisiones', icon: 'people', render: renderVendedores },
    { id: 'stock', label: 'Stock', sub: 'Remeras lisas por talle', icon: 'stock', render: renderStock },
    { id: 'reponer', label: 'Reponer', sub: 'Lo que hay que comprar', icon: 'cart', render: renderReponer },
    { id: 'etiquetas', label: 'Códigos de barra', sub: 'Etiquetas para imprimir', icon: 'barcode', render: renderEtiquetas },
    { id: 'cotizador', label: 'Cotizador', sub: 'DTF por cm²', icon: 'quote', render: renderCotizador },
    { id: 'modelos', label: 'Modelos y precios', sub: 'Colores, talles y costos', icon: 'shirt', render: renderModelos },
    { id: 'editar', label: 'Editar imagen', sub: 'Las 10 herramientas', icon: 'edit', render: renderEditor },
    { id: 'ajustes', label: 'Ajustes', sub: 'Nube y copias', icon: 'gear', render: renderAjustes },
  ];
  let current = 'inicio';

  function renderNav() {
    $('#nav').innerHTML = VIEWS.map((v) => `
      <a class="tool-link ${v.id === current ? 'active' : ''}" href="#${v.id}" ${v.id === current ? 'aria-current="page"' : ''} title="${v.label}">
        <b aria-hidden="true">${svg(v.icon)}</b>
        <span><strong>${v.label}</strong><small>${v.sub}</small></span>
        ${v.id === 'pedidos' && pedidosActivos().filter((p) => p.estado === 'nuevo').length ? `<i class="tool-ai-badge">${pedidosActivos().filter((p) => p.estado === 'nuevo').length}</i>` : ''}
        ${v.id === 'reponer' && faltantes().filter((r) => r.faltan > 0).length ? `<i class="tool-ai-badge">${faltantes().filter((r) => r.faltan > 0).length}</i>` : ''}
      </a>`).join('');
  }

  function go(id) {
    current = VIEWS.some((v) => v.id === id) ? id : 'inicio';
    renderNav();
    const v = VIEWS.find((x) => x.id === current);
    $('#contenido').classList.toggle('is-editor', current === 'editar');
    document.title = `${v.label} · Panel Tu Estampa SF`;
    v.render($('#view'));
    const link = $(`#nav a[href="#${current}"]`);
    if (link) link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  const refresh = () => go(current);

  function head(title, desc, actions = '') {
    return `<div class="view-head"><div><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div><div class="view-actions no-print">${actions}</div></div>`;
  }

  /* =========================================================
     5. INICIO
     ========================================================= */
  const pedidosActivos = () => Store.data.pedidos.filter((p) => !['entregado', 'cancelado', 'sena'].includes(p.estado));
  const esperandoSena = () => Store.data.pedidos.filter((p) => p.estado === 'sena');
  const VENCE_DIAS = 3;
  const venceEl = (p) => new Date(new Date(p.fecha).getTime() + VENCE_DIAS * 864e5);

  /* Los pedidos de la tienda sin seña se borran solos a los 3 días (con sus imágenes) */
  async function limpiarSinSena() {
    const vencidos = esperandoSena().filter((p) => p.origen === 'tienda' && !p.sena_pagada && venceEl(p) < new Date());
    for (const p of vencidos) {
      for (const im of p.imagenes || []) { try { await Store.removeImage(im.ref); } catch (e) { /* sigue */ } }
      await Store.remove('pedidos', p.id);
    }
    if (vencidos.length) toast(vencidos.length === 1 ? `Se borró 1 pedido de la tienda que no pagó la seña en ${VENCE_DIAS} días.` : `Se borraron ${vencidos.length} pedidos de la tienda que no pagaron la seña en ${VENCE_DIAS} días.`);
  }
  const bajoMinimo = () => Store.data.variantes.filter((v) => v.stock <= v.minimo);

  /* =========================================================
     REPONER: remeras que piden los clientes y no hay en stock.
     Cuenta los pedidos que todavía no descontaron stock (los que ya
     descontaron dejan el stock en negativo si no alcanzaba).
     ========================================================= */
  function faltantes() {
    const filas = new Map();
    const fila = (modelo_id, color, talle) => {
      const k = `${modelo_id}|${color}|${talle}`;
      if (!filas.has(k)) {
        const v = Store.data.variantes.find((x) => x.modelo_id === modelo_id && x.color === color && x.talle === talle) || null;
        filas.set(k, { modelo_id, color, talle, v, stock: v ? v.stock : 0, piden: 0, espera: 0, pedidos: [] });
      }
      return filas.get(k);
    };
    for (const p of Store.data.pedidos) {
      if (p.stock_descontado || ['entregado', 'cancelado'].includes(p.estado)) continue;
      const enEspera = p.estado === 'sena' && !p.sena_pagada;   // todavía no pagaron la seña
      for (const it of p.items || []) {
        if (it.tipo || !it.color) continue;
        const f = fila(it.modelo_id, it.color, it.talle);
        const n = Number(it.cantidad) || 1;
        if (enEspera) f.espera += n; else { f.piden += n; if (!f.pedidos.includes(p)) f.pedidos.push(p); }
      }
    }
    // Pedidos ya en producción que dejaron el stock en negativo
    Store.data.variantes.filter((v) => v.stock < 0).forEach((v) => fila(v.modelo_id, v.color, v.talle));
    const disp = (f) => Math.max(0, f.stock);
    return [...filas.values()].map((f) => ({
      ...f,
      faltan: Math.max(0, f.piden - f.stock),
      faltanEspera: Math.max(0, f.piden + f.espera - f.stock) - Math.max(0, f.piden - f.stock),
      despues: disp(f) - f.piden,
    })).filter((f) => f.faltan > 0 || f.faltanEspera > 0);
  }
  const ordenVar = (a, b) => {
    const m = modeloDe(a.modelo_id) || { colores: [], talles: [] };
    return String(a.modelo_id).localeCompare(String(b.modelo_id))
      || m.colores.findIndex((c) => c.nombre === a.color) - m.colores.findIndex((c) => c.nombre === b.color)
      || m.talles.indexOf(a.talle) - m.talles.indexOf(b.talle);
  };
  const remeraTxt = (r) => `${(modeloDe(r.modelo_id) || {}).nombre || 'Remera'} ${r.color} T${r.talle}`;
  /* Texto para mandarle al proveedor: agrupado por modelo y color */
  /* Agrupa lo que hay que pedir por modelo y color, con los talles en orden */
  function gruposProveedor(items) {
    const grupos = new Map();
    items.filter((x) => x.cant > 0).sort(ordenVar).forEach((x) => {
      const k = `${x.modelo_id}|${x.color}`;
      if (!grupos.has(k)) grupos.set(k, { modelo: (modeloDe(x.modelo_id) || {}).nombre || 'Remera', modelo_id: x.modelo_id, color: x.color, talles: [], total: 0 });
      const g = grupos.get(k);
      g.talles.push({ talle: x.talle, cant: x.cant });
      g.total += x.cant;
    });
    return [...grupos.values()];
  }
  const plural = (n) => `${n} ${n === 1 ? 'remera' : 'remeras'}`;
  /* Texto para WhatsApp: un bloque por color, un talle por renglón */
  function listaProveedor(items) {
    const gs = gruposProveedor(items);
    const total = gs.reduce((a, g) => a + g.total, 0);
    return [
      '*Pedido de remeras · Tu Estampa SF*',
      fmtDate(new Date()),
      ...gs.map((g) => `\n*${g.modelo} · ${g.color}* (${plural(g.total)})\n${g.talles.map((t) => `   Talle ${t.talle}: ${t.cant}`).join('\n')}`),
      `\n*Total: ${plural(total)}*`,
    ].join('\n');
  }

  let reponerConMinimo = false;
  function renderReponer(el) {
    const falt = faltantes().sort(ordenVar);
    const urg = falt.filter((r) => r.faltan > 0);
    const espera = falt.filter((r) => r.faltanEspera > 0);
    const enFaltantes = new Set(urg.map((r) => r.v && r.v.id));
    const bajos = Store.data.variantes.filter((v) => v.stock < v.minimo && !enFaltantes.has(v.id)).sort(ordenVar);
    const aPedir = [
      ...urg.map((r) => ({ modelo_id: r.modelo_id, color: r.color, talle: r.talle, cant: r.faltan })),
      ...(reponerConMinimo ? bajos.map((v) => ({ modelo_id: v.modelo_id, color: v.color, talle: v.talle, cant: v.minimo - Math.max(0, v.stock) })) : []),
    ];
    const totalFaltan = urg.reduce((a, r) => a + r.faltan, 0);
    const dot = (r) => `<span class="color-name"><i style="background:${colorDe(modeloDe(r.modelo_id), r.color).hex}"></i>${esc(remeraTxt(r))}</span>`;
    el.innerHTML = head('Reponer stock', 'Las remeras que te pidieron los clientes y no tenés, para comprarle al proveedor. Se actualiza solo con cada pedido.', `
        <button type="button" class="panel-btn" data-act="csv" ${aPedir.length ? '' : 'disabled'}>↓ Excel (CSV)</button>
        <button type="button" class="panel-btn" data-act="copy" ${aPedir.length ? '' : 'disabled'}>⧉ Copiar lista</button>
        <button type="button" class="panel-btn primary" data-act="wa" ${aPedir.length ? '' : 'disabled'}>Enviar a mi WhatsApp</button>`) + `
      <div class="stats">
        <div class="stat ${totalFaltan ? 'is-alert' : ''}"><small>Faltan para pedidos</small><strong>${totalFaltan}</strong><span>${urg.length} ${urg.length === 1 ? 'combinación' : 'combinaciones'} de color y talle</span></div>
        <div class="stat"><small>Si pagan la seña</small><strong>${espera.reduce((a, r) => a + r.faltanEspera, 0)}</strong><span>faltarían además</span></div>
        <div class="stat"><small>Debajo del mínimo</small><strong>${bajos.length}</strong><span>sin contar las de arriba</span></div>
      </div>
      <section class="box"><h2>🛒 Faltan para pedidos de clientes</h2>${urg.length ? `
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Remera</th><th class="num">Piden</th><th class="num">Stock</th><th class="num">Faltan</th><th>Pedidos</th><th></th></tr></thead><tbody>
        ${urg.map((r, i) => `<tr><td>${dot(r)}</td><td class="num">${r.piden}</td><td class="num">${r.stock}</td><td class="num"><b>${r.faltan}</b></td>
          <td style="white-space:normal">${r.pedidos.map((p) => `<a href="#" data-ped="${p.id}">#${p.numero || '–'} ${esc(p.cliente)}</a>`).join(', ') || '<span class="field-help">Ya en producción</span>'}</td>
          <td>${r.v ? `<button type="button" class="panel-btn" data-llego="${i}">✓ Llegó</button>` : '<span class="field-help">Sin código: agregá el color o talle en Modelos</span>'}</td></tr>`).join('')}
        </tbody></table></div>` : '<p class="empty">Tenés stock para todos los pedidos. ✓</p>'}
      </section>
      ${espera.length ? `<section class="box"><h2>⏳ Si pagan la seña</h2><p>Pedidos de la tienda que todavía no pagaron. Si los confirman, también faltarían:</p>
        <div class="table-wrap"><table class="tbl"><thead><tr><th>Remera</th><th class="num">Faltarían</th></tr></thead><tbody>
        ${espera.map((r) => `<tr><td>${dot(r)}</td><td class="num">${r.faltanEspera}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
      <section class="box"><details ${bajos.length && !urg.length ? 'open' : ''}><summary><h2 style="display:inline">📉 Debajo del stock mínimo (${bajos.length})</h2></summary>
        ${bajos.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Remera</th><th class="num">Stock</th><th class="num">Mín.</th><th class="num">Para llegar</th></tr></thead><tbody>
        ${bajos.map((v) => `<tr><td>${dot(v)}</td><td class="num">${v.stock}</td><td class="num">${v.minimo}</td><td class="num">${v.minimo - Math.max(0, v.stock)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Nada debajo del mínimo. ✓</p>'}
      </details>
      <label class="check" style="margin-top:10px"><input type="checkbox" id="rp-min" ${reponerConMinimo ? 'checked' : ''}> Sumar a la lista del proveedor lo que falta para llegar al mínimo</label></section>
      ${aPedir.length ? `<section class="box"><h2>Lista para el proveedor · ${plural(aPedir.reduce((a, x) => a + x.cant, 0))}</h2>
        <div class="prov-grid">${gruposProveedor(aPedir).map((g) => `<div class="prov-card">
          <h3><i style="background:${colorDe(modeloDe(g.modelo_id), g.color).hex}"></i>${esc(g.modelo)} · ${esc(g.color)}</h3>
          <table><tbody>${g.talles.map((t) => `<tr><td>Talle ${esc(t.talle)}</td><td>${t.cant}</td></tr>`).join('')}</tbody>
          <tfoot><tr><td>Total</td><td>${g.total}</td></tr></tfoot></table></div>`).join('')}</div>
        <div class="row-actions" style="justify-content:flex-start;margin-top:12px">
          <button type="button" class="panel-btn primary" data-act="wa">Enviar a mi WhatsApp</button>
          <button type="button" class="panel-btn" data-act="copy">⧉ Copiar lista</button></div>
        <p class="field-help">Se manda al WhatsApp del negocio (${esc(waNegocioLindo())}). Desde ahí lo reenviás al proveedor.</p></section>` : ''}`;
    $('#rp-min', el).addEventListener('change', (e) => { reponerConMinimo = e.target.checked; refresh(); });
    $$('[data-ped]', el).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); pedidoDetalle(a.dataset.ped); }));
    $$('[data-llego]', el).forEach((b) => b.addEventListener('click', async () => {
      const r = urg[Number(b.dataset.llego)];
      const q = Math.round(Number(prompt(`¿Cuántas ${remeraTxt(r)} llegaron?`, String(r.faltan))) || 0);
      if (q <= 0) return;
      await changeStock(r.v, q, 'Ingreso de mercadería', 'Reposición para pedidos');
      toast(`＋${q} ${remeraTxt(r)} cargadas al stock.`);
      refresh();
    }));
    $$('[data-act="copy"]', el).forEach((b) => b.addEventListener('click', async () => {
      const t = listaProveedor(aPedir);
      try { await navigator.clipboard.writeText(t); toast('Lista copiada: pegala en el WhatsApp del proveedor.'); } catch (e) { prompt('Copiá la lista:', t); }
    }));
    // Abre WhatsApp con la lista lista para mandarte a tu propio número
    $$('[data-act="wa"]', el).forEach((b) => b.addEventListener('click', () => {
      const link = waLink(waNegocio(), listaProveedor(aPedir));
      if (!link) { toast('Falta el WhatsApp del negocio en tienda/config.js.', true); return; }
      window.open(link, '_blank', 'noopener');
    }));
    el.querySelector('[data-act="csv"]').addEventListener('click', () => {
      const filas = [['Modelo', 'Color', 'Talle', 'Cantidad a pedir', 'Stock actual', 'Pedidos']];
      aPedir.slice().sort(ordenVar).forEach((x) => {
        const r = urg.find((u) => u.modelo_id === x.modelo_id && u.color === x.color && u.talle === x.talle);
        const v = Store.data.variantes.find((y) => y.modelo_id === x.modelo_id && y.color === x.color && y.talle === x.talle);
        filas.push([(modeloDe(x.modelo_id) || {}).nombre || '', x.color, x.talle, x.cant, v ? v.stock : 0, r ? r.pedidos.map((p) => `#${p.numero || ''} ${p.cliente}`).join(' / ') : 'Stock mínimo']);
      });
      const csv = '\ufeff' + filas.map((f) => f.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n');
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `reponer-${new Date().toISOString().slice(0, 10)}.csv`);
    });
  }

  /* =========================================================
     RESPALDO COMPLETO: datos + imágenes de los pedidos en un .zip
     ========================================================= */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  // ZIP "store" (sin compresión: las imágenes ya vienen comprimidas). archivos: [{ nombre, datos: Uint8Array }]
  function armarZip(archivos) {
    const enc = new TextEncoder(), partes = [], central = [];
    let off = 0;
    const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff, dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
    archivos.forEach((a) => {
      const nom = enc.encode(a.nombre), crc = crc32(a.datos), n = a.datos.length;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, dt, true); h.setUint16(12, dd, true); h.setUint32(14, crc, true); h.setUint32(18, n, true); h.setUint32(22, n, true);
      h.setUint16(26, nom.length, true); h.setUint16(28, 0, true);
      partes.push(new Uint8Array(h.buffer), nom, a.datos);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, dt, true); c.setUint16(14, dd, true); c.setUint32(16, crc, true); c.setUint32(20, n, true); c.setUint32(24, n, true);
      c.setUint16(28, nom.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nom);
      off += 30 + nom.length + n;
    });
    const tamC = central.reduce((a, x) => a + x.length, 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, tamC, true); fin.setUint32(16, off, true);
    return new Blob([...partes, ...central, new Uint8Array(fin.buffer)], { type: 'application/zip' });
  }
  // Lee un archivo de un ZIP hecho por armarZip (sin compresión)
  function leerDeZip(buf, nombre) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
    let i = 0;
    while (i + 30 <= u8.length && dv.getUint32(i, true) === 0x04034b50) {
      const met = dv.getUint16(i + 8, true), tam = dv.getUint32(i + 18, true), ln = dv.getUint16(i + 26, true), le = dv.getUint16(i + 28, true);
      const nom = dec.decode(u8.subarray(i + 30, i + 30 + ln)), ini = i + 30 + ln + le;
      if (nom === nombre) { if (met !== 0) throw new Error('El zip está comprimido: descomprimilo y elegí el archivo datos.json.'); return dec.decode(u8.subarray(ini, ini + tam)); }
      i = ini + tam;
    }
    return null;
  }
  const respaldoCfg = () => Store.data.config.respaldo || {};
  const diasSinRespaldo = () => { const u = respaldoCfg().ultimo; return u ? Math.floor((Date.now() - new Date(u).getTime()) / 864e5) : null; };
  /* ---------- Respaldo en Google Drive (Apps Script del dueño) ---------- */
  const driveCfg = () => Store.data.config.drive || {};
  const carpetaDeLink = (t) => { const m = String(t || '').match(/folders\/([\w-]{10,})/) || String(t || '').match(/^([\w-]{20,})$/); return m ? m[1] : ''; };
  function codigoAppsScript(carpeta, token) {
    return `// Respaldo de Tu Estampa SF en Google Drive
// Guarda en tu carpeta los respaldos que manda la app y borra los de más de 60 días.
const CARPETA = '${carpeta}';
const CLAVE = '${token}';
const GUARDAR_DIAS = 60;

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.clave !== CLAVE) return salida({ ok: false, error: 'clave incorrecta' });
    const carpeta = DriveApp.getFolderById(CARPETA);
    if (d.prueba) return salida({ ok: true, carpeta: carpeta.getName() });
    const blob = Utilities.newBlob(Utilities.base64Decode(d.base64), d.tipo || 'application/octet-stream', d.nombre);
    const viejos = carpeta.getFilesByName(d.nombre);
    while (viejos.hasNext()) viejos.next().setTrashed(true);
    carpeta.createFile(blob);
    limpiar(carpeta);
    return salida({ ok: true });
  } catch (err) {
    return salida({ ok: false, error: String(err) });
  }
}

function limpiar(carpeta) {
  const limite = Date.now() - GUARDAR_DIAS * 864e5;
  const it = carpeta.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (/^respaldo-/.test(f.getName()) && f.getDateCreated().getTime() < limite) f.setTrashed(true);
  }
}

function salida(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Ejecutá esta función una vez para darle permiso a tu Drive
function autorizar() {
  Logger.log('Carpeta: ' + DriveApp.getFolderById(CARPETA).getName());
}
`;
  }
  const aBase64 = async (blob) => { const u8 = new Uint8Array(await blob.arrayBuffer()); let b = ''; for (let i = 0; i < u8.length; i += 0x8000) b += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(b); };
  async function enviarADrive(nombre, blob, tipo) {
    const d = driveCfg();
    if (!d.url || !d.token) throw new Error('Primero configurá Google Drive en Ajustes.');
    const res = await fetch(d.url, { method: 'POST', body: JSON.stringify({ clave: d.token, nombre, tipo, base64: await aBase64(blob) }) });
    const out = await res.json().catch(() => ({}));
    if (!out.ok) throw new Error(out.error || `Drive no respondió (${res.status})`);
  }

  function driveForm() {
    const d = driveCfg();
    // La clave se crea una sola vez (y queda guardada aunque cierres la ventana a mitad de camino)
    const token = d.token || localStorage.getItem('te_drive_token') || Array.from(crypto.getRandomValues(new Uint8Array(18)), (x) => x.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('te_drive_token', token);
    let carpeta = d.carpeta || '11qNjqR45SC8QHdcoopx37aeRBjKKIiBq';
    openModal('Respaldo automático en Google Drive', `
      <ol class="drv-pasos">
        <li><b>Carpeta de Drive.</b> Pegá el link de la carpeta donde querés los respaldos.
          <input type="url" id="drv-carpeta" value="https://drive.google.com/drive/folders/${esc(carpeta)}"></li>
        <li><b>Copiá el programa.</b> <button type="button" class="panel-btn" id="drv-copiar">📋 Copiar el código</button>
          <details><summary>Ver el código</summary><pre class="cq-msg drv-code" id="drv-code"></pre></details></li>
        <li><b>Pegalo en Google.</b> Entrá a <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com</a> con la misma cuenta de Google de la carpeta. Se abre un proyecto nuevo: borrá lo que tiene, pegá el código y guardá (💾).</li>
        <li><b>Dale permiso.</b> Arriba, en el menú de funciones, elegí <b>autorizar</b> y tocá <b>▷ Ejecutar</b>. Google te pide permiso: elegí tu cuenta → <i>Configuración avanzada</i> → <i>Ir a … (no seguro)</i> → <b>Permitir</b>. Es tu propio programa.</li>
        <li><b>Publicalo.</b> Arriba a la derecha: <b>Implementar → Nueva implementación</b> → en el engranaje elegí <b>Aplicación web</b> → «Ejecutar como»: <b>Yo</b> · «Quién tiene acceso»: <b>Cualquier usuario</b> → <b>Implementar</b>. Copiá la <b>URL de la aplicación web</b>.</li>
        <li><b>Pegá esa URL acá.</b>
          <input type="url" id="drv-url" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(d.url || '')}"></li>
      </ol>
      <p class="field-help">«Cualquier usuario» no le da acceso a tu Drive a nadie: el programa solo acepta archivos que traigan la clave secreta que tiene adentro.</p>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cancelar</button><button type="button" class="download" id="drv-ok">Probar y guardar</button></div>`, (body) => {
      const pintar = () => { $('#drv-code', body).textContent = codigoAppsScript(carpeta, token); };
      $('#drv-carpeta', body).addEventListener('input', (e) => { const c = carpetaDeLink(e.target.value); if (c) { carpeta = c; pintar(); } });
      $('#drv-copiar', body).addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(codigoAppsScript(carpeta, token)); toast('Código copiado: pegalo en script.google.com.'); }
        catch (e) { body.querySelector('details').open = true; toast('No pude copiar: seleccioná el código y copialo a mano.', true); }
      });
      $('#drv-ok', body).addEventListener('click', async (e) => {
        const url = $('#drv-url', body).value.trim();
        if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/.test(url)) { toast('Pegá la URL de la aplicación web (termina en /exec).', true); return; }
        const b = e.currentTarget; b.disabled = true; b.textContent = 'Probando…';
        try {
          const res = await fetch(url, { method: 'POST', body: JSON.stringify({ clave: token, prueba: true }) });
          const out = await res.json();
          if (!out.ok) throw new Error(out.error || 'sin respuesta');
          await Store.setConfig('drive', { url, token, carpeta });
          closeModal();
          toast(`¡Listo! Los respaldos se guardan en «${out.carpeta}».`);
          refresh();
        } catch (err) {
          toast('No pude conectar: ' + (err.message || err) + '. Revisá los pasos 4 y 5.', true);
          b.disabled = false; b.textContent = 'Probar y guardar';
        }
      });
      pintar();
    });
  }

  async function respaldoCompleto(btn, aDrive = false) {
    const txt = btn ? btn.textContent : '';
    const paso = (t) => { if (btn) btn.textContent = t; };
    if (btn) btn.disabled = true;
    try {
      const enc = new TextEncoder(), archivos = [];
      const fecha = new Date().toISOString();
      archivos.push({ nombre: 'datos.json', datos: enc.encode(JSON.stringify({ app: 'tuestampa-panel', version: 2, fecha, data: Store.data }, null, 1)) });
      // Imágenes de los pedidos (diseños de los clientes)
      const imgs = [];
      Store.data.pedidos.forEach((p) => (p.imagenes || []).forEach((im) => imgs.push({ p, im })));
      let ok = 0, fallas = 0;
      for (let k = 0; k < imgs.length; k++) {
        paso(`Bajando imágenes ${k + 1} de ${imgs.length}…`);
        const { p, im } = imgs[k];
        try {
          const b = await Store.imageBlob(im.ref);
          if (!b) { fallas++; continue; }
          const limpio = String(im.name || 'imagen').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 80);
          const cli = String(p.cliente || '').replace(/[^\wáéíóúñÁÉÍÓÚÑ]+/g, '-').slice(0, 30);
          archivos.push({ nombre: `imagenes/pedido-${p.numero || String(p.id).slice(0, 6)}-${cli}/${String(k + 1).padStart(3, '0')}-${limpio}`, datos: new Uint8Array(await b.arrayBuffer()) });
          ok++;
        } catch (e) { fallas++; }
      }
      archivos.push({ nombre: 'LEEME.txt', datos: enc.encode(`Respaldo de Tu Estampa SF - ${new Date().toLocaleString('es-AR')}\r\n\r\ndatos.json: modelos, stock, movimientos, pedidos, recibos, presupuestos, cotizador y ajustes.\r\nimagenes/: los diseños de cada pedido (${ok} imágenes).\r\n\r\nPara restaurar: Panel > Ajustes > Restaurar copia, y elegí este .zip (o el datos.json).\r\nGuardá este archivo fuera de la PC: Google Drive, un pendrive o mandatelo por mail.\r\n`) });
      paso('Armando el archivo…');
      const zip = armarZip(archivos), nombreZip = `respaldo-completo-${fecha.slice(0, 10)}.zip`;
      if (aDrive && zip.size < 35e6) { paso('Subiendo a Google Drive…'); await enviarADrive(nombreZip, zip, 'application/zip'); }
      else { if (aDrive) toast('El respaldo es muy grande para mandarlo a Drive: se descarga y lo subís a mano.', true); downloadBlob(zip, nombreZip); }
      await Store.setConfig('respaldo', { ultimo: fecha, imagenes: ok });
      document.querySelectorAll('.aviso-respaldo').forEach((a) => a.remove());
      toast(`Respaldo ${aDrive && zip.size < 35e6 ? 'guardado en tu Google Drive' : 'descargado'}: datos + ${ok} ${ok === 1 ? 'imagen' : 'imágenes'}${fallas ? ` (${fallas} no se pudieron bajar)` : ''}.${aDrive && zip.size < 35e6 ? '' : ' Guardalo en Drive o en un pendrive.'}`);
    } catch (err) {
      toast('No se pudo armar el respaldo: ' + (err.message || err), true);
    }
    if (btn) { btn.disabled = false; btn.textContent = txt; }
  }

  /* =========================================================
     CONSULTA RÁPIDA: qué talles hay, en dos toques (para responder a un cliente)
     ========================================================= */
  const cq = { modelo: null, color: null, q: '', tab: 'stock' };
  /* ---------- Precio rápido: para cotizar en el momento ---------- */
  const pr = { tipo: 'uv', w: 5, h: 5, cant: 10, modelo: null, talle: '', est: [[9, 9]], lineas: [] };
  const PR_TIPOS = [
    ['uv', '✨ Stickers UV', [[3, 3], [5, 5], [7, 7], [10, 10]]],
    ['dtf', '🖨 Estampa DTF', [[9, 9], [20, 20], [28, 35], [30, 40]]],
    ['remera', '👕 Remera estampada', [[9, 9], [28, 35], [30, 40]]],
    ['servicio', '🧵 Estampado en prenda del cliente', [[9, 9], [28, 35], [30, 40]]],
  ];
  const PR_NOMBRE = { '9x9': 'logo', '28x35': 'A4', '30x40': 'A3' };
  // Precio de una estampa o sticker según el cotizador (mismas cuentas que la tienda)
  function precioPieza(mat, w, h, fijo) {
    const c = cotizador(), area = (Number(w) || 0) * (Number(h) || 0);
    const cm2 = mat === 'uv' ? (Number(c.uvCosto) || 12000) / ((Number(c.uvRollo) || 27) * 100) * (1 + c.merma / 100) : c.metro / (c.ancho * 100) * (1 + c.merma / 100);
    return { precio: area > 0 ? roundUp(area * cm2 * (1 + c.ganancia / 100) + fijo, c.redondeo) : 0, costo: area * cm2 };
  }
  function cotizarRapido() {
    const c = cotizador(), cant = Math.max(1, Math.round(Number(pr.cant) || 1));
    const med = `${num(pr.w, 1)} × ${num(pr.h, 1)} cm`;
    if (pr.tipo === 'uv' || pr.tipo === 'dtf') {
      const x = precioPieza(pr.tipo, pr.w, pr.h, Number(pr.tipo === 'uv' ? c.uvFijo : c.dtfFijo) || 0);
      return { unit: x.precio, costo: x.costo, cant, det: `${pr.tipo === 'uv' ? 'Sticker DTF UV' : 'Estampa DTF'} ${med}` };
    }
    if (pr.tipo === 'servicio') {
      const x = precioPieza('dtf', pr.w, pr.h, 0);
      return { unit: roundUp(x.precio + (Number(c.servicio) || 0), c.redondeo), costo: x.costo, cant, det: `Estampado en prenda del cliente (estampa ${med})` };
    }
    const m = modeloDe(pr.modelo) || Store.data.modelos[0];
    if (!m) return { unit: 0, costo: 0, cant, det: 'Remera' };
    const ests = pr.est.map(([w, h]) => precioPieza('dtf', w, h, Number(c.fijo) || 0));
    const base = pr.talle ? precioTalle(m, pr.talle) : m.precio;
    return { unit: base + ests.reduce((a, e) => a + e.precio, 0), costo: (pr.talle ? costoTalle(m, pr.talle) : m.costo) + ests.reduce((a, e) => a + e.costo, 0), cant,
      det: `${m.nombre}${pr.talle ? ` talle ${pr.talle}` : ''} con ${pr.est.map(([w, h]) => `estampa ${num(w, 1)} × ${num(h, 1)} cm`).join(' + ')}` };
  }
  function pintarPrecio(box) {
    const c = cotizador(), modelos = Store.data.modelos;
    if (!pr.modelo || !modeloDe(pr.modelo)) pr.modelo = (modelos.find((m) => m.activo !== false) || modelos[0] || {}).id;
    const tipo = PR_TIPOS.find((t) => t[0] === pr.tipo);
    const r = cotizarRapido(), total = r.unit * r.cant, costo = r.costo * r.cant, margen = total ? Math.round((total - costo) / total * 100) : 0;
    // Uno de los dos lados tiene que entrar en el ancho útil del film (el otro puede ser más largo: se gira)
    const anchoUtil = pr.tipo === 'uv' ? Number(c.uvAncho) || 26 : Number(c.dtfAncho) || 59;
    const medidas = pr.tipo === 'remera' ? pr.est : [[pr.w, pr.h]];
    const noEntra = medidas.filter(([w, h]) => Math.min(Number(w) || 0, Number(h) || 0) > anchoUtil);
    const m = modeloDe(pr.modelo);
    const chipMed = (w, h, act, data) => `<button type="button" class="cq-chip" ${data} aria-pressed="${act}">${num(w, 1)}×${num(h, 1)}${PR_NOMBRE[`${w}x${h}`] ? ` <small>${PR_NOMBRE[`${w}x${h}`]}</small>` : ''}</button>`;
    box.innerHTML = `
      <div class="cq-chips" role="group" aria-label="Qué cotizar">${PR_TIPOS.map(([k, l]) => `<button type="button" class="cq-chip" data-pt="${k}" aria-pressed="${k === pr.tipo}">${l}</button>`).join('')}</div>
      ${pr.tipo === 'remera' ? `
        <div class="cq-chips" role="group" aria-label="Modelo">${modelos.map((x) => `<button type="button" class="cq-chip" data-pm="${x.id}" aria-pressed="${x.id === pr.modelo}">${esc(x.nombre)}</button>`).join('')}</div>
        <div class="cq-chips" role="group" aria-label="Talle"><button type="button" class="cq-chip" data-ptl="" aria-pressed="${!pr.talle}">Talle común</button>${m ? m.talles.filter((t) => precioTalle(m, t) !== m.precio).map((t) => `<button type="button" class="cq-chip" data-ptl="${esc(t)}" aria-pressed="${String(pr.talle) === String(t)}">T${esc(t)} <small>${money(precioTalle(m, t))}</small></button>`).join('') : ''}</div>
        ${pr.est.map(([w, h], i) => `<div class="pr-est"><b>Estampa ${i + 1}</b><div class="cq-chips">${tipo[2].map(([a, b]) => chipMed(a, b, a === w && b === h, `data-pe="${i}" data-w="${a}" data-h="${b}"`)).join('')}</div>
          <div class="pr-med"><label>Ancho <input type="number" min="1" step="0.5" data-pew="${i}" value="${w}" inputmode="decimal"></label><label>Alto <input type="number" min="1" step="0.5" data-peh="${i}" value="${h}" inputmode="decimal"></label>${pr.est.length > 1 ? `<button type="button" class="icon-btn danger" data-pex="${i}" aria-label="Quitar estampa ${i + 1}">✕</button>` : ''}</div></div>`).join('')}
        ${pr.est.length < 3 ? '<button type="button" class="panel-btn" id="pr-est-add">＋ Otra estampa (espalda, manga…)</button>' : ''}` : `
        <div class="cq-chips" role="group" aria-label="Medida">${tipo[2].map(([a, b]) => chipMed(a, b, a === Number(pr.w) && b === Number(pr.h), `data-pw="${a}" data-ph="${b}"`)).join('')}</div>
        <div class="pr-med"><label>Ancho (cm) <input type="number" min="0.5" step="0.5" id="pr-w" value="${pr.w}" inputmode="decimal"></label><label>Alto (cm) <input type="number" min="0.5" step="0.5" id="pr-h" value="${pr.h}" inputmode="decimal"></label></div>`}
      <div class="pr-med"><label>Cantidad <input type="number" min="1" step="1" id="pr-cant" value="${pr.cant}" inputmode="numeric"></label></div>
      ${noEntra.length ? `<div class="pr-noentra" role="alert">⚠ <b>${noEntra.map(([w, h]) => `${num(w, 1)} × ${num(h, 1)} cm`).join(' y ')} no entra</b> en el film: el ancho útil ${pr.tipo === 'uv' ? 'del UV' : 'del DTF'} es de <b>${num(anchoUtil, 1)} cm</b>. Uno de los dos lados tiene que medir ${num(anchoUtil, 1)} cm o menos (el otro puede ser más largo). Si es más grande, se arma en partes.</div>` : `
      <div class="pr-res">
        <div><small>Precio c/u</small><strong>${money(r.unit)}</strong></div>
        <div><small>Total × ${r.cant}</small><strong>${money(total)}</strong></div>
        <div><small>Te queda</small><strong style="color:#1e7a3c">${money(total - costo)}</strong><span>margen ${margen} %</span></div>
      </div>`}
      <p class="field-help">Costo ${pr.tipo === 'remera' ? 'remera + film' : 'del film'}: ${money(costo)}. ${pr.tipo === 'uv' ? `Incluye ${money(c.uvFijo)} fijo por sticker.` : pr.tipo === 'dtf' ? `Incluye ${money(c.dtfFijo)} fijo por estampa.` : pr.tipo === 'servicio' ? `Incluye ${money(c.servicio)} de estampado + el film.` : `Cada estampa incluye ${money(c.fijo)} de planchado.`} Si negociás un precio menor, mirá que el margen no baje de 30 %.</p>
      ${pr.lineas.length ? `<div class="pr-lista"><b>En este presupuesto:</b>${pr.lineas.map((l, i) => `<div>${l.cant}× ${esc(l.det)} <span>${money(l.imp)}</span><button type="button" class="icon-btn danger" data-plx="${i}" aria-label="Quitar renglón">✕</button></div>`).join('')}<div class="pr-tot">Total <span>${money(pr.lineas.reduce((a, l) => a + l.imp, 0))}</span></div></div>` : ''}
      <div class="row-actions" style="justify-content:flex-start">
        <button type="button" class="panel-btn" id="pr-sumar">＋ Sumar al presupuesto</button>
        <a class="download" id="pr-wa" target="_blank" rel="noopener">📲 Mandar precio por WhatsApp</a>
        <button type="button" class="panel-btn" id="pr-pdf">📄 Presupuesto PDF</button>
      </div>`;
    // Mensaje: lo que hay en la lista, o la cotización actual
    const lineas = pr.lineas.length ? pr.lineas : [{ cant: r.cant, det: r.det, imp: total, unit: r.unit }];
    const msg = `¡Hola! Te paso el precio:\n${lineas.map((l) => `• ${l.cant} × ${l.det}: ${money(l.unit || Math.round(l.imp / l.cant))} c/u = ${money(l.imp)}`).join('\n')}${lineas.length > 1 ? `\nTotal: ${money(lineas.reduce((a, l) => a + l.imp, 0))}` : ''}\n\nTu Estampa SF 👕`;
    $('#pr-wa', box).href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    if (noEntra.length) ['#pr-sumar', '#pr-wa', '#pr-pdf'].forEach((sel) => { const x = $(sel, box); if (!pr.lineas.length || sel === '#pr-sumar') { x.setAttribute('aria-disabled', 'true'); x.classList.add('is-disabled'); x.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); toast('Primero corregí la medida: no entra en el film.', true); }, true); } });
    const re = () => pintarPrecio(box);
    $$('[data-pt]', box).forEach((b) => b.addEventListener('click', () => { pr.tipo = b.dataset.pt; const t = PR_TIPOS.find((x) => x[0] === pr.tipo); [pr.w, pr.h] = t[2][pr.tipo === 'uv' ? 1 : 0]; re(); }));
    $$('[data-pm]', box).forEach((b) => b.addEventListener('click', () => { pr.modelo = b.dataset.pm; pr.talle = ''; re(); }));
    $$('[data-ptl]', box).forEach((b) => b.addEventListener('click', () => { pr.talle = b.dataset.ptl; re(); }));
    $$('[data-pw]', box).forEach((b) => b.addEventListener('click', () => { pr.w = Number(b.dataset.pw); pr.h = Number(b.dataset.ph); re(); }));
    $$('[data-pe]', box).forEach((b) => b.addEventListener('click', () => { pr.est[Number(b.dataset.pe)] = [Number(b.dataset.w), Number(b.dataset.h)]; re(); }));
    $$('[data-pex]', box).forEach((b) => b.addEventListener('click', () => { pr.est.splice(Number(b.dataset.pex), 1); re(); }));
    $$('[data-plx]', box).forEach((b) => b.addEventListener('click', () => { pr.lineas.splice(Number(b.dataset.plx), 1); re(); }));
    const ea = $('#pr-est-add', box);
    if (ea) ea.addEventListener('click', () => { pr.est.push([28, 35]); re(); });
    // Campos numéricos: recalculan al salir del campo (así no se pierde el foco mientras escribís)
    const alCambiar = (sel, fn) => { const i = $(sel, box); if (i) i.addEventListener('change', () => { fn(Number(i.value) || 0); re(); }); };
    alCambiar('#pr-w', (v) => { pr.w = Math.max(0.5, v); });
    alCambiar('#pr-h', (v) => { pr.h = Math.max(0.5, v); });
    alCambiar('#pr-cant', (v) => { pr.cant = Math.max(1, Math.round(v)); });
    $$('[data-pew]', box).forEach((i) => i.addEventListener('change', () => { pr.est[Number(i.dataset.pew)][0] = Math.max(1, Number(i.value) || 1); re(); }));
    $$('[data-peh]', box).forEach((i) => i.addEventListener('change', () => { pr.est[Number(i.dataset.peh)][1] = Math.max(1, Number(i.value) || 1); re(); }));
    $('#pr-sumar', box).addEventListener('click', () => { pr.lineas.push({ cant: r.cant, det: r.det, imp: total, unit: r.unit, lista: total }); toast('Sumado. Podés cotizar otra cosa y sumarla también.'); re(); });
    $('#pr-pdf', box).addEventListener('click', () => presupuestoForm(null, { renglones: lineas.map((l) => ({ cant: l.cant, det: l.det, imp: l.imp, lista: l.imp })) }));
  }
  const sinTilde = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const listaY = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}` : xs[0] || '');
  function renderConsulta(el) {
    const modelos = Store.data.modelos;
    if (!modelos.length) { el.innerHTML = head('Consulta rápida', 'Primero cargá un modelo en Modelos y precios.'); return; }
    if (!cq.modelo || !modeloDe(cq.modelo)) { cq.modelo = modelos[0].id; cq.color = null; }
    el.innerHTML = head('Consulta rápida', 'Para responder en el momento: qué talles hay y cuánto sale.') + `
      <div class="tabs cq-tabs" role="tablist"><button type="button" role="tab" data-cqt="stock" aria-selected="${cq.tab === 'stock'}" class="${cq.tab === 'stock' ? 'on' : ''}">🔎 Stock</button><button type="button" role="tab" data-cqt="precio" aria-selected="${cq.tab === 'precio'}" class="${cq.tab === 'precio' ? 'on' : ''}">＄ Precio rápido</button></div>
      <div class="cq pr" id="cq-precio" ${cq.tab === 'precio' ? '' : 'hidden'}></div>
      <div class="cq" ${cq.tab === 'stock' ? '' : 'hidden'}>
        <label class="cq-buscar"><span class="sr-only">Buscar</span><input type="search" id="cq-q" placeholder="🔎 Ej.: negra 4 · talle 6" value="${esc(cq.q)}" autocomplete="off" enterkeyhint="search"></label>
        <div id="cq-filtros"></div>
        <div id="cq-res" aria-live="polite"></div>
        <div class="cq-acc" id="cq-acc"></div>
      </div>`;
    const filas = () => {
      // Devuelve [{ m, c, talles: [{ t, n }] }] según la búsqueda o los botones
      const out = [];
      if (cq.q.trim()) {
        const toks = sinTilde(cq.q).split(/\s+/).filter((x) => x && x !== 'talle' && x !== 'remera' && x !== 'remeras');
        modelos.forEach((m) => {
          const tallesM = m.talles.map((t) => sinTilde(t));
          const tTal = toks.filter((k) => tallesM.includes(k.replace(/^t(?=\d)/, '')));
          const resto = toks.filter((k) => !tTal.includes(k));
          m.colores.forEach((c) => {
            const texto = sinTilde(`${m.nombre} ${m.sigla || ''} ${c.nombre} ${c.sigla || ''}`);
            if (!resto.every((k) => texto.includes(k))) return;
            const talles = m.talles.filter((t) => !tTal.length || tTal.map((k) => k.replace(/^t(?=\d)/, '')).includes(sinTilde(t)))
              .map((t) => { const v = Store.data.variantes.find((x) => x.modelo_id === m.id && x.color === c.nombre && String(x.talle) === String(t)); return { t, n: v ? Math.max(0, v.stock) : 0 }; });
            out.push({ m, c, talles });
          });
        });
      } else {
        const m = modeloDe(cq.modelo);
        m.colores.filter((c) => !cq.color || c.nombre === cq.color).forEach((c) => {
          out.push({ m, c, talles: m.talles.map((t) => { const v = Store.data.variantes.find((x) => x.modelo_id === m.id && x.color === c.nombre && String(x.talle) === String(t)); return { t, n: v ? Math.max(0, v.stock) : 0 }; }) });
        });
      }
      return out;
    };
    const pintar = () => {
      const buscando = !!cq.q.trim();
      const m = modeloDe(cq.modelo);
      $('#cq-filtros', el).innerHTML = buscando ? '' : `
        <div class="cq-chips" role="group" aria-label="Modelo">${modelos.map((x) => `<button type="button" class="cq-chip" data-m="${x.id}" aria-pressed="${x.id === m.id}">${esc(x.nombre)}</button>`).join('')}</div>
        <div class="cq-chips" role="group" aria-label="Color"><button type="button" class="cq-chip" data-c="" aria-pressed="${!cq.color}">Todos los colores</button>${m.colores.map((c) => {
          const tot = Store.data.variantes.filter((v) => v.modelo_id === m.id && v.color === c.nombre).reduce((a, v) => a + Math.max(0, v.stock), 0);
          return `<button type="button" class="cq-chip" data-c="${esc(c.nombre)}" aria-pressed="${cq.color === c.nombre}"><i style="background:${c.hex}"></i>${esc(c.nombre)} <small>${tot}</small></button>`;
        }).join('')}</div>`;
      const fs = filas();
      $('#cq-res', el).innerHTML = fs.length ? fs.map((f) => `
        <div class="cq-fila">
          <div class="cq-nom"><i style="background:${f.c.hex}"></i><b>${esc(f.c.nombre)}</b>${buscando || modelos.length > 1 ? ` <span>· ${esc(f.m.nombre)}</span>` : ''}</div>
          <div class="cq-talles">${f.talles.map((x) => `<span class="cq-t ${x.n ? 'si' : 'no'}" title="${x.n ? `${x.n} en stock` : 'No hay'}"><b>T${esc(x.t)}</b><small>${x.n ? x.n : 'no hay'}</small></span>`).join('')}</div>
        </div>`).join('') : '<p class="empty">No encontré nada con esa búsqueda. Probá con el color o el talle solo.</p>';
      // Mensaje para el cliente: solo talles disponibles, sin cantidades
      const lineas = fs.map((f) => { const hay = f.talles.filter((x) => x.n > 0).map((x) => x.t); return hay.length ? `• ${f.m.nombre} ${f.c.nombre}: talle${hay.length > 1 ? 's' : ''} ${listaY(hay)}` : null; }).filter(Boolean);
      const msg = lineas.length ? `¡Hola! Esto es lo que tengo disponible:\n${lineas.join('\n')}\n\n¿Cuál te gusta? 👕` : '';
      $('#cq-acc', el).innerHTML = lineas.length ? `<p class="field-help">Para mandarle al cliente (sin cantidades):</p><pre class="cq-msg">${esc(msg)}</pre>
        <div class="row-actions" style="justify-content:flex-start"><a class="download" id="cq-wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">📲 Mandar por WhatsApp</a><button type="button" class="panel-btn" id="cq-copy">Copiar</button></div>` : '';
      $$('[data-m]', el).forEach((b) => b.addEventListener('click', () => { cq.modelo = b.dataset.m; cq.color = null; pintar(); }));
      $$('[data-c]', el).forEach((b) => b.addEventListener('click', () => { cq.color = b.dataset.c || null; pintar(); }));
      const cp = $('#cq-copy', el);
      if (cp) cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(msg); toast('Copiado: pegalo en el chat del cliente.'); } catch (e) { toast('No se pudo copiar.', true); } });
    };
    $('#cq-q', el).addEventListener('input', (e) => { cq.q = e.target.value; pintar(); });
    $$('[data-cqt]', el).forEach((b) => b.addEventListener('click', () => { cq.tab = b.dataset.cqt; renderConsulta(el); }));
    pintar();
    if (cq.tab === 'precio') pintarPrecio($('#cq-precio', el));
  }

  function renderInicio(el) {
    const vars = Store.data.variantes;
    const unidades = vars.reduce((a, v) => a + Math.max(0, v.stock), 0);
    const valor = vars.reduce((a, v) => a + Math.max(0, v.stock) * costoTalle(modeloDe(v.modelo_id), v.talle), 0);
    const bajos = bajoMinimo().sort((a, b) => a.stock - b.stock);
    const faltan = faltantes().reduce((a, r) => a + r.faltan, 0);
    const activos = pedidosActivos();
    const recientes = Store.data.pedidos.slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).slice(0, 6);
    const mes = new Date().getMonth();
    const ventasMes = Store.data.pedidos.filter((p) => p.estado === 'entregado' && fechaCierre(p).getMonth() === mes && fechaCierre(p).getFullYear() === new Date().getFullYear()).reduce((a, p) => a + Number(p.total || 0), 0);
    el.innerHTML = head('Hola 👋', 'Así está Tu Estampa SF hoy.', `
        <button type="button" class="panel-btn" data-act="scan">▦ Escanear</button>
        <a class="panel-btn" href="#consulta">🔎 Consulta rápida</a>
        <button type="button" class="panel-btn" data-act="precio">＄ Precio rápido</button>
        <button type="button" class="panel-btn" data-act="quote">＄ Cotizar</button>
        <button type="button" class="panel-btn primary" data-act="new">＋ Nuevo pedido</button>`) + `
      ${(() => { const d = diasSinRespaldo(); return d === null || d >= 7 ? `<div class="aviso-local aviso-respaldo" role="status"><span>💾 ${d === null ? 'Todavía no descargaste un <b>respaldo</b> de tus datos.' : `Hace <b>${d} días</b> que no descargás un respaldo.`} Hacelo una vez por semana y guardalo en Drive o en un pendrive.</span><button type="button" class="download" id="in-resp">💾 Descargar respaldo</button></div>` : ''; })()}
      <div class="stats">
        <div class="stat"><small>Pedidos activos</small><strong>${activos.length}</strong><span>${activos.filter((p) => p.estado === 'nuevo').length} nuevos · ${esperandoSena().length} esperando seña</span></div>
        <div class="stat"><small>Remeras en stock</small><strong>${unidades}</strong><span>${vars.length} combinaciones</span></div>
        <div class="stat"><small>Valor del stock</small><strong>${money(valor)}</strong><span>a precio de costo</span></div>
        <a class="stat ${faltan || bajos.length ? 'is-alert' : ''}" href="#reponer" style="color:inherit;text-decoration:none"><small>Para reponer</small><strong>${faltan}</strong><span>${faltan ? `faltan para pedidos · ` : ''}${bajos.length} en el mínimo o debajo · ver lista</span></a>
      </div>
      <div class="grid-2">
        <section class="box">${faltan ? `<h2>🛒 Faltan para pedidos</h2>
          <div class="table-wrap"><table class="tbl"><thead><tr><th>Remera</th><th class="num">Stock</th><th class="num">Faltan</th></tr></thead><tbody>
          ${faltantes().filter((r) => r.faltan > 0).sort(ordenVar).slice(0, 8).map((r) => `<tr><td><span class="color-name"><i style="background:${colorDe(modeloDe(r.modelo_id), r.color).hex}"></i>${esc(r.color)} · T${esc(r.talle)}</span></td><td class="num">${r.stock}</td><td class="num"><b>${r.faltan}</b></td></tr>`).join('')}
          </tbody></table></div><p><a href="#reponer">Ver la lista para el proveedor</a></p><h2 style="margin-top:14px">Debajo del mínimo</h2>` : '<h2>Para reponer</h2>'}${bajos.length ? `
          <div class="table-wrap"><table class="tbl"><thead><tr><th>Remera</th><th class="num">Stock</th><th class="num">Mín.</th></tr></thead><tbody>
          ${bajos.slice(0, faltan ? 5 : 12).map((v) => `<tr><td><span class="color-name"><i style="background:${colorDe(modeloDe(v.modelo_id), v.color).hex}"></i>${esc(v.color)} · T${esc(v.talle)}</span></td><td class="num">${v.stock}</td><td class="num">${v.minimo}</td></tr>`).join('')}
          </tbody></table></div>${bajos.length > (faltan ? 5 : 12) ? `<p>Y ${bajos.length - (faltan ? 5 : 12)} más. <a href="#stock">Ver stock</a></p>` : ''}` : '<p class="empty">Todo el stock está por encima del mínimo. ✓</p>'}

        </section>
        <section class="box"><h2>Últimos pedidos</h2>${recientes.length ? `
          <div class="table-wrap"><table class="tbl"><thead><tr><th>N°</th><th>Cliente</th><th>Estado</th><th class="num">Total</th></tr></thead><tbody>
          ${recientes.map((p) => `<tr data-id="${p.id}" style="cursor:pointer"><td>#${p.numero || '–'}</td><td>${esc(p.cliente)}</td><td><span class="badge st-${p.estado}">${estadoLabel(p.estado)}</span></td><td class="num">${money(p.total)}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="empty">Todavía no hay pedidos.</p>'}
          <p>Ventas entregadas este mes: <b>${money(ventasMes)}</b> · <a href="#resultados">Ver resultados</a></p>
        </section>
      </div>`;
    const ir = el.querySelector('#in-resp');
    if (ir) ir.addEventListener('click', (e) => respaldoCompleto(e.currentTarget));
    el.querySelector('[data-act="precio"]').addEventListener('click', () => { cq.tab = 'precio'; if (location.hash === '#consulta') refresh(); else location.hash = '#consulta'; });
    el.querySelector('[data-act="scan"]').addEventListener('click', openScanner);
    el.querySelector('[data-act="quote"]').addEventListener('click', () => { location.hash = 'cotizador'; });
    el.querySelector('[data-act="new"]').addEventListener('click', () => pedidoForm());
    $$('tr[data-id]', el).forEach((tr) => tr.addEventListener('click', () => pedidoDetalle(tr.dataset.id)));
  }

  /* =========================================================
     6. PEDIDOS
     ========================================================= */
  let pedidoFiltro = 'activos';

  /* Talle con su letra: «3 (L)» */
  const talleTxt = (t) => (window.TENeg ? TENeg.talle(t) : String(t));
  function itemsResumen(p) {
    return (p.items || []).map((it) => {
      if (it.tipo === 'libre') return `${it.cantidad}× ${textoLibre(it)}`;
      if (it.tipo === 'dtf') {
        const copias = (it.layout || []).length;
        const uv = it.material === 'uv';
        const desc = (it.piezas || []).filter((pz) => pz.detalle).map((pz) => pz.detalle);
        if (desc.length) return `${uv ? 'Stickers UV' : 'DTF'}: ${(it.piezas || []).map((pz) => `${pz.cantidad || 1}× ${pz.detalle || 'diseño'} (${num(pz.ancho, 1)}×${num(pz.alto, 1)} cm)`).join(', ')}`;
        return it.modo === 'sueltas'
          ? `${uv ? 'Stickers UV' : 'DTF'}: ${copias} ${uv ? (copias === 1 ? 'sticker' : 'stickers') : (copias === 1 ? 'estampa suelta' : 'estampas sueltas')} (${(it.piezas || []).length} ${(it.piezas || []).length === 1 ? 'diseño' : 'diseños'})`
          : `${uv ? 'Stickers UV' : 'DTF'}: lienzo ${num(it.ancho, 1)} × ${num(it.largo, 1)} cm — ${(it.piezas || []).length} ${(it.piezas || []).length === 1 ? 'diseño' : 'diseños'}, ${copias} ${copias === 1 ? 'copia' : 'copias'}`;
      }
      const m = modeloDe(it.modelo_id);
      const est = (it.estampas || []).map((e) => `${e.zona} ${num(e.ancho, 1)}×${num(e.alto, 1)} cm`).join(', ');
      return `${it.cantidad}× ${m ? m.nombre : 'Remera'} ${it.color} T${talleTxt(it.talle)}${est ? ` — ${est}` : ''}`;
    });
  }

  function renderPedidos(el) {
    const filtros = [['activos', 'Activos'], ['sena', `Esperando seña${esperandoSena().length ? ` (${esperandoSena().length})` : ''}`], ['nuevo', 'Nuevos'], ['produccion', 'En producción'], ['listo', 'Listos'], ['entregado', 'Entregados'], ['todos', 'Todos']];
    let list = Store.data.pedidos.slice().sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    if (pedidoFiltro === 'activos') list = list.filter((p) => !['entregado', 'cancelado', 'sena'].includes(p.estado));
    else if (pedidoFiltro !== 'todos') list = list.filter((p) => p.estado === pedidoFiltro);
    const ayuda = pedidoFiltro === 'sena'
      ? `Pedidos de la tienda que todavía no pagaron la seña. No descuentan stock y se borran solos a los ${VENCE_DIAS} días. Cuando llegue el comprobante, abrí el pedido y tocá «Seña recibida».`
      : 'Los pedidos de la tienda llegan acá cuando pagan la seña, con la imagen lista. También podés cargarlos a mano.';
    el.innerHTML = head('Pedidos', ayuda,
      '<button type="button" class="panel-btn" data-act="presupuestos">📄 Presupuestos</button><button type="button" class="panel-btn" data-act="recibos">🧾 Recibos</button><button type="button" class="panel-btn primary" data-act="new">＋ Nuevo pedido</button>') + `
      <div class="tabs" role="group" aria-label="Filtrar pedidos">${filtros.map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${pedidoFiltro === k}">${l}</button>`).join('')}</div>
      ${list.length ? `<div class="table-wrap"><table class="tbl tbl-pedidos"><thead><tr><th>N°</th><th>Fecha</th><th>Cliente</th><th>Detalle</th><th>Estado</th><th class="num">Total</th></tr></thead><tbody>
        ${list.map((p) => `<tr data-id="${p.id}" style="cursor:pointer" tabindex="0">
          <td class="tp-num">#${p.numero || '–'}${p.origen === 'tienda' ? ' <span class="badge st-nuevo">Tienda</span>' : ''}${vendDe(p) ? ` <span class="badge vend-badge">👤 ${esc(vendDe(p).nombre)}</span>` : ''}${p.estado === 'sena' && p.sena_pagada ? ' <span class="badge st-listo">Pagado</span>' : ''}${sinSena(p) && !['entregado', 'cancelado'].includes(p.estado) ? ' <span class="badge st-sena">Sin seña</span>' : ''}</td><td class="tp-fecha">${fmtDate(p.fecha)}</td>
          <td class="tp-cli">${esc(p.cliente)}</td><td class="tp-det" style="white-space:normal;max-width:320px">${esc(itemsResumen(p).join(' · '))}</td>
          <td class="tp-est"><span class="badge st-${p.estado}">${estadoLabel(p.estado)}</span></td><td class="num tp-tot">${money(p.total)}${(() => { const c = cuentaPedido(p); return c.cobrado > 0 && c.saldo > 0 ? `<small class="tp-saldo">falta ${money(c.saldo)}</small>` : (c.cobrado > 0 && !c.saldo ? '<small class="tp-saldo is-ok">pagado</small>' : ''); })()}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="box"><p class="empty">No hay pedidos en esta lista.</p></div>'}`;
    el.querySelector('[data-act="new"]').addEventListener('click', () => pedidoForm());
    $$('.tabs button', el).forEach((b) => b.addEventListener('click', () => { pedidoFiltro = b.dataset.f; refresh(); }));
    el.querySelector('[data-act="recibos"]').addEventListener('click', listaRecibos);
    el.querySelector('[data-act="presupuestos"]').addEventListener('click', listaPresupuestos);
    $$('tr[data-id]', el).forEach((tr) => {
      tr.addEventListener('click', () => pedidoDetalle(tr.dataset.id));
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') pedidoDetalle(tr.dataset.id); });
    });
  }

  /* Formulario de pedido (nuevo o desde el cotizador) */
  /* =========================================================
     PEDIDO DE DTF SOLO (cargado a mano): diseños con su medida y
     cantidad; se acomodan en el lienzo y se calcula el precio igual
     que en la página de DTF de la tienda (por metro o sueltas).
     ========================================================= */
  /* =========================================================
     OTROS TRABAJOS: renglones libres de un pedido, para combinar
     en el mismo pedido estampado sobre prendas del cliente,
     stickers UV, estampas DTF sueltas u otra cosa.
     item: { tipo: 'libre', categoria, cantidad, detalle, ancho, alto, precio }
     ========================================================= */
  const CATEGORIAS = { servicio: 'Estampado en prenda del cliente', uv: 'Stickers UV', dtf: 'Estampas DTF', otro: 'Otro' };
  /* Precio sugerido por unidad: stickers y DTF según su tamaño, el estampado según el cotizador */
  function precioLibre(cat, w, h) {
    const c = cotizador();
    if (cat === 'servicio') return Number(c.servicio) || 0;
    if (!(w > 0 && h > 0) || (cat !== 'uv' && cat !== 'dtf')) return 0;
    const uv = cat === 'uv';
    const costoCm2 = (uv ? Number(c.uvCosto) || 12000 : c.metro) / ((uv ? Number(c.uvRollo) || 27 : c.ancho) * 100) * (1 + c.merma / 100);
    return roundUp(w * h * costoCm2 * (1 + c.ganancia / 100) + (Number(uv ? c.uvFijo : c.dtfFijo) || 0), c.redondeo);
  }
  const textoLibre = (it) => `${CATEGORIAS[it.categoria] || 'Otro'}${it.detalle ? `: ${it.detalle}` : ''}${it.ancho > 0 && it.alto > 0 ? ` (${num(it.ancho, 1)} × ${num(it.alto, 1)} cm)` : ''}`;
  /* Dibuja la lista editable de renglones libres en "box" y avisa los cambios */
  function editorLibres(box, libres, alCambiar) {
    const draw = () => {
      box.innerHTML = libres.map((l, i) => `<div class="libre-row" data-i="${i}">
        <label>Qué<select data-k="categoria">${Object.entries(CATEGORIAS).map(([k, t]) => `<option value="${k}" ${l.categoria === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Cant.<input type="number" data-k="cantidad" min="1" value="${l.cantidad}"></label>
        <label class="libre-det">Detalle<input type="text" data-k="detalle" maxlength="80" value="${esc(l.detalle || '')}" placeholder="${l.categoria === 'servicio' ? 'Ej.: buzos del cliente, logo en pecho' : 'Ej.: logo de la empresa'}"></label>
        ${l.categoria === 'uv' || l.categoria === 'dtf' ? `<label>Ancho<input type="number" data-k="ancho" min="0" step="0.5" value="${l.ancho || ''}" placeholder="cm"></label><label>Alto<input type="number" data-k="alto" min="0" step="0.5" value="${l.alto || ''}" placeholder="cm"></label>` : ''}
        <label>$ c/u<input type="number" data-k="precio" min="0" step="50" value="${l.precio || ''}"></label>
        <b class="libre-sub">${money((Number(l.precio) || 0) * (Number(l.cantidad) || 0))}${Number(l.lista) > Number(l.precio) ? `<small>valor real ${money(l.lista)} c/u</small>` : ''}</b>
        <button type="button" class="icon-btn danger" aria-label="Quitar renglón">✕</button></div>`).join('');
      $$('.libre-row', box).forEach((r) => {
        const i = Number(r.dataset.i), l = libres[i];
        $$('[data-k]', r).forEach((inp) => inp.addEventListener('change', () => {
          const k = inp.dataset.k;
          l[k] = ['categoria', 'detalle'].includes(k) ? inp.value : Math.max(0, Number(inp.value) || 0);
          if (k === 'cantidad') l.cantidad = Math.max(1, Math.round(l.cantidad));
          // Al cambiar qué es o su medida, se sugiere el precio (si no lo escribiste a mano)
          if (['categoria', 'ancho', 'alto'].includes(k)) {
            // El valor real (de lista) siempre sigue al cotizador; el precio acordado solo si no lo escribiste
            const sug = precioLibre(l.categoria, l.ancho, l.alto);
            l.lista = sug || (l.categoria === 'otro' ? 0 : l.lista);
            if (!l.precioManual) l.precio = sug || l.precio;
          }
          if (k === 'precio') l.precioManual = true;
          draw(); alCambiar();
        }));
        r.querySelector('button').addEventListener('click', () => { libres.splice(i, 1); draw(); alCambiar(); });
      });
    };
    draw();
    return draw;
  }
  const sumaLibres = (libres) => libres.reduce((a, l) => a + (Number(l.precio) || 0) * (Number(l.cantidad) || 0), 0);
  const limpiarLibres = (libres) => libres.filter((l) => l.cantidad > 0 && (l.detalle || l.precio || l.categoria !== 'otro')).map((l) => ({
    tipo: 'libre', categoria: l.categoria, cantidad: Math.max(1, Math.round(Number(l.cantidad) || 1)), detalle: String(l.detalle || '').trim(),
    ancho: Number(l.ancho) || 0, alto: Number(l.alto) || 0, precio: Math.round(Number(l.precio) || 0),
    lista: Math.round(Math.max(Number(l.lista) || 0, Number(l.precio) || 0)),
  }));
  // Valor real (de lista) de un renglón libre por unidad: lo guardado, o lo que diría hoy el cotizador
  const listaLibre = (l) => Math.max(Number(l.lista) || precioLibre(l.categoria, l.ancho, l.alto) || 0, Number(l.precio) || 0);
  const sumaListaLibres = (libres) => libres.reduce((a, l) => a + listaLibre(l) * (Number(l.cantidad) || 0), 0);
  /* Descuento para mostrar al cliente: valor real vs. lo acordado, con un porcentaje redondo */
  // Valor real de una lista de renglones: si alguno no tiene valor, no se puede calcular (0)
  const realDe = (rs) => (rs.length && rs.every((l) => Number(l.lista) > 0 || Number(l.imp) > 0) ? rs.reduce((a, l) => a + (Number(l.lista) || Number(l.imp) || 0), 0) : 0);
  function descuentoDe(real, total) {
    const d = Math.round(real - total);
    if (!(real > 0) || d <= 0) return null;
    const pct = d / real * 100;
    const redondo = pct < 10 ? Math.max(1, Math.round(pct)) : Math.round(pct / 5) * 5 || 5;
    return { monto: d, pct: redondo };
  }

  /* material: 'dtf' (estampas para planchar) o 'uv' (stickers DTF UV) */
  // Ancho del lienzo según el Cotizador de hoy, y si un pedido quedó con otro ancho
  const anchoLienzo = (it) => { const c = cotizador(); return it.material === 'uv' ? Number(c.uvAncho) || 26 : Number(c.dtfAncho) || 59; };
  const lienzosDesfasados = (p) => (p.items || []).some((it) => it.tipo === 'dtf' && Number(it.ancho) !== anchoLienzo(it));
  /* Vuelve a acomodar un lienzo ya guardado (p. ej. si cambió la cantidad de un diseño) */
  function reacomodarLienzo(it) {
    const cfg = cotizador(), UV = it.material === 'uv', GAP = 0.5, ANCHO = Number(it.ancho) || (UV ? 26 : 59);
    const kk = (n) => cfg[(UV ? 'uv' : 'dtf') + n];
    const MIN = Number(kk('Min')) || (UV ? 50 : 100), PASO = Number(kk('Paso')) || (UV ? 25 : 50);
    const acomodar = (girar) => {
      const U = ANCHO - GAP * 2, uds = [];
      (it.piezas || []).forEach((p, f) => {
        const w0 = Number(p.ancho) || 1, h0 = Number(p.alto) || 1;
        let rot = 0;
        if (w0 > U && h0 <= U) rot = 90; else if (girar && h0 > w0 && h0 <= U) rot = 90;
        for (let i = 0; i < (Number(p.cantidad) || 1); i++) uds.push({ f, rot, w: rot ? h0 : w0, h: rot ? w0 : h0, w0 });
      });
      uds.sort((a, b) => b.h - a.h);
      const est = [];
      let y = GAP;
      uds.forEach((u) => {
        let sh = est.find((x) => x.x + u.w <= ANCHO - GAP + 0.001 && u.h <= x.h + 0.001);
        if (!sh) { sh = { y, x: GAP, h: u.h }; est.push(sh); y += u.h + GAP; }
        u.x = sh.x; u.y = sh.y; sh.x += u.w + GAP;
      });
      return { uds, usado: uds.length ? y : 0 };
    };
    const a = acomodar(false), b = acomodar(true);
    const best = b.usado < a.usado - 0.01 ? b : a;
    it.usado = Math.round(best.usado * 10) / 10;
    it.largo = it.modo === 'sueltas' ? Math.max(10, Math.ceil(best.usado)) : Math.max(MIN, Math.ceil((best.usado - 0.001) / PASO) * PASO);
    it.layout = best.uds.map((u) => ({ f: u.f, x: Math.round(u.x * 10) / 10, y: Math.round(u.y * 10) / 10, w: u.w0, rot: u.rot }));
    return it;
  }

  function pedidoDtfForm(material = 'dtf') {
    const cfg = cotizador();
    const UV = material === 'uv';
    const kk = (n) => cfg[(UV ? 'uv' : 'dtf') + n];
    const COSTO_METRO = UV ? Number(cfg.uvCosto) || 12000 : cfg.metro, ROLLO = UV ? Number(cfg.uvRollo) || 27 : cfg.ancho;
    const ANCHO = Number(kk('Ancho')) || (UV ? 26 : 59), MIN = Number(kk('Min')) || (UV ? 50 : 100), PASO = Number(kk('Paso')) || (UV ? 25 : 50);
    const PRECIO_METRO = Number(kk('Metro')) || Math.ceil(COSTO_METRO * (1 + cfg.ganancia / 100) / 500) * 500;
    const GAP = 0.5;
    const precioSuelta = (w, h) => {
      const costoCm2 = COSTO_METRO / (ROLLO * 100) * (1 + cfg.merma / 100);
      const r = Number(cfg.redondeo) || 1;
      return Math.ceil((w * h * costoCm2 * (1 + cfg.ganancia / 100) + (Number(kk('Fijo')) || 0)) / r) * r;
    };
    let modo = kk('Modo') === 'sueltas' ? 'sueltas' : 'metro';
    const piezas = [];   // { file, url, ratio, w, cant } · sin diseño: { sim: true, ratio, w, cant }
    const altoDe = (p) => Math.round(p.w * p.ratio * 10) / 10;
    /* Acomoda los diseños en estantes (igual que la tienda), probando girarlos */
    function acomodar(girar) {
      const U = ANCHO - GAP * 2;
      const uds = [];
      piezas.forEach((p, f) => {
        const w0 = p.w, h0 = altoDe(p);
        let rot = 0;
        if (w0 > U && h0 <= U) rot = 90; else if (girar && h0 > w0 && h0 <= U) rot = 90;
        for (let i = 0; i < p.cant; i++) uds.push({ f, rot, w: rot ? h0 : w0, h: rot ? w0 : h0, w0 });
      });
      uds.sort((a, b) => b.h - a.h);
      const est = [];
      let y = GAP;
      uds.forEach((u) => {
        let sh = est.find((s) => s.x + u.w <= ANCHO - GAP + 0.001 && u.h <= s.h + 0.001);
        if (!sh) { sh = { y, x: GAP, h: u.h }; est.push(sh); y += u.h + GAP; }
        u.x = sh.x; u.y = sh.y; sh.x += u.w + GAP;
      });
      return { uds, usado: uds.length ? y : 0 };
    }
    function plan() {
      const a = acomodar(false), b = acomodar(true);
      const best = b.usado < a.usado - 0.01 ? b : a;
      let largo, total;
      if (modo === 'sueltas') {
        largo = Math.max(10, Math.ceil(best.usado));
        total = piezas.reduce((s, p) => s + precioSuelta(p.w, altoDe(p)) * p.cant, 0);
        total = Math.max(total, piezas.length ? Number(kk('Minimo')) || 0 : 0);
      } else {
        largo = Math.max(MIN, Math.ceil((best.usado - 0.001) / PASO) * PASO);
        total = Math.round(largo / 100 * PRECIO_METRO);
      }
      return { ...best, largo, total: Math.round(total) };
    }

    openModal('Nuevo pedido', `
      <div class="seg" style="margin-bottom:12px"><button type="button" data-tipo="remeras">Remeras y trabajos</button><button type="button" ${UV ? 'data-tipo="dtf"' : 'class="on"'}>DTF con diseños</button><button type="button" ${UV ? 'class="on"' : 'data-tipo="uv"'}>Stickers UV con diseños</button></div>
      <form id="pdf-f" class="form-grid">
        <label class="field"><span class="field-label">Cliente</span><input type="text" id="pdf-cli" required maxlength="80"></label>
        <label class="field"><span class="field-label">WhatsApp</span><input type="tel" id="pdf-tel" maxlength="30"></label>
        <label class="field"><span class="field-label">Cómo se cobra</span><select id="pdf-modo">
          <option value="metro" ${modo === 'metro' ? 'selected' : ''}>Por metro (${ANCHO} cm de ancho, ${money(PRECIO_METRO)} el metro)</option>
          <option value="sueltas" ${modo === 'sueltas' ? 'selected' : ''}>${UV ? 'Por sticker (por tamaño)' : 'Estampas sueltas (por tamaño)'}</option></select></label>
        <label class="field"><span class="field-label">Estado</span><select id="pdf-est">${ESTADOS.filter(([k]) => k !== 'cancelado').map(([k, l]) => `<option value="${k}" ${k === 'nuevo' ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <div class="field full"><span class="field-label">Diseños (PNG con fondo transparente)</span>
          <input type="file" id="pdf-files" accept="image/png,image/jpeg,image/webp" multiple>
          <ul class="dtfm-list" id="pdf-list"></ul>
          <button type="button" class="panel-btn" id="pdf-sim">＋ ${UV ? 'Sticker' : 'Estampa'} sin diseño (solo la medida)</button>
          <small class="field-help">Para cotizar o cargar el pedido antes de tener la imagen. Cada renglón es una medida: si el mismo diseño va en dos tamaños, tocá «⧉ Otra medida».</small></div>
        <div class="field full"><canvas id="pdf-cv" class="dtfm-cv" width="590" height="200" hidden></canvas><p class="field-help" id="pdf-calc"></p></div>
        <div class="field full"><span class="field-label">Otros trabajos en el mismo pedido (estampado en prenda del cliente, ${UV ? 'DTF' : 'stickers UV'}, otro…)</span><div id="pdf-libres"></div><button type="button" class="panel-btn" id="pdf-libre-add">＋ Agregar trabajo</button></div>
        <label class="field"><span class="field-label">Total ($) · se calcula solo, podés cambiarlo</span><input type="number" id="pdf-total" min="0" step="1" value="0"></label>
        <label class="field"><span class="field-label">Notas</span><input type="text" id="pdf-notas" maxlength="300"></label>
        <div class="field-help full"><button type="button" class="panel-btn" id="pdf-recalc" hidden>↺ Usar el precio calculado</button></div>
      </form>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cancelar</button><button type="button" class="download" id="pdf-ok">Guardar pedido</button></div>`, (body) => {
      $('.seg [data-tipo="remeras"]', body).addEventListener('click', () => { closeModal(); pedidoForm(); });
      const otro = $('.seg [data-tipo="dtf"], .seg [data-tipo="uv"]', body);
      if (otro) otro.addEventListener('click', () => { closeModal(); pedidoDtfForm(otro.dataset.tipo); });
      const totalInp = $('#pdf-total', body);
      let manual = false, calc = { total: 0, uds: [], largo: 0, usado: 0 };
      const libres = [];
      const drawLibres = editorLibres($('#pdf-libres', body), libres, () => recalc());
      $('#pdf-libre-add', body).addEventListener('click', () => { const cat = 'servicio'; libres.push({ categoria: cat, cantidad: 1, detalle: '', ancho: 0, alto: 0, precio: precioLibre(cat), lista: precioLibre(cat) }); drawLibres(); recalc(); });
      const dibujar = () => {
        const cv = $('#pdf-cv', body);
        cv.hidden = !piezas.length;
        if (!piezas.length) return;
        const s = cv.width / ANCHO;
        cv.height = Math.round(calc.largo * s);
        const c = cv.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
        if (modo === 'metro') { c.strokeStyle = '#e0484833'; for (let y = 50; y < calc.largo; y += 50) { c.beginPath(); c.moveTo(0, y * s); c.lineTo(cv.width, y * s); c.stroke(); } }
        calc.uds.forEach((u) => {
          const p = piezas[u.f];
          c.save(); c.translate((u.x + u.w / 2) * s, (u.y + u.h / 2) * s);
          if (u.rot) c.rotate(Math.PI / 2);
          const w = p.w * s, h = altoDe(p) * s;
          if (p.img) c.drawImage(p.img, -w / 2, -h / 2, w, h); else { c.fillStyle = '#c9d3ea'; c.fillRect(-w / 2, -h / 2, w, h); }
          c.restore();
        });
      };
      const recalc = () => {
        calc = plan();
        $('#pdf-calc', body).innerHTML = piezas.length
          ? (modo === 'metro'
            ? `Lienzo de <b>${ANCHO} × ${num(calc.largo, 0)} cm</b> (ocupan ${num(calc.usado, 1)} cm) · ${calc.uds.length} copias → <b>${money(calc.total)}</b>`
            : `${calc.uds.length} ${UV ? 'stickers' : 'estampas sueltas'} → <b>${money(calc.total)}</b>${Number(kk('Minimo')) && calc.total === Number(kk('Minimo')) ? ' (pedido mínimo)' : ''}`)
          : (libres.length ? '' : 'Subí los diseños, agregá uno sin diseño con su medida, o sumá otros trabajos.');
        // Total = diseños + otros trabajos
        const otros = sumaLibres(libres);
        calc.total = Math.round((piezas.length ? calc.total : 0) + otros);
        if (otros) $('#pdf-calc', body).innerHTML += `${piezas.length ? ' + ' : ''}otros trabajos ${money(otros)} = <b>${money(calc.total)}</b>`;
        if (!manual) totalInp.value = calc.total;
        $('#pdf-recalc', body).hidden = !manual || Number(totalInp.value) === calc.total;
        dibujar();
      };
      const lista = () => {
        $('#pdf-list', body).innerHTML = piezas.map((p, i) => `<li data-i="${i}">${p.sim ? '<span class="dtfm-sim" aria-hidden="true">?</span>' : `<img src="${p.url}" alt="">`}
          ${p.sim ? `<input type="text" class="dtfm-name" data-k="nombre" maxlength="60" value="${esc(p.nombre || '')}" placeholder="Sin diseño · ej.: logo club">` : `<span class="dtfm-name">${esc(p.file.name)}</span>`}
          <label>Ancho <input type="number" data-k="w" min="1" max="${ANCHO}" step="0.5" value="${p.w}"> cm</label>
          <label>Alto <input type="number" data-k="h" min="0.5" max="500" step="0.5" value="${num(altoDe(p), 1).replace(',', '.')}"> cm</label>
          <label>× <input type="number" data-k="cant" min="1" max="500" value="${p.cant}"></label>
          ${modo === 'sueltas' ? `<b>${money(precioSuelta(p.w, altoDe(p)))} c/u</b>` : ''}
          ${p.sim ? '' : '<button type="button" class="panel-btn" data-fondo>✨ Quitar fondo</button>'}
          <button type="button" class="panel-btn" data-dup title="El mismo diseño en otra medida">⧉ Otra medida</button>
          <button type="button" class="icon-btn danger" data-quitar aria-label="Quitar diseño">✕</button></li>`).join('');
        $$('#pdf-list li', body).forEach((li) => {
          const p = piezas[Number(li.dataset.i)];
          $$('input', li).forEach((inp) => inp.addEventListener('change', () => {
            // Ancho o alto: el otro se calcula solo para no deformar el diseño
            if (inp.dataset.k === 'nombre') { p.nombre = inp.value.trim(); return; }
            // Sin diseño: ancho y alto libres (cambia la forma); con diseño: se mantiene la proporción
            if (p.sim && inp.dataset.k === 'w') { const h = altoDe(p); p.w = clamp(Math.round((Number(inp.value) || 1) * 10) / 10, 0.5, ANCHO); p.ratio = h / p.w; }
            else if (p.sim && inp.dataset.k === 'h') p.ratio = clamp(Math.round((Number(inp.value) || 1) * 10) / 10, 0.5, 500) / p.w;
            else if (inp.dataset.k === 'w') p.w = clamp(Math.round((Number(inp.value) || 1) * 10) / 10, 0.5, ANCHO);
            else if (inp.dataset.k === 'h') p.w = clamp(Math.round((Number(inp.value) || 1) / p.ratio * 10) / 10, 0.5, ANCHO);
            else p.cant = clamp(Math.round(Number(inp.value) || 1), 1, 500);
            lista(); recalc();
          }));
          li.querySelector('[data-quitar]').addEventListener('click', () => { if (p.url && !piezas.some((x) => x !== p && x.url === p.url)) URL.revokeObjectURL(p.url); piezas.splice(Number(li.dataset.i), 1); lista(); recalc(); });
          // El mismo diseño en otra medida: un renglón nuevo con la misma imagen
          li.querySelector('[data-dup]').addEventListener('click', () => { piezas.splice(Number(li.dataset.i) + 1, 0, { ...p, cant: 1 }); lista(); recalc(); });
          const fb = li.querySelector('[data-fondo]');
          if (fb) 
          // Quitar el fondo del diseño (misma herramienta que la página de DTF)
fb.addEventListener('click', async () => {
            try { await loadScript('../tienda/quitar-fondo.js'); } catch (e) { toast('No se pudo abrir la herramienta.', true); return; }
            // Siempre sobre la imagen original, siguiendo donde quedó la última edición
            if (!p.orig) p.orig = { img: p.img, file: p.file };
            const c = document.createElement('canvas');
            c.width = p.orig.img.naturalWidth; c.height = p.orig.img.naturalHeight;
            c.getContext('2d').drawImage(p.orig.img, 0, 0);
            const nuevo = await window.TEFondo.abrir(c, p.orig.file.name, p.estado);
            if (!nuevo) return;
            const anchoOriginal = p.w / (p.frac || 1);
            let blob, nombre;
            if (nuevo.sinCambios) { blob = p.orig.file; nombre = p.orig.file.name; }
            else {
              blob = await new Promise((res) => nuevo.toBlob(res, 'image/png'));
              nombre = p.orig.file.name.replace(/\.[a-z0-9]+$/i, '') + '-retocado.png';
            }
            URL.revokeObjectURL(p.url);
            p.file = nuevo.sinCambios ? p.orig.file : new File([blob], nombre, { type: 'image/png' });
            p.url = URL.createObjectURL(blob);
            p.img = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.src = p.url; });
            p.ratio = p.img.naturalHeight / p.img.naturalWidth;
            p.estado = nuevo.sinCambios ? null : nuevo.estado;
            p.frac = nuevo.sinCambios ? 1 : nuevo.fraccionAncho;
            p.w = Math.max(0.5, Math.round(anchoOriginal * p.frac * 10) / 10);
            lista(); recalc();
            toast(nuevo.sinCambios ? 'Volviste al diseño original.' : 'Listo: diseño retocado.');
          });
        });
      };
      $('#pdf-files', body).addEventListener('change', async (e) => {
        for (const file of e.target.files) {
          const url = URL.createObjectURL(file);
          const img = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = url; });
          if (!img) { toast(`No se pudo leer ${file.name}.`, true); continue; }
          const ratio = img.naturalHeight / img.naturalWidth;
          piezas.push({ file, url, img, ratio, w: Math.min(10, ANCHO - 1), cant: 1 });
        }
        e.target.value = '';
        lista(); recalc();
      });
      $('#pdf-sim', body).addEventListener('click', () => { piezas.push({ sim: true, nombre: '', ratio: 1, w: Math.min(UV ? 5 : 10, ANCHO - 1), cant: 10 }); lista(); recalc(); });
      $('#pdf-modo', body).addEventListener('change', (e) => { modo = e.target.value; lista(); recalc(); });
      totalInp.addEventListener('input', () => { manual = totalInp.value !== '' && Number(totalInp.value) !== calc.total; $('#pdf-recalc', body).hidden = !manual; });
      $('#pdf-recalc', body).addEventListener('click', () => { manual = false; recalc(); });
      recalc();
      $('#pdf-ok', body).addEventListener('click', async () => {
        const cliente = $('#pdf-cli', body).value.trim();
        if (!cliente) { $('#pdf-cli', body).focus(); toast('Escribí el nombre del cliente.', true); return; }
        if (!piezas.length && !limpiarLibres(libres).length) { toast('Subí un diseño, agregá uno sin diseño con su medida o sumá un trabajo.', true); return; }
        const btn = $('#pdf-ok', body);
        btn.disabled = true; btn.textContent = 'Guardando…';
        try {
          // Nombres únicos para que cada diseño se encuentre al armar el lienzo
          // (el mismo diseño en varias medidas se sube una sola vez)
          const imgs = [], subida = new Map();
          for (let i = 0; i < piezas.length; i++) {
            const f = piezas[i].file;
            if (!f) { imgs.push(null); continue; }
            if (!subida.has(f)) subida.set(f, await Store.putImage(new File([f], `${subida.size + 1}-${f.name}`, { type: f.type })));
            imgs.push(subida.get(f));
          }
          const item = {
            tipo: 'dtf', ...(UV ? { material: 'uv' } : {}), modo, ancho: ANCHO, largo: calc.largo, usado: Math.round(calc.usado * 10) / 10,
            precio_metro: modo === 'metro' ? PRECIO_METRO : null,
            piezas: piezas.map((p, i) => ({ archivo: imgs[i] ? imgs[i].name : null, nombre: p.sim ? `Sin diseño${p.nombre ? `: ${p.nombre}` : ''}` : p.file.name, ...(p.sim ? { sinDiseno: true } : {}), ancho: p.w, alto: altoDe(p), cantidad: p.cant, precio: modo === 'sueltas' ? precioSuelta(p.w, altoDe(p)) : null })),
            layout: calc.uds.map((u) => ({ f: u.f, x: Math.round(u.x * 10) / 10, y: Math.round(u.y * 10) / 10, w: u.w0, rot: u.rot })),
          };
          const numero = Store.mode === 'local' ? Store.data.pedidos.reduce((a, p) => Math.max(a, p.numero || 0), 0) + 1 : undefined;
          const p = {
            id: uid(), fecha: new Date().toISOString(), origen: 'panel', cliente, telefono: $('#pdf-tel', body).value.trim(),
            items: [...(piezas.length ? [item] : []), ...limpiarLibres(libres)], total: Number(totalInp.value) || 0, estado: $('#pdf-est', body).value,
            imagenes: [...subida.values()], notas: $('#pdf-notas', body).value.trim(), stock_descontado: false,
          };
          if (numero) p.numero = numero;
          await Store.save('pedidos', p);
          piezas.forEach((x) => x.url && URL.revokeObjectURL(x.url));
          closeModal();
          toast(UV ? 'Pedido de stickers guardado.' : 'Pedido de DTF guardado.');
          refresh();
          pedidoDetalle(p.id);
        } catch (err) {
          console.error(err);
          toast('No se pudo guardar: ' + err.message, true);
          btn.disabled = false; btn.textContent = 'Guardar pedido';
        }
      });
    });
  }

  /* Formulario de pedido: nuevo, o editar uno existente (pasando su id) */
  function pedidoForm(pref = {}, editId = null) {
    const orig = editId ? Store.data.pedidos.find((x) => x.id === editId) : null;
    const remerasOrig = orig ? (orig.items || []).filter((x) => !x.tipo) : [];
    const libresOrig = orig ? (orig.items || []).filter((x) => x.tipo === 'libre') : [];
    const lienzosOrig = orig ? (orig.items || []).filter((x) => x.tipo === 'dtf') : [];   // lienzos de DTF o stickers (se mantienen)
    // Copia editable: descripción de cada diseño y precio c/u (los diseños y la ubicación no cambian)
    const lienzosEd = lienzosOrig.map((it) => ({ ...it, piezas: (it.piezas || []).map((pz) => ({ ...pz, detalle: pz.detalle || (pz.sinDiseno && pz.nombre ? pz.nombre.replace(/^Sin diseño:?\s*/, '') : '') })) }));
    const soloDtf = !!orig && !remerasOrig.length;   // sin remeras nuestras: la sección de remeras arranca apagada
    if (orig) {
      const it0 = remerasOrig[0] || {};
      pref = { cliente: orig.cliente, telefono: orig.telefono, modelo_id: it0.modelo_id, estampas: it0.estampas, total: orig.total, notas: orig.notas };
    }
    const modelos = Store.data.modelos;   // en el panel se pueden cargar todos (los ocultos solo no se ven en la tienda)
    const m0 = modeloDe(pref.modelo_id) || modelos.find((m) => m.activo !== false) || modelos[0];
    const est = pref.estampas && pref.estampas.length ? pref.estampas : [{ zona: 'Pecho', ancho: 10, alto: 10, cantidad: 1 }];
    openModal(orig ? `Editar pedido #${orig.numero || '–'}` : 'Nuevo pedido', `
      ${orig ? '' : '<div class="seg" style="margin-bottom:12px"><button type="button" class="on">Remeras con estampa</button><button type="button" data-tipo="dtf">Solo DTF</button><button type="button" data-tipo="uv">Stickers UV</button></div>'}
      <form id="pf" class="form-grid">
        <label class="field"><span class="field-label">Cliente</span><input type="text" id="pf-cli" required maxlength="80" value="${esc(pref.cliente || '')}"></label>
        <label class="field"><span class="field-label">WhatsApp</span><input type="tel" id="pf-tel" placeholder="Ej.: 3424 123456" value="${esc(pref.telefono || '')}"></label>
        <label class="check full"><input type="checkbox" id="pf-con-rem" ${soloDtf ? '' : 'checked'}> Lleva remeras nuestras (descuentan stock)</label>
        <div id="pf-rem" style="display:${soloDtf ? 'none' : 'contents'}">
        <label class="field"><span class="field-label">Modelo</span><select id="pf-mod">${modelos.map((m) => `<option value="${m.id}" ${m === m0 ? 'selected' : ''}>${esc(m.nombre)}${m.activo === false ? ' (oculto en la tienda)' : ''}</option>`).join('')}</select></label>
        <div class="field full"><span class="field-label">Remeras (mismo diseño para todas)</span><div id="pf-lin"></div><button type="button" class="panel-btn" id="pf-lin-add">＋ Otro talle o color</button></div>
        <div class="field full"><span class="field-label">Estampas</span><div id="pf-est"></div><button type="button" class="panel-btn" id="pf-add">＋ Agregar estampa</button></div>
        </div>
        ${lienzosEd.length ? `<div class="field full"><span class="field-label">DTF o stickers del pedido · podés escribir qué es cada diseño</span>
          ${lienzosEd.map((it, a) => `<p class="field-help" style="margin:6px 0 2px">${esc(itemsResumen({ items: [lienzosOrig[a]] })[0])}</p>
          ${(it.piezas || []).map((pz, b) => `<div class="stamp-row lz-row">
            <span class="lz-med">${num(pz.ancho, 1)} × ${num(pz.alto, 1)} cm</span>
            <label>Cantidad<input type="number" data-lz="${a}.${b}" data-k="cantidad" min="1" max="2000" step="1" value="${pz.cantidad || 1}"></label>
            <label>Descripción<input type="text" data-lz="${a}.${b}" data-k="detalle" maxlength="80" value="${esc(pz.detalle || (pz.sinDiseno && pz.nombre ? pz.nombre.replace(/^Sin diseño:?\s*/, '') : ''))}" placeholder="${esc(pz.nombre ? `Ej.: logo, número… (${pz.nombre})` : 'Ej.: logo del club, número 10')}"></label>
            ${it.modo === 'sueltas' ? `<label>Precio c/u ($)<input type="number" data-lz="${a}.${b}" data-k="precio" min="0" step="1" value="${Math.round(Number(pz.precio) || 0)}"></label>` : ''}
          </div>`).join('')}`).join('')}</div>` : ''}
        <div class="field full"><span class="field-label">Otros trabajos (estampado en prenda del cliente, stickers UV, DTF…)</span><div id="pf-libres"></div><button type="button" class="panel-btn" id="pf-libre-add">＋ Agregar trabajo</button></div>
        <label class="field"><span class="field-label">Total ($) · ${orig ? 'el importe acordado' : 'se calcula solo, podés cambiarlo'}</span><input type="number" id="pf-total" min="0" step="100" value="${Math.round(pref.total || 0)}"></label>
        ${orig
    ? `<label class="field"><span class="field-label">Seña ($) · 0 si no hay</span><input type="number" id="pf-sena" min="0" step="100" value="${Math.round(Number(orig.sena) || 0)}"></label>
       <label class="check full"><input type="checkbox" id="pf-sena-ok" ${orig.sena_pagada || (!['sena', 'nuevo'].includes(orig.estado) && !sinSena(orig)) ? 'checked' : ''}> La seña ya está cobrada</label>`
    : `<label class="field"><span class="field-label">Estado</span><select id="pf-est-sel">${ESTADOS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>`}
        <label class="field full"><span class="field-label">${orig ? 'Agregar imágenes' : 'Imágenes del cliente'}</span><input type="file" id="pf-img" accept="image/*,.pdf" multiple></label>
        <label class="field full"><span class="field-label">Notas</span><textarea id="pf-notas" maxlength="1000">${esc(pref.notas || '')}</textarea></label>
        <div class="field-help full pf-calc"><span id="pf-calc"></span> <button type="button" class="panel-btn" id="pf-recalc" hidden>↺ Usar el precio calculado</button><br><span id="pf-desc" class="pf-desc"></span></div>
        <p class="field-help full" id="pf-stock"></p>
      </form>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cancelar</button><button type="button" class="download" id="pf-ok">${orig ? 'Guardar cambios' : 'Guardar pedido'}</button></div>`, (body) => {
      const aDtf = $('.seg [data-tipo="dtf"]', body);
      if (aDtf) aDtf.addEventListener('click', () => { closeModal(); pedidoDtfForm(); });
      const aUv = $('.seg [data-tipo="uv"]', body);
      if (aUv) aUv.addEventListener('click', () => { closeModal(); pedidoDtfForm('uv'); });
      const mod = $('#pf-mod', body);
      // Renglones de remeras: color, talle y cantidad (todas con las mismas estampas)
      const m0x = modeloDe(mod.value);
      const lineas = remerasOrig.length
        ? remerasOrig.map((it) => ({ color: it.color, talle: it.talle, cantidad: Number(it.cantidad) || 1 }))
        : [{ color: pref.color || m0x.colores[0].nombre, talle: pref.talle || m0x.talles[0], cantidad: pref.cantidad || 1 }];
      const linBox = $('#pf-lin', body);
      const drawLin = () => {
        const m = modeloDe(mod.value);
        lineas.forEach((l) => {
          if (!m.colores.some((c) => c.nombre === l.color)) l.color = m.colores[0].nombre;
          if (!m.talles.includes(l.talle)) l.talle = m.talles[0];
        });
        linBox.innerHTML = lineas.map((l, i) => `<div class="stamp-row" data-i="${i}">
          <label>Color<select data-k="color">${m.colores.map((c) => `<option ${c.nombre === l.color ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
          <label>Talle<select data-k="talle">${m.talles.map((t) => `<option ${t === l.talle ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
          <label>Cantidad<input type="number" data-k="cantidad" min="1" value="${l.cantidad}"></label>
          ${lineas.length > 1 ? '<button type="button" class="icon-btn danger" aria-label="Quitar renglón">✕</button>' : ''}</div>`).join('');
        $$('.stamp-row', linBox).forEach((r) => {
          const i = Number(r.dataset.i);
          $$('[data-k]', r).forEach((inp) => ['input', 'change'].forEach((ev) => inp.addEventListener(ev, () => { lineas[i][inp.dataset.k] = inp.dataset.k === 'cantidad' ? Math.max(1, Math.round(Number(inp.value) || 1)) : inp.value; showStock(); recalc(); })));
          const x = r.querySelector('button');
          if (x) x.addEventListener('click', () => { lineas.splice(i, 1); drawLin(); });
        });
        showStock();
        recalc();
      };
      const showStock = () => {
        const txt = lineas.map((l) => {
          const v = Store.data.variantes.find((x) => x.modelo_id === mod.value && x.color === l.color && x.talle === l.talle);
          return v ? `${l.color} T${l.talle}: ${v.stock} en stock${v.stock < l.cantidad ? ' ⚠ no alcanza' : ''}` : '';
        }).filter(Boolean);
        $('#pf-stock', body).textContent = txt.length ? `Stock: ${txt.join(' · ')}.` : '';
      };
      /* Precio: remera del modelo + estampas (con el cotizador) × cantidad de remeras.
         Se calcula solo hasta que escribís un total a mano; ahí se respeta el tuyo. */
      const totalInp = $('#pf-total', body);
      let manual = Number(pref.total) > 0;   // desde el cotizador o al editar ya viene un total
      let calculado = 0, valorReal = 0, unitRem = {};
      function recalc() {
        const m = modeloDe(mod.value);
        const conRem = $('#pf-con-rem', body).checked;
        const r = calcular(cotizador(), { modelo_id: mod.value, prendas: 1, base: 0, diseno: false, estampas: rows });
        // Cada renglón con el precio de su talle (los talles grandes pueden costar más)
        const partes = conRem ? lineas.map((l) => ({ ...l, unit: precioTalle(m, l.talle) + r.estPorPrenda, cant: Number(l.cantidad) || 0 })) : [];
        const prendas = partes.reduce((a, l) => a + l.cant, 0);
        const otros = sumaLibres(libres);
        // Lienzos de DTF o stickers que ya tenía el pedido: su precio (por pieza o por metro)
        const lienzos = lienzosEd.reduce((a, it) => a + (it.modo === 'sueltas'
          ? (it.piezas || []).reduce((s, pz) => s + (Number(pz.precio) || 0) * (Number(pz.cantidad) || 1), 0)
          : (Number(it.precio_metro) || 0) * (Number(it.largo) || 0) / 100), 0);
        calculado = Math.round(partes.reduce((a, l) => a + l.unit * l.cant, 0) + otros + lienzos);
        valorReal = Math.round(partes.reduce((a, l) => a + l.unit * l.cant, 0) + sumaListaLibres(libres) + lienzos);
        unitRem = partes.length ? Object.fromEntries(partes.map((l) => [l.talle, l.unit])) : {};
        const unitarios = [...new Set(partes.map((l) => l.unit))];
        const txtRem = !partes.length ? '' : unitarios.length === 1
          ? `${prendas} ${prendas === 1 ? 'remera' : 'remeras'} × ${money(unitarios[0])} (remera ${money(precioTalle(m, partes[0].talle))}${r.estPorPrenda ? ` + estampas ${money(r.estPorPrenda)}` : ''})`
          : `${partes.map((l) => `${l.cant} × T${esc(l.talle)} ${money(l.unit)}`).join(' + ')}${r.estPorPrenda ? ` (incluye estampas ${money(r.estPorPrenda)} c/u)` : ''}`;
        $('#pf-calc', body).innerHTML = `Calculado: <b>${money(calculado)}</b>${txtRem || otros ? ' = ' : ''}${txtRem}${txtRem && otros ? ' + ' : ''}${otros ? `otros trabajos ${money(otros)}` : ''}${lienzos ? `${txtRem || otros ? ' + ' : ''}DTF/stickers ya cargados ${money(lienzos)}` : ''}`;
        if (!manual) totalInp.value = calculado;
        $('#pf-recalc', body).hidden = !manual || Number(totalInp.value) === calculado;
        mostrarDesc();
      }
      // Lo que va a ver el cliente en el recibo: valor real, descuento y total acordado
      function mostrarDesc() {
        const d = descuentoDe(valorReal, Number(totalInp.value) || 0);
        $('#pf-desc', body).innerHTML = d ? `En el recibo el cliente ve: valor real <b>${money(valorReal)}</b> · descuento ≈ ${d.pct}% (−${money(d.monto)}) · total <b>${money(Number(totalInp.value) || 0)}</b>` : '';
      }
      totalInp.addEventListener('input', () => { manual = totalInp.value !== '' && Number(totalInp.value) !== calculado; $('#pf-recalc', body).hidden = !manual; mostrarDesc(); });
      $('#pf-recalc', body).addEventListener('click', () => { manual = false; recalc(); });
      mod.addEventListener('change', drawLin);
      $('#pf-lin-add', body).addEventListener('click', () => { const u = lineas[lineas.length - 1]; lineas.push({ color: u.color, talle: u.talle, cantidad: 1 }); drawLin(); });
      // Remeras nuestras: se pueden apagar para pedidos de solo trabajos (estampado, stickers…)
      $('#pf-con-rem', body).addEventListener('change', (e) => { $('#pf-rem', body).style.display = e.target.checked ? 'contents' : 'none'; recalc(); });
      // Otros trabajos
      const libres = libresOrig.map((l) => ({ ...l, lista: listaLibre(l), precioManual: true }));
      const drawLibres = editorLibres($('#pf-libres', body), libres, () => recalc());
      $$('[data-lz]', body).forEach((inp) => inp.addEventListener('input', () => {
        const [a, b] = inp.dataset.lz.split('.').map(Number);
        const pz = lienzosEd[a].piezas[b];
        if (inp.dataset.k === 'precio') { pz.precio = Math.max(0, Math.round(Number(inp.value) || 0)); recalc(); }
        else if (inp.dataset.k === 'cantidad') {
          // Otra cantidad: se vuelven a acomodar los diseños en el lienzo (y cambia el largo si se cobra por metro)
          const n = Math.round(Number(inp.value) || 0);
          if (n < 1) return;
          pz.cantidad = Math.min(2000, n);
          reacomodarLienzo(lienzosEd[a]);
          recalc();
        } else pz.detalle = inp.value.trim();
      }));
      $('#pf-libre-add', body).addEventListener('click', () => { libres.push({ categoria: 'servicio', cantidad: 1, detalle: '', ancho: 0, alto: 0, precio: precioLibre('servicio'), lista: precioLibre('servicio') }); drawLibres(); recalc(); });
      const estBox = $('#pf-est', body);
      const rows = est.map((e) => ({ ...e }));
      drawLin();
      const drawEst = () => {
        estBox.innerHTML = rows.map((e, i) => `<div class="stamp-row" data-i="${i}">
          <label>Zona<select data-k="zona">${ZONAS.map((z) => `<option ${z === e.zona ? 'selected' : ''}>${z}</option>`).join('')}</select></label>
          <label>Ancho cm<input type="number" data-k="ancho" min="1" step="0.1" value="${e.ancho}"></label>
          <label>Alto cm<input type="number" data-k="alto" min="1" step="0.1" value="${e.alto}"></label>
          <label>Por prenda<input type="number" data-k="cantidad" min="1" value="${e.cantidad || 1}"></label>
          <button type="button" class="icon-btn danger" aria-label="Quitar estampa">✕</button></div>`).join('');
        $$('.stamp-row', estBox).forEach((r) => {
          const i = Number(r.dataset.i);
          $$('[data-k]', r).forEach((inp) => ['input', 'change'].forEach((ev) => inp.addEventListener(ev, () => { rows[i][inp.dataset.k] = inp.dataset.k === 'zona' ? inp.value : Number(inp.value); recalc(); })));
          r.querySelector('button').addEventListener('click', () => { rows.splice(i, 1); drawEst(); });
        });
        recalc();
      };
      drawEst();
      $('#pf-add', body).addEventListener('click', () => { rows.push({ zona: 'Espalda', ancho: 25, alto: 30, cantidad: 1 }); drawEst(); });
      $('#pf-ok', body).addEventListener('click', async () => {
        const cliente = $('#pf-cli', body).value.trim();
        if (!cliente) { $('#pf-cli', body).focus(); toast('Escribí el nombre del cliente.', true); return; }
        const btn = $('#pf-ok', body);
        btn.disabled = true;
        btn.textContent = 'Guardando…';
        try {
          const imgs = [];
          for (const f of $('#pf-img', body).files) imgs.push(await Store.putImage(f));
          // Remeras (si lleva) + lienzos de DTF que ya tenía + otros trabajos
          const conRem = $('#pf-con-rem', body).checked;
          const items = [
            ...(conRem ? lineas.map((l) => ({ modelo_id: mod.value, color: l.color, talle: l.talle, cantidad: l.cantidad, estampas: rows.map((e) => ({ ...e })), lista: Math.round(unitRem[l.talle] || 0) })) : []),
            ...lienzosEd, ...limpiarLibres(libres),
          ];
          if (!items.length) { toast('El pedido no tiene nada: marcá remeras o agregá un trabajo.', true); btn.disabled = false; btn.textContent = orig ? 'Guardar cambios' : 'Guardar pedido'; return; }
          if (orig) { await guardarEdicion(orig, { body, imgs, cliente, soloDtf, items }); return; }
          const numero = Store.mode === 'local' ? Store.data.pedidos.reduce((a, p) => Math.max(a, p.numero || 0), 0) + 1 : undefined;
          const p = {
            id: uid(), fecha: new Date().toISOString(), origen: 'panel', cliente,
            telefono: $('#pf-tel', body).value.trim(),
            items,
            total: Number($('#pf-total', body).value) || 0,
            estado: $('#pf-est-sel', body).value, imagenes: imgs, notas: $('#pf-notas', body).value.trim(), stock_descontado: false,
          };
          if (numero) p.numero = numero;
          const saved = await Store.save('pedidos', p);
          closeModal();
          toast('Pedido guardado.');
          if (current === 'pedidos' || current === 'inicio') refresh(); else renderNav();
          if (saved && ['produccion', 'listo', 'entregado'].includes(p.estado)) pedidoDetalle(p.id);
        } catch (err) {
          console.error(err);
          toast('No se pudo guardar: ' + err.message, true);
          btn.disabled = false;
          btn.textContent = orig ? 'Guardar cambios' : 'Guardar pedido';
        }
      });
    });
  }

  /* Guarda los cambios de un pedido existente. Si el stock ya se había
     descontado, ajusta la diferencia de remeras (devuelve o descuenta). */
  async function guardarEdicion(orig, { body, imgs, cliente, items }) {
    const total = Math.max(0, Math.round(Number($('#pf-total', body).value) || 0));
    const sena = Math.max(0, Math.round(Number($('#pf-sena', body).value) || 0));
    if (sena > total) throw new Error('la seña no puede ser mayor que el total');
    const p = {
      ...orig, cliente, telefono: $('#pf-tel', body).value.trim(), items, total, sena,
      sena_pagada: sena > 0 ? $('#pf-sena-ok', body).checked : orig.sena_pagada,
      notas: $('#pf-notas', body).value.trim(), imagenes: [...(orig.imagenes || []), ...imgs],
    };
    if (orig.stock_descontado) {
      const cuenta = (its) => {
        const m = new Map();
        (its || []).filter((x) => !x.tipo).forEach((x) => { const k = `${x.modelo_id}|${x.color}|${x.talle}`; m.set(k, (m.get(k) || 0) + (Number(x.cantidad) || 1)); });
        return m;
      };
      const antes = cuenta(orig.items), despues = cuenta(items);
      for (const k of new Set([...antes.keys(), ...despues.keys()])) {
        const dif = (antes.get(k) || 0) - (despues.get(k) || 0);   // + devuelve al stock, − descuenta
        if (!dif) continue;
        const [modelo_id, color, talle] = k.split('|');
        const v = Store.data.variantes.find((x) => x.modelo_id === modelo_id && x.color === color && x.talle === talle);
        if (v) await changeStock(v, dif, 'pedido', `Pedido #${orig.numero || ''} editado · ${cliente}`);
      }
    }
    await Store.save('pedidos', p);
    closeModal();
    toast('Pedido actualizado.');
    refresh();
    pedidoDetalle(p.id);
  }

  async function descontarStockPedido(p, silencioso = false) {
    const faltan = [];
    for (const it of p.items || []) {
      if (it.tipo) continue;   // DTF, stickers y otros trabajos no usan remeras del stock
      const v = Store.data.variantes.find((x) => x.modelo_id === it.modelo_id && x.color === it.color && x.talle === it.talle);
      if (!v) { faltan.push(`${it.color} T${it.talle}`); continue; }
      await changeStock(v, -(Number(it.cantidad) || 1), 'pedido', `Pedido #${p.numero || ''} · ${p.cliente}`);
    }
    await Store.save('pedidos', { ...p, stock_descontado: true });
    if (faltan.length) toast(`Stock descontado. No encontré en el stock: ${faltan.join(', ')}.`, true);
    else if (!silencioso) toast('Stock descontado.');
  }

  /* WhatsApp del negocio: un solo número, guardado en tienda/config.js */
  const waNegocio = () => String((window.TIENDA_CONFIG || {}).whatsapp || '').replace(/\D/g, '');
  const waNegocioLindo = () => { const d = waNegocio().replace(/^549?/, ''); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)}-${d.slice(6)}` : d || 'sin cargar'; };
  function waLink(tel, text) {
    let n = String(tel || '').replace(/\D/g, '');
    if (!n) return null;
    if (!n.startsWith('54')) n = '549' + n.replace(/^0/, '').replace(/^15/, '');
    return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
  }

  /* =========================================================
     RESULTADOS: ventas, costos y ganancia por período.
     Un pedido cuenta como venta el día que se entrega (cerrado).
     ========================================================= */
  const fechaCierre = (p) => new Date(p.cerrado || ((p.historial || []).slice().reverse().find((h) => h.estado === p.estado) || {}).fecha || p.fecha);
  /* Costo de un pedido: remeras lisas + film DTF usado (a los valores de hoy si no quedó guardado) */
  function costoPedido(p) {
    if (p.costo && p.costo.total != null) return p.costo;
    const c = cotizador();
    const costoCm2 = c.metro / (c.ancho * 100) * (1 + c.merma / 100);
    let remeras = 0, dtf = 0, unidades = 0;
    (p.items || []).forEach((it) => {
      if (it.tipo === 'libre') {
        // Stickers o DTF con medida: el film que usan; el estampado sobre prenda del cliente no tiene costo de material
        // Prenda del cliente pedida en la tienda: el film de cada estampa
        if (it.categoria === 'servicio' && Array.isArray(it.estampas)) {
          it.estampas.forEach((e) => { dtf += (Number(e.ancho) || 0) * (Number(e.alto) || 0) * costoCm2 * (Number(it.cantidad) || 1); });
          return;
        }
        if ((it.categoria === 'uv' || it.categoria === 'dtf') && it.ancho > 0 && it.alto > 0) {
          const uv = it.categoria === 'uv';
          const cm2 = (uv ? Number(c.uvCosto) || 12000 : c.metro) / ((uv ? Number(c.uvRollo) || 27 : c.ancho) * 100) * (1 + c.merma / 100);
          dtf += it.ancho * it.alto * cm2 * (Number(it.cantidad) || 1);
        }
        return;
      }
      if (it.tipo === 'dtf') {
        // Film usado: largo del lienzo (o lo que ocupan las sueltas) al costo del metro, según el ancho
        const uv = it.material === 'uv';
        const metro = uv ? Number(c.uvCosto) || 12000 : c.metro, rollo = uv ? Number(c.uvRollo) || 27 : Number(c.ancho) || 60;
        const largo = it.modo === 'sueltas' ? Number(it.usado) || 0 : Number(it.largo) || 0;
        dtf += largo / 100 * metro * (Number(it.ancho) || rollo) / rollo * (it.modo === 'sueltas' ? 1 + c.merma / 100 : 1);
        return;
      }
      const m = modeloDe(it.modelo_id);
      const cant = Number(it.cantidad) || 1;
      unidades += cant;
      remeras += costoTalle(m, it.talle) * cant;
      (it.estampas || []).forEach((e) => { dtf += (Number(e.ancho) || 0) * (Number(e.alto) || 0) * costoCm2 * (Number(e.cantidad) || 1) * cant; });
    });
    return { remeras: Math.round(remeras), dtf: Math.round(dtf), total: Math.round(remeras + dtf), unidades };
  }

  let periodo = { tipo: 'mes', desde: '', hasta: '' };
  function rangoPeriodo() {
    const hoy = new Date();
    const d0 = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    switch (periodo.tipo) {
      case 'mes-pasado': return [new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1), new Date(hoy.getFullYear(), hoy.getMonth(), 1)];
      case '30': return [new Date(d0(hoy).getTime() - 29 * 864e5), new Date(d0(hoy).getTime() + 864e5)];
      case 'anio': return [new Date(hoy.getFullYear(), 0, 1), new Date(hoy.getFullYear() + 1, 0, 1)];
      case 'otro': {
        const a = periodo.desde ? new Date(periodo.desde + 'T00:00') : new Date(hoy.getFullYear(), hoy.getMonth(), 1);
        const b = periodo.hasta ? new Date(new Date(periodo.hasta + 'T00:00').getTime() + 864e5) : new Date(d0(hoy).getTime() + 864e5);
        return [a, b];
      }
      default: return [new Date(hoy.getFullYear(), hoy.getMonth(), 1), new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1)];
    }
  }

  function renderResultados(el) {
    const [desde, hasta] = rangoPeriodo();
    const enRango = (d) => d >= desde && d < hasta;
    const pedidos = Store.data.pedidos;
    const entregados = pedidos.filter((p) => p.estado === 'entregado' && enRango(fechaCierre(p)));
    const cancelados = pedidos.filter((p) => p.estado === 'cancelado' && enRango(fechaCierre(p)));
    let ventas = 0, cRem = 0, cDtf = 0, unidades = 0, comis = 0;
    const porColor = {}, porTalle = {};
    entregados.forEach((p) => {
      const c = costoPedido(p);
      ventas += Number(p.total) || 0; cRem += c.remeras; cDtf += c.dtf; unidades += c.unidades; comis += comisionDe(p);
      (p.items || []).filter((it) => !it.tipo).forEach((it) => {
        porColor[it.color] = (porColor[it.color] || 0) + (Number(it.cantidad) || 1);
        porTalle[it.talle] = (porTalle[it.talle] || 0) + (Number(it.cantidad) || 1);
      });
    });
    const senasRetenidas = cancelados.filter((p) => p.sena_pagada).reduce((a, p) => a + (Number(p.sena) || 0), 0);
    const rentabilidad = ventas - cRem - cDtf - comis + senasRetenidas;
    const margen = ventas ? Math.round((ventas - cRem - cDtf - comis) / ventas * 100) : 0;
    // En curso (sin importar el período)
    const enProd = pedidos.filter((p) => p.estado === 'produccion' || p.estado === 'confirmado' || p.estado === 'nuevo');
    const listos = pedidos.filter((p) => p.estado === 'listo');
    const sinSena = pedidos.filter((p) => p.estado === 'sena');
    const aCobrar = [...enProd, ...listos].reduce((a, p) => a + (Number(p.total) || 0) - (p.sena_pagada ? Number(p.sena) || 0 : 0), 0);
    // Barras por semana (períodos cortos) o por mes (año)
    const porMes = periodo.tipo === 'anio' || (hasta - desde) > 70 * 864e5;
    const grupos = [];
    for (let t = new Date(desde); t < hasta;) {
      const fin = porMes ? new Date(t.getFullYear(), t.getMonth() + 1, 1) : new Date(t.getTime() + 7 * 864e5);
      const ps = entregados.filter((p) => { const f = fechaCierre(p); return f >= t && f < fin && f < hasta; });
      const v = ps.reduce((a, p) => a + (Number(p.total) || 0), 0);
      const g = ps.reduce((a, p) => a + (Number(p.total) || 0) - costoPedido(p).total - comisionDe(p), 0);
      grupos.push({ label: porMes ? t.toLocaleDateString('es-AR', { month: 'short' }) : `${t.getDate()}/${t.getMonth() + 1}`, v, g });
      t = fin;
    }
    const maxV = Math.max(1, ...grupos.map((g) => g.v));
    const tipos = [['mes', 'Este mes'], ['mes-pasado', 'Mes pasado'], ['30', 'Últimos 30 días'], ['anio', 'Este año'], ['otro', 'Elegir fechas']];
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const top = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, 6);

    el.innerHTML = head('Resultados', 'Ventas, costos y rentabilidad de los pedidos entregados. Cada pedido cuenta el día que lo entregás.',
      `<button type="button" class="panel-btn" id="rs-csv" ${entregados.length ? '' : 'disabled'}>↓ Descargar planilla</button>`) + `
      <div class="tabs" role="group" aria-label="Período">${tipos.map(([k, l]) => `<button type="button" data-p="${k}" aria-pressed="${periodo.tipo === k}">${l}</button>`).join('')}</div>
      ${periodo.tipo === 'otro' ? `<div class="form-grid box" style="margin-bottom:14px"><label class="field"><span class="field-label">Desde</span><input type="date" id="rs-desde" value="${iso(desde)}"></label><label class="field"><span class="field-label">Hasta</span><input type="date" id="rs-hasta" value="${iso(new Date(hasta.getTime() - 864e5))}"></label></div>` : ''}
      <p class="field-help" style="margin:-4px 0 12px">Del ${fmtDate(desde)} al ${fmtDate(new Date(hasta.getTime() - 864e5))}</p>
      <div class="stats">
        <div class="stat"><small>Ventas</small><strong>${money(ventas)}</strong><span>${entregados.length} ${entregados.length === 1 ? 'pedido entregado' : 'pedidos entregados'}</span></div>
        <div class="stat"><small>Rentabilidad</small><strong style="color:#1e7a3c">${money(rentabilidad)}</strong><span>margen ${margen} %</span></div>
        <div class="stat"><small>Remeras vendidas</small><strong>${unidades}</strong><span>ticket promedio ${money(entregados.length ? ventas / entregados.length : 0)}</span></div>
        <div class="stat"><small>Costos</small><strong>${money(cRem + cDtf + comis)}</strong><span>remeras ${money(cRem)} · DTF ${money(cDtf)}${comis ? ` · comisiones ${money(comis)}` : ''}</span></div>
      </div>
      <div class="grid-2">
        <section class="box"><h2>Cuentas del período</h2>
          <dl class="breakdown">
            <div><dt>Ventas (pedidos entregados)</dt><dd>${money(ventas)}</dd></div>
            <div><dt>Costo de las remeras lisas</dt><dd>− ${money(cRem)}</dd></div>
            <div><dt>Costo del film DTF</dt><dd>− ${money(cDtf)}</dd></div>
            ${comis ? `<div><dt>Comisiones de vendedores</dt><dd>− ${money(comis)}</dd></div>` : ''}
            ${senasRetenidas ? `<div><dt>Señas de pedidos cancelados</dt><dd>+ ${money(senasRetenidas)}</dd></div>` : ''}
            <hr>
            <div class="profit"><dt><b>Rentabilidad</b></dt><dd>${money(rentabilidad)}</dd></div>
          </dl>
          <p class="field-help">El costo de las remeras sale de Modelos y precios, y el del DTF, del Cotizador. Queda guardado en cada pedido el día que se entrega, así un cambio de precios no altera los meses anteriores.</p>
        </section>
        <section class="box"><h2>${porMes ? 'Ventas por mes' : 'Ventas por semana'}</h2>
          ${entregados.length ? `<div class="bars" role="img" aria-label="Ventas y rentabilidad por ${porMes ? 'mes' : 'semana'}">${grupos.map((g) => `
            <div class="bar-col" title="${g.label}: ventas ${money(g.v)}, rentabilidad ${money(g.g)}">
              <span class="bar-val">${g.v ? money(g.v).replace('$ ', '$') : ''}</span>
              <div class="bar-track"><i class="bar-v" style="height:${g.v / maxV * 100}%"></i><i class="bar-g" style="height:${Math.max(0, g.g) / maxV * 100}%"></i></div>
              <small>${g.label}</small>
            </div>`).join('')}</div>
          <p class="legend"><span><i class="bar-v"></i>Ventas</span><span><i class="bar-g"></i>Rentabilidad</span></p>` : '<p class="empty">Todavía no hay pedidos entregados en este período.</p>'}
        </section>
      </div>
      <div class="grid-2">
        <section class="box"><h2>En curso ahora</h2>
          <dl class="breakdown">
            <div><dt>Esperando seña</dt><dd>${sinSena.length}</dd></div>
            <div><dt>En producción</dt><dd>${enProd.length}</dd></div>
            <div><dt>Listos para entregar</dt><dd>${listos.length}</dd></div>
            <hr>
            <div class="profit"><dt><b>Por cobrar al entregar</b></dt><dd>${money(aCobrar)}</dd></div>
          </dl>
        </section>
        <section class="box"><h2>Lo más vendido</h2>
          ${entregados.length ? `<div class="grid-2" style="gap:10px">
            <table class="tbl"><thead><tr><th>Color</th><th class="num">Unid.</th></tr></thead><tbody>${top(porColor).map(([k, n]) => `<tr><td>${esc(k)}</td><td class="num">${n}</td></tr>`).join('')}</tbody></table>
            <table class="tbl"><thead><tr><th>Talle</th><th class="num">Unid.</th></tr></thead><tbody>${top(porTalle).map(([k, n]) => `<tr><td>T${esc(k)}</td><td class="num">${n}</td></tr>`).join('')}</tbody></table>
          </div>` : '<p class="empty">Sin ventas en este período.</p>'}
        </section>
      </div>
      <section class="box"><h2>Pedidos entregados</h2>
        ${entregados.length ? `<div class="table-wrap"><table class="tbl tbl-res"><thead><tr><th>N°</th><th>Entregado</th><th>Cliente</th><th class="num">Venta</th><th class="num">Remeras</th><th class="num">DTF</th><th class="num">Rentabilidad</th></tr></thead><tbody>
          ${entregados.slice().sort((a, b) => fechaCierre(b) - fechaCierre(a)).map((p) => { const c = costoPedido(p), r = p.total - c.total - comisionDe(p), raro = r < 0; return `<tr data-id="${p.id}" style="cursor:pointer" class="${raro ? 'res-raro' : ''}"><td class="tr-num">#${p.numero || '–'}</td><td class="tr-fecha">${fmtDate(fechaCierre(p))}</td><td class="tr-cli">${esc(p.cliente)}</td><td class="num tr-v" data-l="Venta">${money(p.total)}</td><td class="num tr-cr" data-l="Remeras">${money(c.remeras)}</td><td class="num tr-cd" data-l="DTF">${money(c.dtf)}</td><td class="num tr-r" data-l="Rentab."><b style="color:${r < 0 ? '#b42318' : '#1e7a3c'}">${money(r)}</b></td></tr>`; }).join('')}
        </tbody></table></div>` : '<p class="empty">Cuando marques pedidos como «Entregado», aparecen acá.</p>'}
      </section>`;

    $$('.tabs button', el).forEach((b) => b.addEventListener('click', () => { periodo.tipo = b.dataset.p; refresh(); }));
    const dD = $('#rs-desde', el), dH = $('#rs-hasta', el);
    if (dD) dD.addEventListener('change', () => { periodo.desde = dD.value; refresh(); });
    if (dH) dH.addEventListener('change', () => { periodo.hasta = dH.value; refresh(); });
    $$('tr[data-id]', el).forEach((tr) => tr.addEventListener('click', () => pedidoDetalle(tr.dataset.id)));
    $('#rs-csv', el).addEventListener('click', () => {
      const filas = [['Numero', 'Entregado', 'Cliente', 'WhatsApp', 'Detalle', 'Venta', 'Costo remeras', 'Costo DTF', 'Vendedor', 'Comision', 'Rentabilidad']];
      entregados.forEach((p) => { const c = costoPedido(p); const v = vendDe(p); filas.push([p.numero || '', fmtDate(fechaCierre(p)), p.cliente, p.telefono || '', itemsResumen(p).join(' | '), p.total, c.remeras, c.dtf, v ? v.nombre : '', comisionDe(p), p.total - c.total - comisionDe(p)]); });
      const csv = '﻿' + filas.map((f) => f.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\r\n');
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `resultados-${iso(desde)}-a-${iso(new Date(hasta.getTime() - 864e5))}.csv`);
    });
  }

  /* Recorrido de un pedido: un botón para pasar al paso siguiente */
  const FLUJO = [['sena', 'Seña'], ['produccion', 'Producción'], ['listo', 'Listo'], ['entregado', 'Entregado']];
  function siguientePaso(p) {
    if (p.estado === 'sena') return { estado: 'produccion', label: p.sena_pagada ? '▶ Seña ya pagada: pasar a producción' : '✓ Seña recibida: pasar a producción', sena: true };
    if (p.estado === 'nuevo' || p.estado === 'confirmado') return { estado: 'produccion', label: '▶ Pasar a producción' };
    if (p.estado === 'produccion') return { estado: 'listo', label: '✓ Terminado: listo para entregar' };
    if (p.estado === 'listo') return { estado: 'entregado', label: '✓ Entregado' };
    return null;
  }
  /* =========================================================
     VENDEDORES: cada uno con su link y su comisión (sale de la
     rentabilidad). El pedido guarda en su historial qué vendedor
     lo trajo: { tipo: 'vendedor', codigo, nombre, nivel, pct, pagada }.
     ========================================================= */
  const NIVELES = { venta: 'Solo venta', entrega: 'Venta con entrega' };
  const vendedores = () => ((Store.data.config.vendedores || {}).lista || []);
  const vendDe = (p) => (p.historial || []).slice().reverse().find((h) => h.tipo === 'vendedor') || null;
  const comisionDe = (p) => {
    const v = vendDe(p);
    return v && p.estado !== 'cancelado' ? Math.round((Number(p.total) || 0) * (Number(v.pct) || 0) / 100) : 0;
  };
  const linkVendedor = (s, paraCliente) => `${location.origin}/tienda/index.html?${paraCliente ? 'r' : 'v'}=${s.codigo}`;
  async function guardarVendedores(lista) { await Store.setConfig('vendedores', { ...(Store.data.config.vendedores || {}), lista }); }
  /* Asigna (o quita) el vendedor de un pedido y su nivel de comisión */
  async function asignarVendedor(id, codigo, nivel) {
    const p = Store.data.pedidos.find((x) => x.id === id);
    const prev = vendDe(p);
    const hist = (p.historial || []).filter((h) => h.tipo !== 'vendedor');
    if (codigo) {
      const s = vendedores().find((x) => x.codigo === codigo);
      const mismo = prev && prev.codigo === codigo;
      const pct = s ? Number(nivel === 'entrega' ? s.pctEntrega : s.pctVenta) || 0 : (mismo ? prev.pct : 0);
      hist.push({ tipo: 'vendedor', codigo, nombre: s ? s.nombre : (prev && prev.nombre) || codigo, nivel, pct, fecha: mismo ? prev.fecha : new Date().toISOString(), pagada: mismo ? prev.pagada || null : null });
    }
    await Store.save('pedidos', { ...p, historial: hist });
  }
  async function marcarComision(id, pagada) {
    const p = Store.data.pedidos.find((x) => x.id === id);
    const hist = (p.historial || []).map((h) => (h.tipo === 'vendedor' ? { ...h, pagada: pagada ? new Date().toISOString() : null } : h));
    await Store.save('pedidos', { ...p, historial: hist });
  }
  /* Mensaje para mandarle al vendedor su link y sus condiciones */
  const mensajeVendedor = (s) => [
    `¡Hola ${s.nombre}! Este es tu link de vendedor de Tu Estampa SF:`,
    linkVendedor(s),
    '',
    'Con ese link cargás los pedidos de tus clientes (es la misma tienda: elegís la remera, subís el diseño y ves cómo queda) y te quedan a tu nombre. También ves qué colores y talles hay.',
    `Si preferís que el cliente lo haga solo, pasale este otro: ${linkVendedor(s, true)}`,
    '',
    '*Tus condiciones:*',
    `• Solo venta (conseguís el cliente; yo cobro y entrego): ${num(s.pctVenta, 1)} % del pedido.`,
    `• Venta con entrega (además cobrás y entregás vos): ${num(s.pctEntrega, 1)} % del pedido.`,
    'La comisión se paga cuando el pedido está entregado.',
  ].join('\n');

  function vendedorForm(s = null) {
    openModal(s ? `Editar a ${s.nombre}` : 'Nuevo vendedor', `
      <form class="form-grid" id="vf">
        <label class="field"><span class="field-label">Nombre</span><input type="text" id="vf-nom" maxlength="40" required value="${esc(s ? s.nombre : '')}"></label>
        <label class="field"><span class="field-label">WhatsApp</span><input type="tel" id="vf-tel" maxlength="30" placeholder="342 4123456" value="${esc(s ? s.telefono || '' : '')}"></label>
        <label class="field"><span class="field-label">Solo venta (%)</span><input type="number" id="vf-pv" min="0" max="50" step="0.5" value="${s ? s.pctVenta : 10}"></label>
        <label class="field"><span class="field-label">Venta con entrega (%)</span><input type="number" id="vf-pe" min="0" max="50" step="0.5" value="${s ? s.pctEntrega : 15}"></label>
        ${s ? `<label class="check full"><input type="checkbox" id="vf-act" ${s.activo !== false ? 'checked' : ''}> Activo (si lo desactivás, su link deja de funcionar)</label>` : ''}
        <p class="field-help full">La comisión es un porcentaje del total del pedido y sale de tu rentabilidad: el cliente paga el precio de siempre. Si cambiás el porcentaje, se aplica a los pedidos nuevos.</p>
      </form>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cancelar</button><button type="button" class="download" id="vf-ok">Guardar</button></div>`, (body) => {
      $('#vf-ok', body).addEventListener('click', async () => {
        const nombre = $('#vf-nom', body).value.trim();
        if (!nombre) { $('#vf-nom', body).focus(); toast('Poné el nombre del vendedor.', true); return; }
        const pct = (sel) => clamp(Math.round((Number($(sel, body).value) || 0) * 2) / 2, 0, 50);
        const datos = { nombre: nombre.slice(0, 40), telefono: $('#vf-tel', body).value.trim(), pctVenta: pct('#vf-pv'), pctEntrega: pct('#vf-pe') };
        let lista = vendedores().slice();
        if (s) lista = lista.map((x) => (x.codigo === s.codigo ? { ...x, ...datos, activo: $('#vf-act', body).checked } : x));
        else {
          // Código del link: letras y números al azar, difícil de adivinar
          let codigo;
          do { codigo = Array.from(crypto.getRandomValues(new Uint8Array(7)), (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''); } while (lista.some((x) => x.codigo === codigo));
          lista.push({ codigo, ...datos, activo: true, alta: new Date().toISOString() });
        }
        await guardarVendedores(lista);
        closeModal();
        toast(s ? 'Vendedor actualizado.' : `Listo: ${nombre} ya tiene su link.`);
        refresh();
      });
    });
  }

  let vendPeriodo = 'mes', vendFiltro = '';
  function renderVendedores(el) {
    const lista = vendedores();
    const hoy = new Date();
    const rangos = { mes: [new Date(hoy.getFullYear(), hoy.getMonth(), 1), null], 'mes-pasado': [new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1), new Date(hoy.getFullYear(), hoy.getMonth(), 1)], todo: [null, null] };
    const [desde, hasta] = rangos[vendPeriodo];
    const enRango = (p) => { const f = new Date(p.fecha); return (!desde || f >= desde) && (!hasta || f < hasta); };
    const conVend = Store.data.pedidos.filter((p) => vendDe(p) && p.estado !== 'cancelado' && enRango(p)).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    const resumen = (codigo) => {
      const ps = conVend.filter((p) => vendDe(p).codigo === codigo);
      const ent = ps.filter((p) => p.estado === 'entregado');
      return {
        pedidos: ps.length, ventas: ps.reduce((a, p) => a + (Number(p.total) || 0), 0),
        comision: ps.reduce((a, p) => a + comisionDe(p), 0),
        pagada: ps.filter((p) => vendDe(p).pagada).reduce((a, p) => a + comisionDe(p), 0),
        aPagar: ent.filter((p) => !vendDe(p).pagada).reduce((a, p) => a + comisionDe(p), 0),
        enCurso: ps.filter((p) => p.estado !== 'entregado').reduce((a, p) => a + comisionDe(p), 0),
        pendientes: ent.filter((p) => !vendDe(p).pagada),
      };
    };
    const filas = conVend.filter((p) => !vendFiltro || vendDe(p).codigo === vendFiltro);
    el.innerHTML = head('Vendedores', 'Cada vendedor tiene su link: los pedidos que carga (o que hacen sus clientes) te llegan a su nombre, con la comisión calculada. La comisión sale de tu rentabilidad.',
      '<button type="button" class="panel-btn primary" data-act="new">＋ Nuevo vendedor</button>') + `
      <div class="tabs" role="group" aria-label="Período">${[['mes', 'Este mes'], ['mes-pasado', 'Mes pasado'], ['todo', 'Todo']].map(([k, l]) => `<button type="button" data-p="${k}" aria-pressed="${vendPeriodo === k}">${l}</button>`).join('')}</div>
      ${lista.length ? `<div class="vend-grid">${lista.map((s) => { const r = resumen(s.codigo); return `
        <section class="box vend-card ${s.activo === false ? 'is-off' : ''}">
          <div class="vend-head"><h2>${esc(s.nombre)}</h2>${s.activo === false ? '<span class="badge st-cancelado">Inactivo</span>' : ''}</div>
          <p class="field-help">Solo venta <b>${num(s.pctVenta, 1)} %</b> · Con entrega <b>${num(s.pctEntrega, 1)} %</b>${s.telefono ? ` · ${esc(s.telefono)}` : ''}</p>
          <dl class="breakdown">
            <div><dt>Pedidos</dt><dd>${r.pedidos} · ${money(r.ventas)}</dd></div>
            <div><dt>Comisión del período</dt><dd>${money(r.comision)}</dd></div>
            <div><dt>Ya pagada</dt><dd>${money(r.pagada)}</dd></div>
            <div><dt>En pedidos sin entregar</dt><dd>${money(r.enCurso)}</dd></div>
            <div class="profit"><dt><b>A pagarle (entregados)</b></dt><dd>${money(r.aPagar)}</dd></div>
          </dl>
          <div class="row-actions" style="justify-content:flex-start">
            ${r.aPagar ? `<button type="button" class="panel-btn primary" data-pagar="${s.codigo}">✓ Pagarle ${money(r.aPagar)}</button>` : ''}
            <button type="button" class="panel-btn" data-wa="${s.codigo}" ${s.telefono ? '' : 'disabled title="Cargale el WhatsApp"'}>Enviarle su link</button>
            <button type="button" class="panel-btn" data-copy="${s.codigo}">⧉ Copiar link</button>
            <button type="button" class="panel-btn" data-edit="${s.codigo}">✎ Editar</button>
          </div>
        </section>`; }).join('')}</div>` : '<section class="box"><p class="empty">Todavía no cargaste vendedores. Tocá «＋ Nuevo vendedor»: le ponés el nombre y el porcentaje, y el panel arma su link para mandárselo por WhatsApp.</p></section>'}
      ${lista.length ? `<section class="box"><div class="vend-head"><h2>Pedidos con vendedor</h2>
          <select id="vd-filtro" aria-label="Filtrar por vendedor"><option value="">Todos los vendedores</option>${lista.map((s) => `<option value="${s.codigo}" ${vendFiltro === s.codigo ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('')}</select></div>
        ${filas.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>N°</th><th>Fecha</th><th>Vendedor</th><th>Cliente</th><th>Estado</th><th class="num">Venta</th><th>Tipo</th><th class="num">Comisión</th><th></th></tr></thead><tbody>
          ${filas.map((p) => { const v = vendDe(p); return `<tr><td><a href="#" data-ped="${p.id}">#${p.numero || '–'}</a></td><td>${fmtDate(p.fecha)}</td><td>${esc(v.nombre)}</td><td>${esc(p.cliente)}</td>
            <td><span class="badge st-${p.estado}">${estadoLabel(p.estado)}</span></td><td class="num">${money(p.total)}</td>
            <td><select data-nivel="${p.id}" aria-label="Tipo de venta">${Object.entries(NIVELES).map(([k, l]) => `<option value="${k}" ${v.nivel === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td>
            <td class="num"><b>${money(comisionDe(p))}</b><small class="field-help"> ${num(v.pct, 1)} %</small></td>
            <td>${v.pagada ? `<button type="button" class="panel-btn" data-despagar="${p.id}" title="Tocá para desmarcar">✓ Pagada ${fmtDate(v.pagada)}</button>` : (p.estado === 'entregado' ? `<button type="button" class="panel-btn" data-pagada="${p.id}">Marcar pagada</button>` : '<span class="field-help">al entregar</span>')}</td></tr>`; }).join('')}
        </tbody></table></div>` : '<p class="empty">No hay pedidos con vendedor en este período.</p>'}
      </section>` : ''}`;
    el.querySelector('[data-act="new"]').addEventListener('click', () => vendedorForm());
    $$('.tabs [data-p]', el).forEach((b) => b.addEventListener('click', () => { vendPeriodo = b.dataset.p; refresh(); }));
    const f = $('#vd-filtro', el);
    if (f) f.addEventListener('change', () => { vendFiltro = f.value; refresh(); });
    const sDe = (c) => lista.find((s) => s.codigo === c);
    $$('[data-edit]', el).forEach((b) => b.addEventListener('click', () => vendedorForm(sDe(b.dataset.edit))));
    $$('[data-copy]', el).forEach((b) => b.addEventListener('click', async () => {
      const t = linkVendedor(sDe(b.dataset.copy));
      try { await navigator.clipboard.writeText(t); toast('Link del vendedor copiado.'); } catch (e) { prompt('Copiá el link:', t); }
    }));
    $$('[data-wa]', el).forEach((b) => b.addEventListener('click', () => { const s = sDe(b.dataset.wa); const l = waLink(s.telefono, mensajeVendedor(s)); if (l) window.open(l, '_blank', 'noopener'); }));
    $$('[data-pagar]', el).forEach((b) => b.addEventListener('click', async () => {
      const s = sDe(b.dataset.pagar), r = resumen(s.codigo);
      if (!confirm(`¿Marcar como pagada la comisión de ${r.pendientes.length} ${r.pendientes.length === 1 ? 'pedido' : 'pedidos'} (${money(r.aPagar)}) a ${s.nombre}?`)) return;
      for (const p of r.pendientes) await marcarComision(p.id, true);
      toast(`Comisión de ${s.nombre} marcada como pagada.`);
      const l = s.telefono && waLink(s.telefono, `¡Hola ${s.nombre}! Te pagué la comisión de ${r.pendientes.length} ${r.pendientes.length === 1 ? 'pedido' : 'pedidos'}: ${money(r.aPagar)}.\n${r.pendientes.map((p) => `• #${p.numero || ''} ${p.cliente}: ${money(comisionDe(p))}`).join('\n')}\n¡Gracias!`);
      refresh();
      if (l && confirm('¿Le mandás el detalle por WhatsApp?')) window.open(l, '_blank', 'noopener');
    }));
    $$('[data-pagada]', el).forEach((b) => b.addEventListener('click', async () => { await marcarComision(b.dataset.pagada, true); refresh(); }));
    $$('[data-despagar]', el).forEach((b) => b.addEventListener('click', async () => { if (confirm('¿Desmarcar esta comisión como pagada?')) { await marcarComision(b.dataset.despagar, false); refresh(); } }));
    $$('[data-nivel]', el).forEach((s) => s.addEventListener('change', async () => { const p = Store.data.pedidos.find((x) => x.id === s.dataset.nivel); await asignarVendedor(p.id, vendDe(p).codigo, s.value); refresh(); }));
    $$('[data-ped]', el).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); pedidoDetalle(a.dataset.ped); }));
  }

  /* =========================================================
     COBROS: pagos parciales de un pedido (seña + pagos sueltos).
     Se guardan en el historial del pedido como { tipo: 'cobro' }.
     ========================================================= */
  const cobrosDe = (p) => (p.historial || []).filter((h) => h.tipo === 'cobro');
  // Pedido que se produce sin cobrar la seña (marca en el historial; paga todo junto después)
  const sinSena = (p) => !p.sena_pagada && (p.historial || []).some((h) => h.tipo === 'sin_sena');
  const marcaSinSena = (p) => (sinSena({ ...p, sena_pagada: false }) ? p.historial || [] : [...(p.historial || []), { tipo: 'sin_sena', fecha: new Date().toISOString() }]);
  function cuentaPedido(p) {
    const total = Number(p.total) || 0;
    const sena = p.sena_pagada ? Number(p.sena) || 0 : 0;
    const pagos = cobrosDe(p).reduce((a, c) => a + (Number(c.monto) || 0), 0);
    const cobrado = p.pago && p.pago.total ? Math.max(total, sena + pagos) : sena + pagos;
    return { total, sena, pagos, cobrado, saldo: Math.max(0, total - cobrado) };
  }
  async function registrarCobro(id, monto, nota) {
    const p = Store.data.pedidos.find((x) => x.id === id);
    const cobro = { tipo: 'cobro', id: uid(), fecha: new Date().toISOString(), monto: Math.round(monto), nota: (nota || '').slice(0, 80) };
    await Store.save('pedidos', { ...p, historial: [...(p.historial || []), cobro] });
  }
  async function borrarCobro(id, cobroId) {
    const p = Store.data.pedidos.find((x) => x.id === id);
    await Store.save('pedidos', { ...p, historial: (p.historial || []).filter((h) => h.id !== cobroId) });
  }

  async function cambiarEstado(id, nuevo, extra = {}) {
    const prev = Store.data.pedidos.find((x) => x.id === id);
    if (nuevo === 'entregado' && cuentaPedido({ ...prev, ...extra }).saldo > 0
      && !confirm(`Al pedido #${prev.numero || ''} le falta cobrar ${money(cuentaPedido({ ...prev, ...extra }).saldo)}.\n¿Lo marcás como entregado igual?`)) return false;
    const ahora = new Date().toISOString();
    const historial = [...(extra.historial || prev.historial || []), { estado: nuevo, fecha: ahora }];
    const cierre = ['entregado', 'cancelado'].includes(nuevo)
      ? { cerrado: ahora, costo: nuevo === 'entregado' ? costoPedido({ ...prev, costo: null }) : prev.costo || null }
      : { cerrado: null };
    await Store.save('pedidos', { ...prev, ...extra, ...cierre, historial, estado: nuevo });
    const cur = Store.data.pedidos.find((x) => x.id === id);
    // Al entrar en producción se descuentan solas las remeras lisas del stock
    if (['produccion', 'listo', 'entregado'].includes(nuevo) && !cur.stock_descontado) await descontarStockPedido(cur, true);
    toast(`Pedido #${cur.numero || ''}: ${estadoLabel(nuevo)}${nuevo === 'produccion' ? ' · stock descontado' : ''}.`);
  }

  /* =========================================================
     RECIBOS: comprobante simple (no es factura) de lo que se cobró.
     Se arma desde un pedido o suelto, y queda guardado con su número.
     ========================================================= */
  const UNIDADES = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiún', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const CENTENAS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  function menosDeMil(n) {
    if (n === 100) return 'cien';
    const c = Math.floor(n / 100), r = n % 100;
    let s = CENTENAS[c];
    if (r) s += (s ? ' ' : '') + (r < 30 ? UNIDADES[r] : DECENAS[Math.floor(r / 10)] + (r % 10 ? ' y ' + UNIDADES[r % 10] : ''));
    return s;
  }
  /* 20500 → "veinte mil quinientos" (para "la suma de pesos …") */
  function enLetras(n) {
    n = Math.round(Math.abs(Number(n) || 0));
    if (!n) return 'cero';
    const mill = Math.floor(n / 1e6), miles = Math.floor((n % 1e6) / 1000), resto = n % 1000;
    const partes = [];
    if (mill) partes.push(mill === 1 ? 'un millón' : `${menosDeMil(mill)} millones`);
    if (miles) partes.push(miles === 1 ? 'mil' : `${menosDeMil(miles)} mil`);
    if (resto) partes.push(menosDeMil(resto));
    return partes.join(' ');
  }
  const recibosCfg = () => ({ ultimo: 0, lista: [], ...(Store.data.config.recibos || {}) });
  /* Renglones del recibo a partir de un pedido (cantidad, detalle, importe opcional) */
  function renglonesDe(p) {
    const out = [];
    (p.items || []).forEach((it) => {
      if (it.tipo === 'libre') { out.push({ cant: it.cantidad, det: textoLibre(it), imp: it.precio ? it.precio * it.cantidad : '', lista: listaLibre(it) * it.cantidad }); return; }
      if (it.tipo === 'dtf') {
        const uv = it.material === 'uv';
        if (it.modo === 'sueltas') (it.piezas || []).forEach((pz) => out.push({ cant: pz.cantidad || 1, det: pz.detalle ? `${uv ? 'Sticker DTF UV' : 'Estampa DTF'}: ${pz.detalle} (${num(pz.ancho, 1)} × ${num(pz.alto, 1)} cm)` : `${uv ? 'Sticker DTF UV' : 'Estampa DTF'} ${num(pz.ancho, 1)} × ${num(pz.alto, 1)} cm${pz.nombre ? ` (${pz.nombre})` : ''}`, imp: pz.precio ? pz.precio * (pz.cantidad || 1) : '', lista: (Number(pz.precio) || 0) * (pz.cantidad || 1) }));
        else {
          const v = Math.round((Number(it.precio_metro) || 0) * (Number(it.largo) || 0) / 100);
          out.push({ cant: 1, det: `Lienzo de ${uv ? 'stickers UV' : 'estampas DTF'} ${num(it.ancho, 1)} × ${num(it.largo, 1)} cm (${(it.layout || []).length} ${uv ? 'stickers' : 'estampas'})${(it.piezas || []).some((pz) => pz.detalle) ? `: ${it.piezas.filter((pz) => pz.detalle).map((pz) => pz.detalle).join(', ')}` : ''}`, imp: v || '', lista: v });
        }
        return;
      }
      const m = modeloDe(it.modelo_id);
      const zonas = (it.estampas || []).map((e) => `${e.zona.toLowerCase()} ${num(e.ancho, 0)}×${num(e.alto, 0)} cm`).join(', ');
      // Valor real de la remera: el guardado al cargar el pedido, o el del cotizador de hoy
      let unit = Number(it.lista) || 0;
      if (!unit && m) { try { unit = precioTalle(m, it.talle) + calcular(cotizador(), { modelo_id: m.id, prendas: 1, base: 0, diseno: false, estampas: it.estampas || [] }).estPorPrenda; } catch (e) { unit = 0; } }
      out.push({ cant: Number(it.cantidad) || 1, det: `${m ? m.nombre : 'Remera'} ${it.color} talle ${it.talle}${zonas ? ` estampada (${zonas})` : ''}`, imp: '', lista: Math.round(unit * (Number(it.cantidad) || 1)) });
    });
    return out;
  }

  /* Recibo con los colores de la marca: sirve de comprobante y de propaganda */
  async function pdfRecibo(r) {
    const P = r.tipo === 'presupuesto';   // mismo diseño para recibos y presupuestos
    const logo = await cargarLogo();
    const AZUL = [0.051, 0.31, 0.639], MARINO = [0.106, 0.165, 0.431], CELESTE = [0.91, 0.94, 0.99], BLANCO = [1, 1, 1], GRIS = [0.36, 0.39, 0.47];
    const x0 = 15, x1 = 195, items = [];
    const T = (s, x, y, ptz, bold = false, color = null) => items.push({ t: 'texto', s: String(s), x, y, pt: ptz, bold, color });
    const derecha = (s, x, y, ptz, bold = false, color = null) => T(s, x - anchoTexto(String(s), ptz, bold), y, ptz, bold, color);
    const centro = (s, y, ptz, bold = false, color = null) => T(s, 105 - anchoTexto(String(s), ptz, bold) / 2, y, ptz, bold, color);
    const linea = (y, gris = 0.75, w = 0.4) => items.push({ t: 'linea', x: x0, y, x2: x1, gris, w });
    const t = Store.data.config.tienda || {};
    const cfgT = window.TIENDA_CONFIG || {};
    const wa = waNegocio();   // un solo número: tienda/config.js
    const ig = String(t.instagram || cfgT.instagram || 'tuestampasf').replace(/^@/, '');
    const web = location.host || 'tuestampasf.llucaslebrand.workers.dev';
    // Banda azul de arriba con el logo
    items.push({ t: 'caja', x: 0, y: 0, w: 210, h: 42, color: MARINO });
    items.push({ t: 'caja', x: 0, y: 38, w: 210, h: 4, color: AZUL });
    if (logo) { items.push({ t: 'circulo', x: x0 + 14, y: 19, r: 14.5, color: BLANCO }); items.push({ t: 'logo', x: x0 + 4.2, y: 9.2, s: 19.6 }); }
    T('Tu Estampa SF', x0 + 34, 17, 20, true, BLANCO);
    T('Remeras personalizadas · Estampas DTF · Stickers', x0 + 34, 24, 10, false, [0.8, 0.86, 0.97]);
    T(`WhatsApp ${wa}   ·   Instagram @${ig}`, x0 + 34, 30.5, 9.5, true, BLANCO);
    derecha(P ? 'PRESUPUESTO' : 'RECIBO', x1, 16, 18, true, BLANCO);
    derecha(`N° ${String(r.numero).padStart(4, '0')}`, x1, 23, 11, true, BLANCO);
    derecha(`Fecha: ${fmtDate(r.fecha)}`, x1, 29, 10, false, [0.8, 0.86, 0.97]);
    let y = 54;
    if (P) {
      // Para quién es, hasta cuándo vale y el plazo de entrega
      T('Para', x0, y, 9, false, GRIS); T(r.cliente || '—', x0 + 22, y, 13, true, MARINO);
      y += 8;
      T(`Válido hasta el ${fmtDate(r.vence)}`, x0, y, 11, true);
      y += 6.5;
      T(`${r.plazo ? `Entrega: ${r.plazo}` : ''}${r.plazo && r.pedidoNumero ? '   ·   ' : ''}${r.pedidoNumero ? `Pedido #${r.pedidoNumero}` : ''}`, x0, y, 9.5, false, GRIS);
      items.push({ t: 'caja', x: x1 - 52, y: 47, w: 52, h: 20, color: CELESTE });
      derecha('Total', x1 - 4, 53, 9, false, GRIS);
      derecha(money(r.total), x1 - 4, 62, 17, true, AZUL);
    } else {
    // Quién paga y cuánto
    T('Recibí de', x0, y, 9, false, GRIS); T(r.cliente || '—', x0 + 22, y, 13, true, MARINO);
    y += 8;
    T('La suma de pesos', x0, y, 9, false, GRIS);
    const letras = enLetras(r.monto);
    T(letras.charAt(0).toUpperCase() + letras.slice(1), x0 + 33, y, 11, true);
    y += 6.5;
    T(`Forma de pago: ${r.forma}${r.pedido ? `   ·   Pedido #${r.pedidoNumero || ''}` : ''}`, x0, y, 9.5, false, GRIS);
    // Monto destacado
    items.push({ t: 'caja', x: x1 - 52, y: 47, w: 52, h: 20, color: CELESTE });
    derecha('Recibido', x1 - 4, 53, 9, false, GRIS);
    derecha(money(r.monto), x1 - 4, 62, 17, true, AZUL);
    }
    // Detalle
    y += 11;
    items.push({ t: 'caja', x: x0, y: y - 5, w: x1 - x0, h: 7.4, color: AZUL });
    // Con descuento: cada renglón a su valor real, y abajo el descuento con un porcentaje redondo
    const real = r.conDescuento === false ? 0 : realDe(r.renglones);
    const desc = real ? descuentoDe(real, r.total) : null;
    T('Cant.', x0 + 3, y, 9, true, BLANCO); T(P ? 'Detalle' : 'En concepto de', x0 + 19, y, 9, true, BLANCO); derecha(desc ? 'Valor' : 'Importe', x1 - 3, y, 9, true, BLANCO);
    if (P) derecha('Precio c/u', x1 - 36, y, 9, true, BLANCO);
    y += 8;
    r.renglones.forEach((l, i) => {
      let det = String(l.det);
      const max = x1 - x0 - (P ? 80 : 52);
      if (anchoTexto(det, 10, false) > max) { while (anchoTexto(det + '…', 10, false) > max) det = det.slice(0, -1); det += '…'; }
      if (i % 2) items.push({ t: 'caja', x: x0, y: y - 4.8, w: x1 - x0, h: 6.6, color: [0.965, 0.973, 0.988] });
      T(String(l.cant), x0 + 3, y, 10); T(det, x0 + 19, y, 10);
      const val = desc ? (Number(l.lista) || Number(l.imp)) : Number(l.imp);
      if (val > 0) derecha(money(val), x1 - 3, y, 10);
      if (P && val > 0 && Number(l.cant) > 1) derecha(money(Math.round(val / Number(l.cant))), x1 - 36, y, 10, false, GRIS);
      y += 6.6;
    });
    linea(y - 3.6, 0.8, 0.3);
    // Totales
    y += 4;
    const fila = (lbl, val, bold = false, ptz = 10, color = null) => { derecha(lbl, x1 - 44, y, ptz, bold, color); derecha(val, x1 - 3, y, ptz, bold, color); y += 6.5; };
    if (desc) {
      fila('Valor real', money(real));
      fila(`Descuento aprox. ${desc.pct}%`, `- ${money(desc.monto)}`, true, 10, [0.12, 0.48, 0.24]);
    }
    fila(desc ? 'Total con descuento' : (P ? 'Total' : 'Total del trabajo'), money(r.total), !!desc || P, P ? 12 : 10, P ? AZUL : null);
    if (P) {
      if (r.sena > 0) { fila('Seña para empezar', money(r.sena)); fila('Resto al retirar', money(Math.max(0, r.total - r.sena))); }
      if (r.nota) { y += 2; T(`Nota: ${r.nota}`, x0, y, 9, false, GRIS); y += 6; }
      y = Math.max(y + 12, 150);
      T('¡Gracias por consultarnos!', x0, y, 13, true, MARINO);
      T(`Precios válidos hasta el ${fmtDate(r.vence)}. Escribinos por WhatsApp para confirmar tu pedido.`, x0, y + 6.5, 9, false, GRIS);
      T('Documento no válido como factura.', x0, y + 12, 8, false, GRIS);
    } else {
    const antes = pagadoAntes(r.anterior, r.total, r.monto);
    const saldo = Math.max(0, (Number(r.total) || 0) - antes - (Number(r.monto) || 0));
    if (antes > 0) fila('Pagado antes', money(antes));
    fila('Recibido en este recibo', money(r.monto), true, 11, AZUL);
    fila(saldo > 0 ? 'Saldo pendiente' : 'Saldo', saldo > 0 ? money(saldo) : 'Pagado', true, 10, saldo > 0 ? [0.7, 0.15, 0.12] : [0.12, 0.48, 0.24]);
    if (r.nota) { y += 2; T(`Nota: ${r.nota}`, x0, y, 9, false, GRIS); y += 6; }
    // Firma
    y = Math.max(y + 14, 150);
    items.push({ t: 'linea', x: x1 - 70, y, x2: x1, gris: 0.45, w: 0.4 });
    T('Firma y aclaración', x1 - 57, y + 5, 9, false, GRIS);
    T('¡Gracias por tu compra!', x0, y - 2, 13, true, MARINO);
    T('Documento no válido como factura.', x0, y + 5, 8, false, GRIS);
    }
    // Banda de abajo: contacto y lo que hacemos (sirve de propaganda)
    items.push({ t: 'caja', x: 0, y: 262, w: 210, h: 35, color: MARINO });
    items.push({ t: 'caja', x: 0, y: 262, w: 210, h: 2.5, color: AZUL });
    centro('¿Necesitás remeras, buzos o stickers con tu diseño?', 274, 12, true, BLANCO);
    centro('Diseñalo online y mirá cómo queda antes de pedirlo', 281, 10, false, [0.8, 0.86, 0.97]);
    centro(`${web}   ·   WhatsApp ${wa}   ·   @${ig}`, 289, 9.5, true, BLANCO);
    return pdfEtiquetas([items], logo);
  }

  /* Ventana para armar el recibo (de un pedido o suelto) */
  function reciboForm(pedidoId = null) {
    const p = pedidoId ? Store.data.pedidos.find((x) => x.id === pedidoId) : null;
    const c = p ? cuentaPedido(p) : null;
    const anteriores = p ? (p.historial || []).filter((h) => h.tipo === 'recibo').reduce((a, h) => a + (Number(h.monto) || 0), 0) : 0;
    const renglones = p ? renglonesDe(p) : [{ cant: 1, det: '', imp: '' }];
    const hoy = new Date().toISOString().slice(0, 10);
    // Por defecto: lo que falta recibir según los pagos cargados (o el total)
    const montoSug = p ? Math.max(0, (c.cobrado || 0) - anteriores) || c.saldo || c.total : '';
    openModal(p ? `Recibo · pedido #${p.numero || '–'}` : 'Recibo suelto', `
      <form id="rf" class="form-grid">
        <label class="field"><span class="field-label">Recibí de</span><input type="text" id="rf-cli" maxlength="80" value="${esc(p ? p.cliente : '')}" required></label>
        <label class="field"><span class="field-label">Fecha</span><input type="date" id="rf-fecha" value="${hoy}"></label>
        <label class="field"><span class="field-label">WhatsApp del cliente (para mandárselo)</span><input type="tel" id="rf-tel" maxlength="30" placeholder="342 4123456" value="${esc(p ? p.telefono || '' : '')}"></label>
        <div class="field full"><span class="field-label">En concepto de</span><div id="rf-lin"></div><button type="button" class="panel-btn" id="rf-add">＋ Agregar renglón</button></div>
        <label class="field"><span class="field-label">Total del trabajo ($)</span><input type="number" id="rf-total" min="0" step="1" value="${p ? Math.round(p.total) : ''}"></label>
        <label class="field"><span class="field-label">Monto que recibís ahora ($)</span><input type="number" id="rf-monto" min="1" step="1" value="${montoSug || ''}" required></label>
        <label class="field"><span class="field-label">Mostrar descuento al cliente</span><select id="rf-desc"><option value="1">Sí: valor real, descuento ≈ % y total</option><option value="0">No: solo el total</option></select></label>
        <label class="field"><span class="field-label">Forma de pago</span><select id="rf-forma"><option>Efectivo</option><option>Transferencia</option><option>Mercado Pago</option><option>Otro</option></select></label>
        <label class="field"><span class="field-label">Nota (opcional)</span><input type="text" id="rf-nota" maxlength="120" placeholder="Ej.: seña del pedido"></label>
        <p class="field-help full" id="rf-res"></p>
      </form>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cancelar</button><button type="button" class="download" id="rf-ok">🧾 Emitir recibo</button></div>`, (body) => {
      const lin = $('#rf-lin', body);
      const draw = () => {
        lin.innerHTML = renglones.map((l, i) => `<div class="stamp-row rf-row" data-i="${i}">
          <label>Cant.<input type="number" data-k="cant" min="1" value="${l.cant}"></label>
          <label>Detalle<input type="text" data-k="det" maxlength="90" value="${esc(l.det)}" placeholder="Ej.: 10 stickers DTF 8×8 cm"></label>
          <label>Valor real ($)<input type="number" data-k="lista" min="0" value="${l.lista || ''}" placeholder="opcional"></label>
          <label>Importe ($, opcional)<input type="number" data-k="imp" min="0" value="${l.imp}"></label>
          <button type="button" class="icon-btn danger" aria-label="Quitar renglón">✕</button></div>`).join('');
        $$('.rf-row', lin).forEach((r) => {
          const i = Number(r.dataset.i);
          $$('[data-k]', r).forEach((inp) => inp.addEventListener('input', () => { renglones[i][inp.dataset.k] = inp.value; resumen(); }));
          r.querySelector('button').addEventListener('click', () => { renglones.splice(i, 1); if (!renglones.length) renglones.push({ cant: 1, det: '', imp: '' }); draw(); });
        });
        resumen();
      };
      const totalCalc = () => {
        const suma = renglones.reduce((a, l) => a + (Number(l.imp) || 0), 0);
        return Number($('#rf-total', body).value) || suma;
      };
      function resumen() {
        const suma = renglones.reduce((a, l) => a + (Number(l.imp) || 0), 0);
        if (suma && !p && !$('#rf-total', body).dataset.tocado) $('#rf-total', body).value = suma;
        const tot = totalCalc(), m = Number($('#rf-monto', body).value) || 0;
        const antes = pagadoAntes(anteriores, tot, m);
        const saldo = Math.max(0, tot - antes - m);
        const d = $('#rf-desc', body).value === '1' ? descuentoDe(realDe(renglones), tot) : null;
        $('#rf-res', body).innerHTML = (d ? `El recibo muestra: valor real <b>${money(realDe(renglones))}</b> · descuento ≈ ${d.pct}% (−${money(d.monto)}) · total <b>${money(tot)}</b>.<br>` : '') + (m ? `Recibo por <b>${money(m)}</b> (${enLetras(m)} pesos)${antes ? ` · pagado antes ${money(antes)}` : ''} · ${saldo ? `queda un saldo de <b>${money(saldo)}</b>` : '<b>queda todo pagado</b>'}.${anteriores > antes ? `<br>⚠ Este pedido ya tiene recibos por ${money(anteriores)}. Si es para volver a mandar uno, usá <b>🧾 Recibos → Ver</b> en lugar de emitir otro.` : ''}` : '');
      }
      $('#rf-desc', body).addEventListener('change', resumen);
      $('#rf-total', body).addEventListener('input', (e) => { e.target.dataset.tocado = '1'; resumen(); });
      $('#rf-monto', body).addEventListener('input', resumen);
      $('#rf-add', body).addEventListener('click', () => { renglones.push({ cant: 1, det: '', imp: '', lista: '' }); draw(); });
      draw();
      $('#rf-ok', body).addEventListener('click', async () => {
        const cliente = $('#rf-cli', body).value.trim();
        const monto = Math.round(Number($('#rf-monto', body).value) || 0);
        const lineas = renglones.filter((l) => String(l.det).trim()).map((l) => ({ cant: Math.max(1, Math.round(Number(l.cant) || 1)), det: String(l.det).trim(), imp: Number(l.imp) || 0, lista: Math.round(Number(l.lista) || 0) }));
        if (!cliente) { toast('Escribí a quién le hacés el recibo.', true); return; }
        if (!lineas.length) { toast('Agregá al menos un renglón con el detalle.', true); return; }
        if (monto <= 0) { toast('Escribí el monto que recibís.', true); return; }
        const total = totalCalc() || monto;
        const cfg = recibosCfg();
        const r = {
          numero: (cfg.ultimo || 0) + 1, fecha: new Date(`${$('#rf-fecha', body).value || hoy}T12:00:00`).toISOString(),
          cliente, renglones: lineas, total, anterior: pagadoAntes(anteriores, total, monto), conDescuento: $('#rf-desc', body).value === '1', monto, saldo: Math.max(0, total - pagadoAntes(anteriores, total, monto) - monto),
          forma: $('#rf-forma', body).value, nota: $('#rf-nota', body).value.trim(),
          pedido: p ? p.id : null, pedidoNumero: p ? p.numero : null, telefono: $('#rf-tel', body).value.trim(),
        };
        const btn = $('#rf-ok', body);
        btn.disabled = true; btn.textContent = 'Emitiendo…';
        try {
          await Store.setConfig('recibos', { ultimo: r.numero, lista: [r, ...(cfg.lista || [])].slice(0, 1000) });
          if (p) await Store.save('pedidos', { ...p, historial: [...(p.historial || []), { tipo: 'recibo', numero: r.numero, fecha: r.fecha, monto }] });
          closeModal();
          await entregarRecibo(r);
          refresh();
        } catch (err) {
          toast('No se pudo emitir: ' + (err.message || err), true);
          btn.disabled = false; btn.textContent = '🧾 Emitir recibo';
        }
      });
    });
  }
  /* Descarga, comparte (celular) o manda por WhatsApp un recibo ya emitido */
  async function entregarRecibo(r) {
    const P = r.tipo === 'presupuesto', nro = String(r.numero).padStart(4, '0');
    const blob = await pdfRecibo(r);
    const nombre = `${P ? 'presupuesto' : 'recibo'}-${nro}-${(r.cliente || '').replace(/[^\w]+/g, '-').slice(0, 30)}.pdf`;
    const archivo = new File([blob], nombre, { type: 'application/pdf' });
    const texto = P
      ? `¡Hola ${r.cliente}! Te paso el presupuesto N° ${nro} por ${money(r.total)}, válido hasta el ${fmtDate(r.vence)}.${r.sena ? ` Para empezar se deja una seña de ${money(r.sena)}.` : ''}\nCualquier duda escribime. Gracias por consultar a Tu Estampa SF.`
      : `¡Hola ${r.cliente}! Te paso el recibo N° ${nro} por ${money(r.monto)}${r.saldo ? `. Queda un saldo de ${money(r.saldo)}` : '. ¡Quedó todo pagado!'}\nGracias por elegir Tu Estampa SF.`;
    const wa = r.telefono ? waLink(r.telefono, texto) : null;
    openModal(`${P ? 'Presupuesto' : 'Recibo'} N° ${nro}`, `
      <p>${P ? `Presupuesto para <b>${esc(r.cliente)}</b> por <b>${money(r.total)}</b> · válido hasta el ${fmtDate(r.vence)}` : `Recibo para <b>${esc(r.cliente)}</b> por <b>${money(r.monto)}</b>${r.saldo ? ` · saldo ${money(r.saldo)}` : ' · todo pagado'}`}.</p>
      <div class="row-actions" style="justify-content:flex-start">
        <button type="button" class="download" id="rc-pdf">↓ Descargar PDF</button>
        ${navigator.canShare && navigator.canShare({ files: [archivo] }) ? '<button type="button" class="panel-btn primary" id="rc-share">Compartir (WhatsApp, mail…)</button>' : ''}
        ${wa ? '<button type="button" class="panel-btn" id="rc-wa">Abrir su chat de WhatsApp</button>' : ''}
      </div>
      <p class="field-help">En el celular, <b>«Compartir»</b> te deja elegir WhatsApp y mandar el PDF directo al cliente. En la PC, descargá el PDF, tocá «Abrir su chat de WhatsApp» y adjuntalo ahí.</p>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Listo</button></div>`, (body) => {
      $('#rc-pdf', body).addEventListener('click', () => downloadBlob(blob, nombre));
      const sh = $('#rc-share', body);
      if (sh) sh.addEventListener('click', async () => { try { await navigator.share({ files: [archivo], title: `${P ? 'Presupuesto' : 'Recibo'} ${nro}`, text: texto }); } catch (e) { /* cancelado */ } });
      const w = $('#rc-wa', body);
      if (w) w.addEventListener('click', () => window.open(wa, '_blank', 'noopener'));
    });
  }
  /* ---------- Presupuestos (mismo diseño que el recibo) ---------- */
  const presupuestosCfg = () => Store.data.config.presupuestos || { ultimo: 0, lista: [] };
  function presupuestoForm(pedidoId = null, pre = null) {
    const p = pedidoId ? Store.data.pedidos.find((x) => x.id === pedidoId) : null;
    // Renglones con precio: el acordado si lo hay, si no el valor del cotizador (o los que vienen del precio rápido)
    const renglones = p ? renglonesDe(p).map((l) => ({ ...l, imp: Number(l.imp) || Number(l.lista) || '' })) : pre && pre.renglones ? pre.renglones.map((l) => ({ ...l })) : [{ cant: 1, det: '', imp: '', lista: '' }];
    const hoy = new Date().toISOString().slice(0, 10);
    const vence = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    openModal(p ? `Presupuesto · pedido #${p.numero || '–'}` : 'Presupuesto', `
      <form id="qf" class="form-grid">
        <label class="field"><span class="field-label">Para</span><input type="text" id="qf-cli" maxlength="80" value="${esc(p ? p.cliente : '')}" required></label>
        <label class="field"><span class="field-label">WhatsApp del cliente (para mandárselo)</span><input type="tel" id="qf-tel" maxlength="30" placeholder="342 4123456" value="${esc(p ? p.telefono || '' : '')}"></label>
        <label class="field"><span class="field-label">Fecha</span><input type="date" id="qf-fecha" value="${hoy}"></label>
        <label class="field"><span class="field-label">Válido hasta</span><input type="date" id="qf-vence" value="${vence}"></label>
        <div class="field full"><span class="field-label">Detalle</span><div id="qf-lin"></div><button type="button" class="panel-btn" id="qf-add">＋ Agregar renglón</button></div>
        <label class="field"><span class="field-label">Total ($) · suma de los renglones, podés cambiarlo</span><input type="number" id="qf-total" min="0" step="1" value="${p ? Math.round(p.total) || '' : ''}"></label>
        <label class="field"><span class="field-label">Seña para empezar ($, opcional)</span><input type="number" id="qf-sena" min="0" step="1" value="${p && p.sena ? Math.round(p.sena) : ''}"></label>
        <label class="field"><span class="field-label">Plazo de entrega</span><input type="text" id="qf-plazo" maxlength="60" value="3 a 5 días hábiles"></label>
        <label class="field"><span class="field-label">Mostrar descuento</span><select id="qf-desc"><option value="1">Sí, si el total es menor al valor real</option><option value="0">No: solo el total</option></select></label>
        <label class="field full"><span class="field-label">Nota (opcional)</span><input type="text" id="qf-nota" maxlength="120" placeholder="Ej.: precio por cantidad, incluye diseño"></label>
        <p class="field-help full" id="qf-res"></p>
      </form>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cancelar</button><button type="button" class="download" id="qf-ok">📄 Hacer presupuesto</button></div>`, (body) => {
      const lin = $('#qf-lin', body), totInp = $('#qf-total', body);
      let tocado = !!(p && p.total);
      const suma = () => renglones.reduce((a, l) => a + (Number(l.imp) || 0), 0);
      const resumen = () => {
        if (!tocado) totInp.value = suma() || '';
        const tot = Number(totInp.value) || 0;
        const d = $('#qf-desc', body).value === '1' ? descuentoDe(realDe(renglones), tot) : null;
        $('#qf-res', body).innerHTML = tot ? `Presupuesto por <b>${money(tot)}</b>${d ? ` · muestra valor real ${money(realDe(renglones))} y descuento ≈ ${d.pct}%` : ''}${Number($('#qf-sena', body).value) ? ` · seña ${money(Number($('#qf-sena', body).value))}` : ''}.` : '';
      };
      const draw = () => {
        lin.innerHTML = renglones.map((l, i) => `<div class="stamp-row rf-row" data-i="${i}">
          <label>Cant.<input type="number" data-k="cant" min="1" value="${l.cant}"></label>
          <label>Detalle<input type="text" data-k="det" maxlength="90" value="${esc(l.det)}" placeholder="Ej.: 10 stickers UV 7×7 cm"></label>
          <label>Importe del renglón ($)<input type="number" data-k="imp" min="0" value="${l.imp}"></label>
          <button type="button" class="icon-btn danger" aria-label="Quitar renglón">✕</button></div>`).join('');
        $$('.rf-row', lin).forEach((r) => {
          const i = Number(r.dataset.i);
          $$('[data-k]', r).forEach((inp) => inp.addEventListener('input', () => {
            renglones[i][inp.dataset.k] = inp.value;
            if (inp.dataset.k === 'imp') renglones[i].lista = Math.max(Number(renglones[i].lista) || 0, Number(inp.value) || 0);
            resumen();
          }));
          r.querySelector('button').addEventListener('click', () => { renglones.splice(i, 1); if (!renglones.length) renglones.push({ cant: 1, det: '', imp: '', lista: '' }); draw(); });
        });
        resumen();
      };
      totInp.addEventListener('input', () => { tocado = totInp.value !== ''; resumen(); });
      $('#qf-sena', body).addEventListener('input', resumen);
      $('#qf-desc', body).addEventListener('change', resumen);
      $('#qf-add', body).addEventListener('click', () => { renglones.push({ cant: 1, det: '', imp: '', lista: '' }); draw(); });
      draw();
      $('#qf-ok', body).addEventListener('click', async () => {
        const cliente = $('#qf-cli', body).value.trim();
        const lineas = renglones.filter((l) => String(l.det).trim()).map((l) => ({ cant: Math.max(1, Math.round(Number(l.cant) || 1)), det: String(l.det).trim(), imp: Math.round(Number(l.imp) || 0), lista: Math.round(Number(l.lista) || 0) }));
        const total = Math.round(Number(totInp.value) || 0) || lineas.reduce((a, l) => a + l.imp, 0);
        if (!cliente) { toast('Escribí para quién es el presupuesto.', true); return; }
        if (!lineas.length) { toast('Agregá al menos un renglón con el detalle.', true); return; }
        if (total <= 0) { toast('Poné los importes o el total.', true); return; }
        const cfg = presupuestosCfg();
        const q = {
          tipo: 'presupuesto', numero: (cfg.ultimo || 0) + 1,
          fecha: new Date(`${$('#qf-fecha', body).value || hoy}T12:00:00`).toISOString(),
          vence: new Date(`${$('#qf-vence', body).value || vence}T12:00:00`).toISOString(),
          cliente, telefono: $('#qf-tel', body).value.trim(), renglones: lineas, total,
          sena: Math.round(Number($('#qf-sena', body).value) || 0), plazo: $('#qf-plazo', body).value.trim(),
          conDescuento: $('#qf-desc', body).value === '1', nota: $('#qf-nota', body).value.trim(),
          pedido: p ? p.id : null, pedidoNumero: p ? p.numero : null,
        };
        const btn = $('#qf-ok', body);
        btn.disabled = true; btn.textContent = 'Armando…';
        try {
          await Store.setConfig('presupuestos', { ultimo: q.numero, lista: [q, ...(cfg.lista || [])].slice(0, 1000) });
          closeModal();
          await entregarRecibo(q);
        } catch (err) {
          toast('No se pudo hacer: ' + (err.message || err), true);
          btn.disabled = false; btn.textContent = '📄 Hacer presupuesto';
        }
      });
    });
  }
  function listaPresupuestos() {
    const lista = presupuestosCfg().lista || [];
    openModal('Presupuestos', `${lista.length ? `
      <div class="table-wrap"><table class="tbl"><thead><tr><th>N°</th><th>Fecha</th><th>Cliente</th><th class="num">Total</th><th></th></tr></thead><tbody>
      ${lista.slice(0, 200).map((q, i) => `<tr><td>${String(q.numero).padStart(4, '0')}</td><td>${fmtDate(q.fecha)}</td><td>${esc(q.cliente)}${q.pedidoNumero ? ` <small class="field-help">· pedido #${q.pedidoNumero}</small>` : ''}</td><td class="num">${money(q.total)}</td><td class="rl-acc"><button type="button" class="panel-btn" data-q="${i}">Ver</button> <button type="button" class="icon-btn danger" data-qx="${i}" aria-label="Borrar presupuesto ${String(q.numero).padStart(4, '0')}" title="Borrar">✕</button></td></tr>`).join('')}
      </tbody></table></div>` : '<p class="empty">Todavía no hiciste presupuestos.</p>'}
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cerrar</button><button type="button" class="download" id="ql-nuevo">＋ Presupuesto nuevo</button></div>`, (body) => {
      $$('[data-q]', body).forEach((b) => b.addEventListener('click', () => entregarRecibo(lista[Number(b.dataset.q)])));
      $$('[data-qx]', body).forEach((b) => b.addEventListener('click', async () => {
        const q = lista[Number(b.dataset.qx)];
        if (!confirm(`¿Borrar el presupuesto N° ${String(q.numero).padStart(4, '0')} de ${q.cliente}?`)) return;
        const cfg = presupuestosCfg();
        try { await Store.setConfig('presupuestos', { ...cfg, lista: (cfg.lista || []).filter((x) => !(x.numero === q.numero && x.fecha === q.fecha)) }); listaPresupuestos(); }
        catch (err) { toast('No se pudo borrar: ' + (err.message || err), true); }
      }));
      $('#ql-nuevo', body).addEventListener('click', () => presupuestoForm());
    });
  }

  /* Lista de recibos emitidos (para volver a bajarlos) */
  // "Pagado antes" nunca puede superar lo que falta del total (p. ej. si se emitió el mismo recibo varias veces)
  const pagadoAntes = (anteriores, total, monto) => Math.min(Math.max(0, Number(anteriores) || 0), Math.max(0, (Number(total) || 0) - (Number(monto) || 0)));
  function listaRecibos() {
    const lista = recibosCfg().lista || [];
    openModal('Recibos emitidos', lista.length ? `
      <div class="table-wrap"><table class="tbl"><thead><tr><th>N°</th><th>Fecha</th><th>Cliente</th><th class="num">Monto</th><th></th></tr></thead><tbody>
      ${lista.slice(0, 200).map((r, i) => `<tr><td>${String(r.numero).padStart(4, '0')}</td><td>${fmtDate(r.fecha)}</td><td>${esc(r.cliente)}${r.pedidoNumero ? ` <small class="field-help">· pedido #${r.pedidoNumero}</small>` : ''}</td><td class="num">${money(r.monto)}</td><td class="rl-acc"><button type="button" class="panel-btn" data-r="${i}">Ver</button> <button type="button" class="icon-btn danger" data-anular="${i}" aria-label="Anular recibo ${String(r.numero).padStart(4, '0')}" title="Anular (borrar) este recibo">✕</button></td></tr>`).join('')}
      </tbody></table></div>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cerrar</button><button type="button" class="download" id="rl-nuevo">＋ Recibo suelto</button></div>` : `<p class="empty">Todavía no emitiste recibos.</p>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cerrar</button><button type="button" class="download" id="rl-nuevo">＋ Recibo suelto</button></div>`, (body) => {
      $$('[data-r]', body).forEach((b) => b.addEventListener('click', () => entregarRecibo(lista[Number(b.dataset.r)])));
      // Anular: lo saca de la lista y deja de contar como pago anterior del pedido (no toca los pagos cargados)
      $$('[data-anular]', body).forEach((b) => b.addEventListener('click', async () => {
        const r = lista[Number(b.dataset.anular)];
        if (!confirm(`¿Anular el recibo N° ${String(r.numero).padStart(4, '0')} de ${r.cliente} por ${money(r.monto)}?\nLos pagos cargados en el pedido no cambian.`)) return;
        try {
          const cfg = recibosCfg();
          await Store.setConfig('recibos', { ...cfg, lista: (cfg.lista || []).filter((x) => !(x.numero === r.numero && x.fecha === r.fecha)) });
          const p = r.pedido && Store.data.pedidos.find((x) => x.id === r.pedido);
          if (p) {
            let quitado = false;
            const historial = (p.historial || []).filter((h) => { if (!quitado && h.tipo === 'recibo' && h.numero === r.numero) { quitado = true; return false; } return true; });
            await Store.save('pedidos', { ...p, historial });
          }
          toast(`Recibo N° ${String(r.numero).padStart(4, '0')} anulado.`);
          listaRecibos();
        } catch (err) { toast('No se pudo anular: ' + (err.message || err), true); }
      }));
      $('#rl-nuevo', body).addEventListener('click', () => reciboForm());
    });
  }

  async function pedidoDetalle(id) {
    const p = Store.data.pedidos.find((x) => x.id === id);
    if (!p) return;
    openModal(`Pedido #${p.numero || '–'} · ${p.cliente}`, `
      <p><span class="badge st-${p.estado}">${estadoLabel(p.estado)}</span> · ${fmtDateTime(p.fecha)} · ${p.origen === 'tienda' ? 'Tienda online' : 'Cargado en el panel'}</p>
      <ul class="order-items">${itemsResumen(p).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${(() => {
        const v = vendDe(p), lista = vendedores().filter((s) => s.activo !== false || (v && s.codigo === v.codigo));
        if (!lista.length && !v) return '';
        return `<div class="vend-row"><span>Vendedor</span>
          <select id="pd-vend" aria-label="Vendedor"><option value="">Ninguno</option>${lista.map((s) => `<option value="${s.codigo}" ${v && v.codigo === s.codigo ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('')}${v && !lista.some((s) => s.codigo === v.codigo) ? `<option value="${v.codigo}" selected>${esc(v.nombre)}</option>` : ''}</select>
          <select id="pd-nivel" aria-label="Tipo de venta" ${v ? '' : 'hidden'}>${Object.entries(NIVELES).map(([k, l]) => `<option value="${k}" ${v && v.nivel === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
          ${v ? `<b>Comisión ${money(comisionDe(p))}</b><small>(${num(v.pct, 1)} %${v.pagada ? ` · pagada el ${fmtDate(v.pagada)}` : ''})</small>` : ''}</div>`;
      })()}
      ${(() => {
        if (p.stock_descontado || ['entregado', 'cancelado'].includes(p.estado)) return '';
        const sinStock = faltantes().filter((r) => r.faltan > 0 && r.pedidos.includes(p));
        return sinStock.length ? `<p class="sena-line">⚠ No hay stock suficiente de: ${sinStock.map((r) => `<b>${esc(r.color)} T${esc(r.talle)}</b> (faltan ${r.faltan})`).join(', ')}. <a href="#reponer" data-close>Ver lista para reponer</a></p>` : '';
      })()}
      <p><b>Total: ${money(p.total)}</b>${p.telefono ? ` · WhatsApp: ${esc(p.telefono)}` : ''}</p>
      ${p.pago && p.pago.proveedor === 'mercadopago' ? `<p class="sena-line is-ok">✓ Pagado con <b>Mercado Pago</b>: ${money(p.pago.monto)}${p.pago.recargo ? ` (incluye ${money(p.pago.recargo)} de costo de Mercado Pago)` : ''}${p.pago.metodo ? ` · ${esc(p.pago.metodo)}` : ''} el ${fmtDateTime(p.pago.fecha)} · operación ${esc(p.pago.id)}</p>` : ''}
      ${sinSena(p) && !['entregado', 'cancelado'].includes(p.estado) ? `<p class="sena-line">Se hace <b>sin seña</b>: paga todo junto (${money(cuentaPedido(p).saldo)}).</p>` : ''}
      ${p.sena && !p.sena_pagada && !sinSena(p) ? `<p class="sena-line">⏳ Seña pendiente: <b>${money(p.sena)}</b>${p.estado === 'sena' ? ` · Se borra el ${fmtDate(venceEl(p))} si no paga` : ''}</p>` : ''}
      ${(() => {
        const c = cuentaPedido(p);
        return `<section class="cobros" aria-label="Pagos del pedido">
          <div class="cobros-sum"><div><small>Total</small><b>${money(c.total)}</b></div><div><small>Cobrado</small><b>${money(c.cobrado)}</b></div><div class="${c.saldo ? 'is-debe' : 'is-ok'}"><small>${c.saldo ? 'Falta cobrar' : 'Pagado'}</small><b>${c.saldo ? money(c.saldo) : '✓'}</b></div></div>
          ${c.sena || cobrosDe(p).length ? `<ul class="cobros-list">
            ${c.sena ? `<li><span>${p.pago && p.pago.fecha ? fmtDate(p.pago.fecha) : ''}</span><span>Seña${p.pago && p.pago.proveedor === 'mercadopago' ? ' (Mercado Pago)' : ''}</span><b>${money(c.sena)}</b>${p.pago && p.pago.proveedor === 'mercadopago' ? '<i></i>' : '<button type="button" class="icon-btn danger" id="pd-nosena" aria-label="No cobré esta seña" title="No cobré esta seña">✕</button>'}</li>` : ''}
            ${cobrosDe(p).map((x) => `<li><span>${fmtDate(x.fecha)}</span><span>${esc(x.nota || 'Pago')}</span><b>${money(x.monto)}</b><button type="button" class="icon-btn danger" data-cobro="${x.id}" aria-label="Borrar este pago">✕</button></li>`).join('')}
          </ul>` : ''}
          ${p.estado !== 'cancelado' ? `<form class="cobro-form" id="pd-cobro" ${c.saldo ? '' : 'hidden'}>
            <label>Monto $<input type="number" id="pc-monto" min="1" step="1" value="${c.saldo || ''}" required></label>
            <label>Quién pagó o cómo <input type="text" id="pc-nota" maxlength="80" placeholder="Ej.: María, transferencia"></label>
            <button type="submit" class="panel-btn primary">＋ Registrar pago</button>
          </form>` : ''}
        </section>`;
      })()}
      ${p.estado !== 'cancelado' ? `<ol class="flujo" aria-label="Recorrido del pedido">${FLUJO.map(([k, l], i) => {
        const pos = p.estado === 'nuevo' || p.estado === 'confirmado' ? 0.5 : FLUJO.findIndex(([kk]) => kk === p.estado);
        const h = (p.historial || []).slice().reverse().find((x) => x.estado === k);
        const f = h ? new Date(h.fecha) : (k === 'sena' && p.origen === 'tienda' ? new Date(p.fecha) : null);
        return `<li class="${i < pos ? 'is-done' : ''} ${i === pos ? 'is-now' : ''}">${l}${f && i <= pos ? `<small>${f.getDate()}/${f.getMonth() + 1}</small>` : ''}</li>`;
      }).join('')}</ol>` : ''}
      ${siguientePaso(p) ? `<button type="button" class="download" id="pd-next">${siguientePaso(p).label}</button>` : ''}
      ${p.estado === 'sena' && !p.sena_pagada ? '<button type="button" class="panel-btn" id="pd-sinsena">▶ Producir sin seña (paga todo después)</button>' : ''}
      ${(p.items || []).some((x) => x.tipo === 'dtf') ? '<button type="button" class="panel-btn" id="pd-lienzo">▦ Abrir en «Armar lienzo» para imprimir</button>' : ''}
      ${p.notas ? `<p class="panel-note">${esc(p.notas)}</p>` : ''}
      <div class="field"><span class="field-label">Imágenes</span><div class="thumbs" id="pd-imgs">${(p.imagenes || []).length ? 'Cargando…' : '<span class="field-help">Sin imágenes.</span>'}</div></div>
      <label class="field"><span class="field-label">Cambiar estado a mano</span><select id="pd-estado">${ESTADOS.map(([k, l]) => `<option value="${k}" ${k === p.estado ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="field-help">${p.stock_descontado ? '✓ El stock de este pedido ya se descontó.' : 'El stock se descuenta solo cuando el pedido pasa a producción.'}</p>
      <div class="row-actions">
        <button type="button" class="panel-btn danger-btn" id="pd-del">Eliminar</button>
        <button type="button" class="panel-btn" id="pd-edit">✎ Editar pedido e importe</button>
        <button type="button" class="panel-btn" id="pd-presu">📄 Presupuesto</button>
        ${p.estado === 'entregado' || lienzosDesfasados(p) ? '<button type="button" class="panel-btn" id="pd-recosto" title="Vuelve a calcular el costo de remeras y film con los valores de hoy de Modelos y Cotizador">↻ Recalcular costo</button>' : ''}
        <button type="button" class="panel-btn" id="pd-recibo">🧾 Recibo</button>
        ${p.telefono ? '<button type="button" class="panel-btn" id="pd-wa">WhatsApp</button>' : ''}
        ${!p.stock_descontado && ['produccion', 'listo', 'entregado'].includes(p.estado) ? '<button type="button" class="panel-btn" id="pd-stock">Descontar stock</button>' : ''}
        <button type="button" class="download" data-close>Listo</button>
      </div>`, async (body) => {
      $('#pd-estado', body).addEventListener('change', async (e) => {
        await cambiarEstado(id, e.target.value);
        refresh();
        pedidoDetalle(id);
      });
      $('#pd-edit', body).addEventListener('click', () => pedidoForm({}, id));
      $('#pd-recibo', body).addEventListener('click', () => reciboForm(id));
      $('#pd-presu', body).addEventListener('click', () => presupuestoForm(id));
      const rc = $('#pd-recosto', body);
      if (rc) rc.addEventListener('click', async () => {
        const cur = Store.data.pedidos.find((x) => x.id === id);
        // Los lienzos se vuelven a acomodar con el ancho actual del Cotizador
        const items = (cur.items || []).map((it) => (it.tipo === 'dtf' && Number(it.ancho) !== anchoLienzo(it) ? reacomodarLienzo({ ...it, ancho: anchoLienzo(it) }) : it));
        const antes = costoPedido(cur), nuevo = costoPedido({ ...cur, items, costo: null });
        if (!confirm(`Costo guardado: ${money(antes.total)} (remeras ${money(antes.remeras)} · film ${money(antes.dtf)}).\nCon los valores de hoy: ${money(nuevo.total)} (remeras ${money(nuevo.remeras)} · film ${money(nuevo.dtf)}).\n\n¿Guardar el costo nuevo?`)) return;
        try { await Store.save('pedidos', { ...cur, items, costo: cur.estado === 'entregado' ? nuevo : cur.costo || null }); toast(`Costo actualizado: ${money(nuevo.total)}.`); refresh(); pedidoDetalle(id); }
        catch (err) { toast('No se pudo guardar: ' + (err.message || err), true); }
      });
      // Vendedor del pedido
      const pv = $('#pd-vend', body), pn = $('#pd-nivel', body);
      const cambioVend = async () => { await asignarVendedor(id, pv.value, pn ? pn.value : 'venta'); refresh(); pedidoDetalle(id); };
      if (pv) pv.addEventListener('change', cambioVend);
      if (pn) pn.addEventListener('change', cambioVend);
      // Pagos parciales
      const fc = $('#pd-cobro', body);
      if (fc) fc.addEventListener('submit', async (e) => {
        e.preventDefault();
        const monto = Math.round(Number($('#pc-monto', body).value) || 0);
        if (monto <= 0) { toast('Escribí el monto que te pagaron.', true); return; }
        await registrarCobro(id, monto, $('#pc-nota', body).value.trim());
        const c = cuentaPedido(Store.data.pedidos.find((x) => x.id === id));
        toast(c.saldo ? `Pago de ${money(monto)} registrado. Falta cobrar ${money(c.saldo)}.` : `Pago registrado. ¡El pedido está pagado completo!`);
        refresh();
        pedidoDetalle(id);
      });
      $$('[data-cobro]', body).forEach((b) => b.addEventListener('click', async () => {
        if (!confirm('¿Borrar este pago?')) return;
        await borrarCobro(id, b.dataset.cobro);
        refresh();
        pedidoDetalle(id);
      }));
      const lz = $('#pd-lienzo', body);
      if (lz) lz.addEventListener('click', () => { closeModal(); abrirLienzoPedido(Store.data.pedidos.find((x) => x.id === id)); });
      // Producir sin cobrar la seña: el saldo queda por el total y se cobra todo junto después
      const ss = $('#pd-sinsena', body);
      if (ss) ss.addEventListener('click', async () => {
        ss.disabled = true;
        await cambiarEstado(id, 'produccion', { sena_pagada: false, historial: marcaSinSena(Store.data.pedidos.find((x) => x.id === id)) });
        refresh();
        pedidoDetalle(id);
      });
      // Corregir una seña marcada como cobrada que en realidad no se cobró
      const ns = $('#pd-nosena', body);
      if (ns) ns.addEventListener('click', async () => {
        if (!confirm('¿No cobraste esta seña? El pedido queda sin seña y el saldo vuelve a ser el total.')) return;
        const cur = Store.data.pedidos.find((x) => x.id === id);
        await Store.save('pedidos', { ...cur, sena_pagada: false, historial: marcaSinSena(cur) });
        refresh();
        pedidoDetalle(id);
      });
      const nx = $('#pd-next', body);
      if (nx) nx.addEventListener('click', async () => {
        const paso = siguientePaso(Store.data.pedidos.find((x) => x.id === id));
        nx.disabled = true;
        await cambiarEstado(id, paso.estado, paso.sena ? { sena_pagada: true } : {});
        refresh();
        pedidoDetalle(id);
      });
      const wa = $('#pd-wa', body);
      if (wa) wa.addEventListener('click', () => {
        const t = Store.data.config.tienda || {};
        const texto = p.estado === 'sena'
          ? `Hola ${p.cliente}! Te escribo de Tu Estampa SF por tu pedido de ${money(p.total)}. Para confirmarlo falta la seña de ${money(p.sena)}${t.alias ? ` al alias ${t.alias}` : ''}. Cuando la transfieras, mandame el comprobante por acá. ¡Gracias!`
          : p.estado === 'listo'
            ? `Hola ${p.cliente}! Tu pedido #${p.numero || ''} de Tu Estampa SF ya está listo para retirar 🎉${cuentaPedido(p).saldo ? ` Te queda por pagar ${money(cuentaPedido(p).saldo)}.` : ''}`
            : p.estado === 'produccion'
              ? `Hola ${p.cliente}! ${sinSena(p) ? 'Tu' : 'Recibimos tu seña y tu'} pedido #${p.numero || ''} ya está en producción. Te avisamos cuando esté listo (3 a 5 días).`
              : `Hola ${p.cliente}! Te escribo de Tu Estampa SF por tu pedido #${p.numero || ''}: ${estadoLabel(p.estado).toLowerCase()}.`;
        const link = waLink(p.telefono, texto);
        if (link) window.open(link, '_blank', 'noopener');
      });
      const st = $('#pd-stock', body);
      if (st) st.addEventListener('click', async () => { await descontarStockPedido(Store.data.pedidos.find((x) => x.id === id)); refresh(); pedidoDetalle(id); });
      $('#pd-del', body).addEventListener('click', async () => {
        if (!$('#pd-del', body).dataset.sure) { $('#pd-del', body).dataset.sure = '1'; $('#pd-del', body).textContent = '¿Seguro? Tocá de nuevo'; return; }
        for (const im of p.imagenes || []) { try { await Store.removeImage(im.ref); } catch (e) { /* sigue */ } }
        await Store.remove('pedidos', id);
        closeModal();
        toast('Pedido eliminado.');
        refresh();
      });
      // Miniaturas con descarga y "editar en las herramientas"
      const box = $('#pd-imgs', body);
      if ((p.imagenes || []).length) {
        box.innerHTML = '';
        for (const im of p.imagenes) {
          try {
            const blob = await Store.imageBlob(im.ref);
            if (!blob) continue;
            const url = URL.createObjectURL(blob);
            const fig = document.createElement('figure');
            fig.innerHTML = `<img src="${url}" alt="${esc(im.name)}" loading="lazy"><figcaption><button type="button" class="icon-btn" title="Descargar" aria-label="Descargar ${esc(im.name)}">↓</button><button type="button" class="icon-btn" title="Editar en las herramientas" aria-label="Editar ${esc(im.name)}">✎</button></figcaption>`;
            const [dl, ed] = fig.querySelectorAll('button');
            dl.addEventListener('click', () => downloadBlob(blob, im.name || 'imagen.png'));
            ed.addEventListener('click', () => { closeModal(); openInEditor(blob, im.name); });
            box.appendChild(fig);
          } catch (e) { console.warn(e); }
        }
        if (!box.children.length) box.innerHTML = '<span class="field-help">No se pudieron cargar las imágenes.</span>';
      }
    });
  }

  /* =========================================================
     7. STOCK Y ESCÁNER
     ========================================================= */
  let stockModelo = null;
  let showHistorial = false;

  function renderStock(el) {
    const modelos = Store.data.modelos;
    if (!stockModelo || !modeloDe(stockModelo)) stockModelo = modelos[0] && modelos[0].id;
    const m = modeloDe(stockModelo);
    const vars = Store.data.variantes.filter((v) => v.modelo_id === stockModelo);
    const totalModelo = vars.reduce((a, v) => a + v.stock, 0);
    el.innerHTML = head('Stock de remeras', 'Tocá un casillero para sumar, descontar o corregir. Con el escáner cargás el ingreso de mercadería en segundos.', `
        <button type="button" class="panel-btn primary" data-act="scan">▦ Escanear</button>
        <button type="button" class="panel-btn" data-act="minimos">📉 Mínimos y ventas</button>
        <button type="button" class="panel-btn" data-act="hist">${showHistorial ? 'Ver stock' : 'Historial'}</button>
        <button type="button" class="panel-btn" data-act="csv">↓ Excel (CSV)</button>`) + `
      <form class="scan-manual no-print" id="stock-find" style="max-width:420px;margin:0 0 12px">
        <label class="sr-only" for="stock-code">Buscar por código</label>
        <input type="text" id="stock-code" placeholder="Buscar código (o usá un lector USB)" autocomplete="off">
        <button type="submit" class="panel-btn">Buscar</button>
      </form>
      ${modelos.length > 1 ? `<div class="tabs">${modelos.map((x) => `<button type="button" data-m="${x.id}" aria-pressed="${x.id === stockModelo}">${esc(x.nombre)}</button>`).join('')}</div>` : ''}
      <div id="stock-body"></div>`;
    const body = $('#stock-body', el);
    if (showHistorial) {
      const movs = Store.data.movimientos.slice().reverse().slice(0, 300);
      body.innerHTML = movs.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Fecha</th><th>Remera</th><th class="num">Cantidad</th><th>Motivo</th><th>Detalle</th></tr></thead><tbody>
        ${movs.map((mv) => { const v = Store.data.variantes.find((x) => x.id === mv.variante_id); return `<tr><td>${fmtDateTime(mv.fecha)}</td><td>${v ? esc(varianteLabel(v)) : '—'}</td><td class="num" style="color:${mv.cantidad > 0 ? '#1e7a3c' : '#b42318'}">${mv.cantidad > 0 ? '+' : ''}${mv.cantidad}</td><td>${esc(mv.motivo)}</td><td>${esc(mv.detalle || '')}</td></tr>`; }).join('')}
        </tbody></table></div>` : '<div class="box"><p class="empty">Todavía no hay movimientos.</p></div>';
    } else if (m) {
      body.innerHTML = `<div class="table-wrap"><table class="tbl stock-matrix"><thead><tr><th class="sw-col">${esc(m.nombre)} · ${totalModelo} u.</th>${m.talles.map((t) => `<th class="num">T${esc(t)}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
        ${m.colores.map((c) => {
          const row = m.talles.map((t) => vars.find((v) => v.color === c.nombre && v.talle === t));
          return `<tr><td><span class="color-name"><i style="background:${c.hex}"></i>${esc(c.nombre)}</span></td>
            ${row.map((v) => (v ? `<td class="num"><button type="button" class="cell-btn ${v.stock <= 0 ? 'is-zero' : v.stock <= v.minimo ? 'is-low' : ''}" data-v="${v.id}" aria-label="${esc(c.nombre)} talle ${esc(v.talle)}: ${v.stock} unidades">${v.stock}</button></td>` : '<td class="num">—</td>')).join('')}
            <td class="num"><b>${row.reduce((a, v) => a + (v ? v.stock : 0), 0)}</b></td></tr>`;
        }).join('')}
        <tr><td><b>Total</b></td>${m.talles.map((t) => `<td class="num"><b>${vars.filter((v) => v.talle === t).reduce((a, v) => a + v.stock, 0)}</b></td>`).join('')}<td class="num"><b>${totalModelo}</b></td></tr>
      </tbody></table></div>
      <div class="legend"><span><i style="background:#fff4f2;border:1px solid #f1c0bb"></i>Sin stock</span><span><i style="background:#fff8e6;border:1px solid #f5c56b"></i>En el mínimo</span><span>Costo ${money(m.costo)} · Venta ${money(m.precio)}</span></div>`;
      $$('.cell-btn', body).forEach((b) => b.addEventListener('click', () => ajusteStock(b.dataset.v)));
    }
    el.querySelector('[data-act="scan"]').addEventListener('click', openScanner);
    el.querySelector('[data-act="hist"]').addEventListener('click', () => { showHistorial = !showHistorial; refresh(); });
    el.querySelector('[data-act="minimos"]').addEventListener('click', () => (m ? minimosForm(m.id) : toast('Primero cargá un modelo.', true)));
    el.querySelector('[data-act="csv"]').addEventListener('click', exportCsv);
    $$('.tabs button[data-m]', el).forEach((b) => b.addEventListener('click', () => { stockModelo = b.dataset.m; refresh(); }));
    $('#stock-find', el).addEventListener('submit', (e) => {
      e.preventDefault();
      const v = varianteDeCodigo($('#stock-code', el).value);
      if (v) ajusteStock(v.id); else toast('No encontré ese código.', true);
    });
  }

  /* Remeras vendidas por variante en los últimos N días (pedidos y ventas de mostrador, descontando devoluciones) */
  function ventasPorVariante(dias) {
    const desde = Date.now() - dias * 864e5, out = {};
    Store.data.movimientos.forEach((mv) => {
      if (new Date(mv.fecha).getTime() < desde) return;
      if (!/^(pedido|venta)/i.test(mv.motivo || '')) return;
      out[mv.variante_id] = (out[mv.variante_id] || 0) - (Number(mv.cantidad) || 0);
    });
    Object.keys(out).forEach((k) => { if (out[k] < 0) out[k] = 0; });
    return out;
  }

  /* Mínimos de todo un modelo: a todos igual, por talle, o según lo que se vende */
  function minimosForm(modeloId) {
    const m = modeloDe(modeloId);
    const vars = Store.data.variantes.filter((v) => v.modelo_id === modeloId);
    const varDe = (c, t) => vars.find((v) => v.color === c && String(v.talle) === String(t));
    let dias = 60;
    openModal(`Mínimos y ventas · ${m.nombre}`, `
      <div class="box mn-box">
        <h3>Lo que se vendió</h3>
        <label class="field" style="max-width:220px"><span class="field-label">Período</span><select id="mn-dias"><option value="30">Últimos 30 días</option><option value="60" selected>Últimos 60 días</option><option value="90">Últimos 90 días</option><option value="180">Últimos 6 meses</option></select></label>
        <div id="mn-ventas"></div>
      </div>
      <div class="box mn-box">
        <h3>Poner el mismo mínimo a todo</h3>
        <div class="mn-inline"><input type="number" id="mn-todos" min="0" step="1" value="1" inputmode="numeric" aria-label="Mínimo para todos los colores y talles"><button type="button" class="download" id="mn-todos-ok">Aplicar a todos los colores y talles</button></div>
      </div>
      <div class="box mn-box">
        <h3>Mínimo por talle <small class="field-help">(para todos los colores)</small></h3>
        <div class="mn-talles">${m.talles.map((t) => `<label>T${esc(t)}<input type="number" min="0" step="1" data-talle="${esc(t)}" placeholder="—" inputmode="numeric"></label>`).join('')}</div>
        <p class="field-help">Dejá en blanco los talles que no quieras cambiar.</p>
        <button type="button" class="panel-btn" id="mn-talle-ok">Aplicar por talle</button>
      </div>
      <div class="box mn-box">
        <h3>Según lo que se vende</h3>
        <p class="field-help">A cada color y talle le pone de mínimo lo que se vende en un mes (según el período elegido arriba), y como piso el número de acá. Así lo que más sale tiene más reserva.</p>
        <div class="mn-inline"><label>Piso <input type="number" id="mn-piso" min="0" step="1" value="1" inputmode="numeric"></label><button type="button" class="panel-btn" id="mn-ventas-ok">Calcular y aplicar</button></div>
        <p class="field-help" id="mn-ventas-res"></p>
      </div>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cerrar</button></div>`, (body) => {
      const sugerido = (v, piso, ventas) => Math.max(piso, Math.ceil((ventas[v.id] || 0) * 30 / dias));
      const pintar = () => {
        const ventas = ventasPorVariante(dias);
        const total = vars.reduce((a, v) => a + (ventas[v.id] || 0), 0);
        const max = Math.max(1, ...vars.map((v) => ventas[v.id] || 0));
        const porTalle = m.talles.map((t) => vars.filter((v) => String(v.talle) === String(t)).reduce((a, v) => a + (ventas[v.id] || 0), 0));
        $('#mn-ventas', body).innerHTML = total ? `<div class="table-wrap"><table class="tbl stock-matrix mn-tbl"><thead><tr><th>Vendidas</th>${m.talles.map((t) => `<th class="num">T${esc(t)}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
          ${m.colores.map((c) => {
            const fila = m.talles.map((t) => varDe(c.nombre, t));
            const tot = fila.reduce((a, v) => a + (v ? ventas[v.id] || 0 : 0), 0);
            return `<tr><td><span class="color-name"><i style="background:${c.hex}"></i>${esc(c.nombre)}</span></td>${fila.map((v) => { const n = v ? ventas[v.id] || 0 : 0; return `<td class="num"${n ? ` style="background:rgba(11,79,163,${(0.08 + 0.5 * n / max).toFixed(2)});${n / max > 0.6 ? 'color:#fff;' : ''}font-weight:700"` : ''} title="${v ? `mínimo actual ${v.minimo}` : ''}">${n || '·'}</td>`; }).join('')}<td class="num"><b>${tot}</b></td></tr>`;
          }).join('')}
          <tr class="mn-sum"><td><b>Total</b></td>${porTalle.map((n) => `<td class="num"><b>${n}</b></td>`).join('')}<td class="num"><b>${total}</b></td></tr>
          </tbody></table></div><p class="field-help">Cuanto más oscuro, más se vende. Pasá el dedo o el mouse por un número para ver el mínimo que tiene hoy.</p>`
          : `<p class="empty">No hay ventas de ${esc(m.nombre)} en este período. Las ventas se cuentan desde que los pedidos descuentan stock.</p>`;
        const piso = Math.max(0, Math.round(Number($('#mn-piso', body).value) || 0));
        const cambian = vars.filter((v) => sugerido(v, piso, ventas) !== v.minimo).length;
        $('#mn-ventas-res', body).textContent = `Con piso ${piso}: cambiarían ${cambian} de ${vars.length} combinaciones.`;
      };
      // Guarda solo las variantes que cambian
      const aplicar = async (nuevo, btn) => {
        const cambios = vars.filter((v) => nuevo(v) != null && nuevo(v) !== v.minimo);
        if (!cambios.length) { toast('No hay nada para cambiar.'); return; }
        btn.disabled = true;
        try {
          for (const v of cambios) {
            const cur = Store.data.variantes.find((x) => x.id === v.id) || v;
            const n = nuevo(v);
            await Store.save('variantes', { ...cur, minimo: n });
            v.minimo = n;
          }
          toast(`Listo: ${cambios.length} ${cambios.length === 1 ? 'mínimo actualizado' : 'mínimos actualizados'}.`);
          refresh();
          pintar();
        } catch (err) { toast('No se pudo guardar: ' + (err.message || err), true); }
        btn.disabled = false;
      };
      $('#mn-dias', body).addEventListener('change', (e) => { dias = Number(e.target.value) || 60; pintar(); });
      $('#mn-piso', body).addEventListener('input', pintar);
      $('#mn-todos-ok', body).addEventListener('click', (e) => {
        const n = Math.max(0, Math.round(Number($('#mn-todos', body).value) || 0));
        aplicar(() => n, e.currentTarget);
      });
      $('#mn-talle-ok', body).addEventListener('click', (e) => {
        const por = {};
        $$('[data-talle]', body).forEach((i) => { if (i.value !== '') por[i.dataset.talle] = Math.max(0, Math.round(Number(i.value) || 0)); });
        if (!Object.keys(por).length) { toast('Poné el mínimo en al menos un talle.', true); return; }
        aplicar((v) => (por[v.talle] != null ? por[v.talle] : null), e.currentTarget);
      });
      $('#mn-ventas-ok', body).addEventListener('click', (e) => {
        const ventas = ventasPorVariante(dias), piso = Math.max(0, Math.round(Number($('#mn-piso', body).value) || 0));
        aplicar((v) => sugerido(v, piso, ventas), e.currentTarget);
      });
      pintar();
    });
  }

  function ajusteStock(vid) {
    const v = Store.data.variantes.find((x) => x.id === vid);
    if (!v) return;
    let modo = 'in';
    openModal(varianteLabel(v), `
      <p class="field-help">Código <b>${esc(v.codigo)}</b></p>
      <div class="stat" style="margin:6px 0 12px"><small>Stock actual</small><strong id="aj-now">${v.stock}</strong></div>
      <div class="segmented" role="group" aria-label="Tipo de movimiento" id="aj-mode">
        <button type="button" data-v="in" aria-pressed="true">＋ Ingreso</button>
        <button type="button" data-v="out" aria-pressed="false">− Salida</button>
        <button type="button" data-v="set" aria-pressed="false">Corregir</button>
      </div>
      <div class="form-grid" style="margin-top:10px">
        <label class="field"><span class="field-label" id="aj-qlabel">Cantidad que entra</span><input type="number" id="aj-q" min="0" value="1" inputmode="numeric"></label>
        <label class="field"><span class="field-label">Motivo</span><select id="aj-mot"></select></label>
        <label class="field"><span class="field-label">Stock mínimo (alerta)</span><input type="number" id="aj-min" min="0" value="${v.minimo}" inputmode="numeric"></label>
        <label class="field"><span class="field-label">Detalle (opcional)</span><input type="text" id="aj-det" maxlength="120" placeholder="Ej.: proveedor, cliente"></label>
      </div>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cancelar</button><button type="button" class="download" id="aj-ok">Guardar</button></div>`, (body) => {
      const MOT = { in: ['Ingreso de mercadería', 'Devolución'], out: ['Venta en mostrador', 'Pedido', 'Falla / descarte', 'Uso propio'], set: ['Ajuste de inventario'] };
      const setMode = (k) => {
        modo = k;
        $$('#aj-mode button', body).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === k)));
        $('#aj-qlabel', body).textContent = k === 'in' ? 'Cantidad que entra' : k === 'out' ? 'Cantidad que sale' : 'Stock real contado';
        $('#aj-mot', body).innerHTML = MOT[k].map((x) => `<option>${x}</option>`).join('');
        if (k === 'set') $('#aj-q', body).value = v.stock;
      };
      setMode('in');
      $$('#aj-mode button', body).forEach((b) => b.addEventListener('click', () => setMode(b.dataset.v)));
      $('#aj-ok', body).addEventListener('click', async () => {
        const q = Math.max(0, Math.round(Number($('#aj-q', body).value) || 0));
        const motivo = $('#aj-mot', body).value;
        const det = $('#aj-det', body).value.trim();
        const minimo = Math.max(0, Math.round(Number($('#aj-min', body).value) || 0));
        let cur = Store.data.variantes.find((x) => x.id === vid);
        if (minimo !== cur.minimo) { cur = { ...cur, minimo }; await Store.save('variantes', cur); }
        if (modo === 'in') await changeStock(cur, q, motivo, det);
        else if (modo === 'out') await changeStock(cur, -q, motivo, det);
        else await setStock(cur, q, motivo, det);
        closeModal();
        toast('Stock actualizado.');
        refresh();
      });
    });
  }

  function exportCsv() {
    const rows = [['Modelo', 'Color', 'Talle', 'Código', 'Stock', 'Mínimo', 'Costo', 'Precio']];
    Store.data.variantes.forEach((v) => {
      const m = modeloDe(v.modelo_id) || {};
      rows.push([m.nombre, v.color, v.talle, v.codigo, v.stock, v.minimo, costoTalle(m, v.talle), precioTalle(m, v.talle)]);
    });
    const csv = '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `stock-tuestampa-${new Date().toISOString().slice(0, 10)}.csv`);
  }

  /* --- Escáner: BarcodeDetector del navegador o ZXing como respaldo --- */
  const scan = { mode: 'in', stream: null, raf: 0, reader: null, last: '', lastAt: 0 };

  function openScanner() {
    const dlg = $('#scanner');
    $('#scan-result').innerHTML = '';
    if (!dlg.open) dlg.showModal();
    startCamera();
    setTimeout(() => $('#scan-code').focus(), 100);
  }
  async function startCamera() {
    const video = $('#scan-video');
    const msg = $('#scan-msg');
    stopCamera();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      msg.textContent = 'Este navegador no permite usar la cámara. Escribí el código abajo.';
      return;
    }
    try {
      if ('BarcodeDetector' in window) {
        const formats = await window.BarcodeDetector.getSupportedFormats();
        if (formats.includes('code_128')) {
          scan.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          video.srcObject = scan.stream;
          await video.play();
          const det = new window.BarcodeDetector({ formats: ['code_128', 'ean_13', 'qr_code'] });
          const loop = async () => {
            if (!scan.stream) return;
            try {
              const codes = await det.detect(video);
              if (codes[0]) onScanned(codes[0].rawValue);
            } catch (e) { /* cuadro sin código */ }
            scan.raf = requestAnimationFrame(loop);
          };
          loop();
          msg.textContent = 'Apuntá la cámara al código de barras.';
          return;
        }
      }
      // Respaldo (iPhone y navegadores sin lector propio)
      await loadScript('../vendor/zxing.min.js');
      scan.reader = new window.ZXing.BrowserMultiFormatReader();
      await scan.reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, video, (res) => { if (res) onScanned(res.getText()); });
      msg.textContent = 'Apuntá la cámara al código de barras.';
    } catch (err) {
      console.warn(err);
      msg.textContent = 'No se pudo abrir la cámara (revisá el permiso). Podés escribir el código abajo.';
    }
  }
  function stopCamera() {
    cancelAnimationFrame(scan.raf);
    if (scan.reader) { try { scan.reader.reset(); } catch (e) { /* ya cerrado */ } scan.reader = null; }
    if (scan.stream) { scan.stream.getTracks().forEach((t) => t.stop()); scan.stream = null; }
  }
  function beep(ok) {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = ok ? 1200 : 300;
      g.gain.value = 0.08;
      o.connect(g); g.connect(ac.destination);
      o.start(); o.stop(ac.currentTime + 0.12);
      if (navigator.vibrate) navigator.vibrate(ok ? 60 : [80, 60, 80]);
    } catch (e) { /* sin sonido */ }
  }
  async function onScanned(raw) {
    const code = String(raw || '').trim().toUpperCase();
    const now = Date.now();
    if (!code || (code === scan.last && now - scan.lastAt < 1800)) return;   // evita leer dos veces la misma etiqueta
    scan.last = code;
    scan.lastAt = now;
    const box = $('#scan-result');
    const v = varianteDeCodigo(code);
    if (!v) {
      beep(false);
      box.innerHTML = `<div class="scan-hit is-bad"><span>No encontré <b style="font-size:14px">${esc(code)}</b></span></div>`;
      return;
    }
    let nv = v;
    if (scan.mode === 'in') nv = await changeStock(v, 1, 'Ingreso de mercadería', 'Escáner');
    else if (scan.mode === 'out') nv = await changeStock(v, -1, 'Venta en mostrador', 'Escáner');
    beep(true);
    const verb = scan.mode === 'in' ? '＋1 ingresó' : scan.mode === 'out' ? '−1 salió' : 'Stock';
    box.innerHTML = `<div class="scan-hit"><span>${verb}: <strong>${esc(varianteLabel(nv))}</strong></span><b>${nv.stock}</b></div>`;
    if (current === 'stock' || current === 'inicio') refresh();
  }
  function initScanner() {
    $$('#scan-mode button').forEach((b) => b.addEventListener('click', () => {
      scan.mode = b.dataset.v;
      $$('#scan-mode button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    $('#scan-manual').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('#scan-code');
      scan.last = '';
      onScanned(inp.value);
      inp.value = '';
    });
    $('#scanner').addEventListener('close', stopCamera);
  }

  /* =========================================================
     8. ETIQUETAS CON CÓDIGO DE BARRAS
     ========================================================= */
  /* ---------------------------------------------------------
     Etiquetas en hoja A4: vista previa y PDF listo para imprimir.
     Todo se mide en milímetros. El mismo dibujo sirve para la
     vista previa (canvas) y para el PDF (vectorial: el código de
     barras sale nítido en cualquier impresora).
     --------------------------------------------------------- */
  const HOJAS = {
    'a4-24': { label: '24 por hoja · 70 × 37 mm (3 × 8)', cols: 3, rows: 8, w: 70, h: 37, top: 0.5, left: 0, gapX: 0, gapY: 0 },
    'a4-21': { label: '21 por hoja · 70 × 42,4 mm (3 × 7)', cols: 3, rows: 7, w: 70, h: 42.4, top: 0.2, left: 0, gapX: 0, gapY: 0 },
    'a4-40': { label: '40 por hoja · 52,5 × 29,7 mm (4 × 10)', cols: 4, rows: 10, w: 52.5, h: 29.7, top: 0, left: 0, gapX: 0, gapY: 0 },
    'a4-14': { label: '14 por hoja · 105 × 42,4 mm (2 × 7)', cols: 2, rows: 7, w: 105, h: 42.4, top: 0.2, left: 0, gapX: 0, gapY: 0 },
    'a4-65': { label: '65 por hoja · 38,1 × 21,2 mm (5 × 13)', cols: 5, rows: 13, w: 38.1, h: 21.2, top: 10.7, left: 4.7, gapX: 2.5, gapY: 0 },
    'papel': { label: 'Papel común A4 · 4 × 9 con líneas de corte', cols: 4, rows: 9, w: 48, h: 30, top: 13.5, left: 9, gapX: 0, gapY: 0, bordes: true },
  };
  const A4 = { w: 210, h: 297 };
  const LBL_KEY = 'te_etiquetas_v2';
  const lbl = Object.assign({
    modelo: null, colores: null, talles: null, copias: 1, porStock: false,
    hoja: 'a4-24', logo: true, precio: true, nombre: true, bordes: false, desde: 1, ajusteX: 0, ajusteY: 0, pagina: 0,
    estilo: 'marca',   // 'marca': colgante con logo, contactos y QR · 'clasica': solo stock
    margen: 4,         // margen de seguridad (mm) dentro de cada etiqueta: la mayoría de las impresoras no llega al borde
  }, (() => { try { const s = JSON.parse(localStorage.getItem(LBL_KEY) || '{}'); delete s.modelo; delete s.colores; delete s.talles; delete s.pagina; return s; } catch (e) { return {}; } })());
  const guardarLbl = () => { try { const { modelo, colores, talles, pagina, ...rest } = lbl; localStorage.setItem(LBL_KEY, JSON.stringify(rest)); } catch (e) { /* sin almacenamiento */ } };

  /* Logo como JPEG (para el PDF) y como imagen (para la vista previa) */
  let logoCache = null;
  function cargarLogo() {
    if (logoCache) return logoCache;
    logoCache = new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const S = 300;
        const c = document.createElement('canvas');
        c.width = S; c.height = S;
        const x = c.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, S, S);
        x.drawImage(img, 0, 0, S, S);
        const b64 = c.toDataURL('image/jpeg', 0.9).split(',')[1];
        res({ img: c, jpeg: Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0)), size: S });
      };
      img.onerror = () => res(null);
      img.src = '../img/logo.png';
    });
    return logoCache;
  }

  /* Barras del código (CODE128) en módulos, usando JsBarcode solo para codificar */
  const barrasCache = new Map();
  function barras(codigo) {
    if (barrasCache.has(codigo)) return barrasCache.get(codigo);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    window.JsBarcode(svg, codigo, { format: 'CODE128', width: 1, height: 10, margin: 0, displayValue: false });
    const rects = Array.from(svg.querySelectorAll('rect')).filter((r) => r.getAttribute('style') !== 'fill:#ffffff;' && Number(r.getAttribute('width')) > 0 && r.getAttribute('fill') !== '#ffffff');
    let total = Number(svg.getAttribute('width')) || 0;
    const bars = rects.map((r) => ({ x: Number(r.getAttribute('x')), w: Number(r.getAttribute('width')) }));
    if (!total) total = bars.reduce((a, b) => Math.max(a, b.x + b.w), 0);
    const out = { bars, total };
    barrasCache.set(codigo, out);
    return out;
  }

  /* Medidor de texto (Arial ≈ Helvetica, la fuente del PDF) */
  const medidor = document.createElement('canvas').getContext('2d');
  function anchoTexto(t, pt, bold) { medidor.font = `${bold ? 'bold ' : ''}${pt}px Arial, Helvetica, sans-serif`; return medidor.measureText(t).width * 25.4 / 72; }
  function recortar(t, pt, bold, max) {
    if (anchoTexto(t, pt, bold) <= max) return t;
    let s = t;
    while (s.length > 1 && anchoTexto(s + '…', pt, bold) > max) s = s.slice(0, -1);
    return s + '…';
  }

  /* ---------------------------------------------------------
     Etiqueta colgante «con marca» (se cuelga con la pistola etiquetadora):
     franja azul con el logo, «Estampados DTF y sublimados», Instagram y
     WhatsApp; abajo el color, el talle grande, el código de barras a todo
     el ancho disponible y un QR que abre la portada de la web. Sin precio.
     Medidas pensadas para 70 × 37 mm; se escalan a otras hojas.
     El extremo derecho de la franja queda libre para la pistola.
     --------------------------------------------------------- */
  const AZUL = [27 / 255, 42 / 255, 110 / 255], GRIS = [0.36, 0.39, 0.47], BLANCO = [1, 1, 1];
  let qrCache = null;
  /* Módulos del QR de la tienda, ya unidos en rectángulos por fila */
  function qrTienda() {
    if (qrCache) return qrCache;
    // La portada: muestra todo (remeras, DTF, stickers, galería, WhatsApp e Instagram)
    const url = new URL('../', location.href).href;
    const q = window.qrcode(0, 'M');
    q.addData(url); q.make();
    const n = q.getModuleCount(), rects = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!q.isDark(r, c)) continue;
        let e = c;
        while (e + 1 < n && q.isDark(r, e + 1)) e++;
        rects.push({ r, c, l: e - c + 1 });
        c = e;
      }
    }
    qrCache = { n, rects, url };
    return qrCache;
  }
  const mezclar = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  function dibujoMarca(v, m, x0, y0, w, h, cfg) {
    const out = [];
    const k = Math.min(w / 70, h / 37);
    const pad = 2 * k;
    const wa = waNegocioLindo();
    if (cfg.bordes) out.push({ t: 'borde', x: x0 + 0.3, y: y0 + 0.3, w: w - 0.6, h: h - 0.6 });
    // Franja con degradé (en tiras, para que el PDF sea liviano y vectorial)
    const bandH = 10.5 * k, tiras = 28, c1 = [13 / 255, 79 / 255, 163 / 255], c2 = [63 / 255, 127 / 255, 208 / 255];
    for (let i = 0; i < tiras; i++) {
      const t = i / (tiras - 1);
      const col = t < 0.65 ? mezclar(AZUL, c1, t / 0.65) : mezclar(c1, c2, (t - 0.65) / 0.35);
      out.push({ t: 'caja', x: x0 + (w * i) / tiras, y: y0, w: w / tiras + 0.05, h: bandH, color: col });
    }
    // Logo redondo con aro blanco, apoyado sobre la franja
    const d = 15 * k, lx = x0 + pad, ly = y0 + 1.6 * k;
    out.push({ t: 'circulo', x: lx + d / 2, y: ly + d / 2, r: d / 2 + 0.7 * k, color: BLANCO });
    out.push({ t: 'logo', x: lx, y: ly, s: d, redondo: true });
    // Textos de la franja (el final queda libre para la pistola)
    const tx = lx + d + 2 * k, libre = 6 * k, tw = x0 + w - libre - tx;
    const pt1 = 7.2 * k, pt2 = 5.9 * k;
    out.push({ t: 'texto', x: tx, y: y0 + 4.6 * k, pt: pt1, bold: true, color: BLANCO, s: recortar('Estampados DTF y sublimados', pt1, true, tw) });
    out.push({ t: 'texto', x: tx, y: y0 + 8.5 * k, pt: pt2, bold: false, color: BLANCO, s: recortar(`@tuestampasf · WhatsApp ${wa}`, pt2, false, tw) });
    // QR a la portada, abajo a la derecha
    const q = qrTienda();
    const qs = Math.min(16.6 * k, h - bandH - 8.4 * k);
    const qx = x0 + w - pad - qs, qy = y0 + bandH + 1.5 * k, mod = qs / q.n;
    q.rects.forEach((r) => out.push({ t: 'caja', x: qx + r.c * mod, y: qy + r.r * mod, w: r.l * mod + 0.01, h: mod + 0.01, color: AZUL }));
    const ptQ = 5.8 * k, cx = qx + qs / 2;
    ['Escaneá y', 'conocé más'].forEach((l, i) => out.push({ t: 'texto', x: cx - anchoTexto(l, ptQ, true) / 2, y: qy + qs + 2.5 * k + i * 2.3 * k, pt: ptQ, bold: true, color: AZUL, s: l }));
    // Color y talle (a la derecha del logo)
    const colW = qx - 2 * k - tx;
    const ptC = 6.3 * k;
    const linea1 = cfg.nombre ? `${m.nombre} · ${v.color}` : v.color;
    out.push({ t: 'texto', x: tx, y: y0 + bandH + 3.9 * k, pt: ptC, bold: false, color: GRIS, s: recortar(linea1, ptC, false, colW) });
    const letra = window.TENeg ? TENeg.letra(v.talle) : '';
    const tTalle = `TALLE ${v.talle}`, tLetra = letra ? ` (${letra})` : '';
    let ptT = 17 * k;
    const anchoT = (p) => (anchoTexto(tTalle, p, true) + anchoTexto('  ' + tLetra.trim(), p * 0.55, true)) * 1.08;   // 8 % de margen por la fuente del visor
    while (ptT > 8 && anchoT(ptT) > colW) ptT -= 0.25;
    const ty = y0 + bandH + 10.9 * k;
    // Talle y letra van en un solo texto con dos tamaños: así quedan separados en cualquier visor,
    // aunque use una letra más ancha que la calculada acá
    out.push({ t: 'talle', x: tx, y: ty, color: AZUL, a: { s: tTalle, pt: ptT }, b: tLetra ? { s: '  ' + tLetra.trim(), pt: ptT * 0.55 } : null });
    // Código de barras: todo el ancho libre, desde el borde hasta el QR, y hasta abajo
    const ptCod = 5 * k;
    const bx = x0 + pad, bw = qx - 2 * k - bx;
    const by = ty + 1.7 * k, codY = y0 + h - 1.9 * k;
    const bh = codY - ptCod * 0.3528 - 0.7 * k - by;
    const b = barras(v.codigo);
    out.push({ t: 'barras', x: bx, y: by, h: Math.max(4, bh), mod: bw / b.total, bars: b.bars });
    out.push({ t: 'texto', x: bx + bw / 2 - anchoTexto(v.codigo, ptCod, false) / 2, y: codY, pt: ptCod, bold: false, color: GRIS, s: v.codigo });
    return out;
  }

  /* Arma la lista de elementos de una etiqueta (en mm, origen arriba a la izquierda) */
  function dibujoEtiqueta(v, m, x0, y0, w, h, cfg) {
    // Margen de seguridad: el diseño se achica hacia adentro para que ninguna impresora lo corte.
    // Las líneas de corte siguen en el borde real de la etiqueta.
    const borde = cfg.bordes ? [{ t: 'borde', x: x0 + 0.3, y: y0 + 0.3, w: w - 0.6, h: h - 0.6 }] : [];
    const mg = clamp(Number(cfg.margen) || 0, 0, Math.min(w, h) / 4);
    return [...borde, ...dibujoInterior(v, m, x0 + mg, y0 + mg, w - mg * 2, h - mg * 2, { ...cfg, bordes: false })];
  }
  function dibujoInterior(v, m, x0, y0, w, h, cfg) {
    // La colgante con marca necesita al menos ~50 × 28 mm; en hojas más chicas sale la clásica
    if (cfg.estilo === 'marca' && w >= 50 && h >= 28 && window.qrcode) return dibujoMarca(v, m, x0, y0, w, h, cfg);
    const out = [];
    const k = Math.min(h / 37, w / 70 * 1.25);
    const pad = Math.max(1.6, 2.4 * k);
    const cw = w - pad * 2;
    if (cfg.bordes) out.push({ t: 'borde', x: x0 + 0.3, y: y0 + 0.3, w: w - 0.6, h: h - 0.6 });
    // Fila superior: logo + textos
    const topH = h * 0.44;
    let tx = x0 + pad;
    if (cfg.logo) {
      const ls = Math.min(topH - pad * 0.4, cw * 0.32);
      out.push({ t: 'logo', x: x0 + pad, y: y0 + pad * 0.8, s: ls });
      tx += ls + pad * 0.8;
    }
    const tw = x0 + w - pad - tx;
    const ptTitulo = Math.max(5, 7.2 * k);
    const ptTalle = Math.max(7, 13 * k);
    let ty = y0 + pad * 0.8 + ptTitulo * 0.3528;
    const linea1 = cfg.nombre ? `${m.nombre} · ${v.color}` : v.color;
    out.push({ t: 'texto', x: tx, y: ty, pt: ptTitulo, bold: false, s: recortar(linea1, ptTitulo, false, tw) });
    ty += ptTalle * 0.3528 + 1.2 * k;
    out.push({ t: 'texto', x: tx, y: ty, pt: ptTalle, bold: true, s: `TALLE ${v.talle}` });
    if (cfg.precio) {
      const ptPrecio = Math.max(6, 9.5 * k);
      const p = money(m.precio);
      out.push({ t: 'texto', x: x0 + w - pad - anchoTexto(p, ptPrecio, true), y: ty, pt: ptPrecio, bold: true, s: p });
    }
    // Código de barras a todo el ancho
    const ptCod = Math.max(4.5, 6.2 * k);
    const by = y0 + topH + pad * 0.3;
    const bh = y0 + h - pad * 0.6 - ptCod * 0.3528 - 0.8 - by;
    const b = barras(v.codigo);
    const quiet = 2;   // zona libre a cada lado (mm) para que el lector lo tome bien
    const mod = (cw - quiet * 2) / b.total;
    out.push({ t: 'barras', x: x0 + pad + quiet, y: by, h: Math.max(4, bh), mod, bars: b.bars });
    out.push({ t: 'texto', x: x0 + w / 2 - anchoTexto(v.codigo, ptCod, false) / 2, y: y0 + h - pad * 0.6, pt: ptCod, bold: false, s: v.codigo });
    return out;
  }

  /* Reparte las etiquetas en páginas A4 */
  function paginar(lista, m, cfg) {
    const H = HOJAS[cfg.hoja];
    const porHoja = H.cols * H.rows;
    const pages = [];
    const offset = clamp((Number(cfg.desde) || 1) - 1, 0, porHoja - 1);
    lista.forEach((v, i) => {
      const n = i + offset;
      const p = Math.floor(n / porHoja), pos = n % porHoja;
      const c = pos % H.cols, r = Math.floor(pos / H.cols);
      const x = H.left + c * (H.w + H.gapX) + Number(cfg.ajusteX || 0);
      const y = H.top + r * (H.h + H.gapY) + Number(cfg.ajusteY || 0);
      (pages[p] = pages[p] || []).push(...dibujoEtiqueta(v, modeloDe(v.modelo_id) || m, x, y, H.w, H.h, { ...cfg, bordes: cfg.bordes || H.bordes }));
    });
    return pages;
  }

  /* Vista previa de una página en canvas */
  function pintarPagina(canvas, items, logo) {
    const W = canvas.width, s = W / A4.w;
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = '#000';
    c.strokeStyle = '#000';
    items.forEach((it) => {
      if (it.t === 'borde') { c.save(); c.setLineDash([3, 3]); c.strokeStyle = '#999'; c.lineWidth = 1; c.strokeRect(it.x * s, it.y * s, it.w * s, it.h * s); c.restore(); }
      const rgb = (col) => `rgb(${col.map((x) => Math.round(x * 255)).join(',')})`;
      if (it.t === 'caja') { c.fillStyle = rgb(it.color || [0.93, 0.95, 0.98]); c.fillRect(it.x * s, it.y * s, it.w * s, it.h * s); c.fillStyle = '#000'; }
      if (it.t === 'circulo') { c.fillStyle = rgb(it.color || [1, 1, 1]); c.beginPath(); c.arc(it.x * s, it.y * s, it.r * s, 0, Math.PI * 2); c.fill(); c.fillStyle = '#000'; }
      if (it.t === 'logo' && logo) {
        c.save();
        if (it.redondo) { c.beginPath(); c.arc((it.x + it.s / 2) * s, (it.y + it.s / 2) * s, (it.s / 2) * s, 0, Math.PI * 2); c.clip(); }
        c.drawImage(logo.img, it.x * s, it.y * s, it.s * s, it.s * s);
        c.restore();
      }
      if (it.t === 'texto') { c.fillStyle = it.color ? rgb(it.color) : '#000'; c.font = `${it.bold ? 'bold ' : ''}${it.pt * 25.4 / 72 * s}px Arial, Helvetica, sans-serif`; c.fillText(it.s, it.x * s, it.y * s); c.fillStyle = '#000'; }
      if (it.t === 'barras') it.bars.forEach((b) => c.fillRect((it.x + b.x * it.mod) * s, it.y * s, Math.max(0.6, b.w * it.mod * s), it.h * s));
      if (it.t === 'talle') {
        c.fillStyle = rgb(it.color);
        c.font = `bold ${it.a.pt * 25.4 / 72 * s}px Arial, Helvetica, sans-serif`;
        c.fillText(it.a.s, it.x * s, it.y * s);
        const dx = c.measureText(it.a.s).width;
        if (it.b) { c.font = `bold ${it.b.pt * 25.4 / 72 * s}px Arial, Helvetica, sans-serif`; c.fillText(it.b.s, it.x * s + dx, it.y * s); }
        c.fillStyle = '#000';
      }
    });
  }

  /* PDF A4 vectorial (Helvetica + logo JPEG) */
  function pdfEtiquetas(pages, logo) {
    const pt = (mm) => (mm * 72 / 25.4).toFixed(2);
    const Y = (mm) => ((A4.h - mm) * 72 / 25.4).toFixed(2);
    const enc = (s) => {
      let o = '';
      for (const ch of s) {
        const code = ch === '…' ? 0x85 : ch.charCodeAt(0);
        if (ch === '(' || ch === ')' || ch === '\\') o += '\\' + ch;
        else if (code < 32 || code > 126) o += '\\' + (code > 255 ? 63 : code).toString(8).padStart(3, '0');
        else o += ch;
      }
      return o;
    };
    const objs = [];
    const add = (body) => { objs.push(body); return objs.length; };
    const fontR = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fontB = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const imgId = logo ? add({ img: logo }) : 0;
    const pagesId = add(null);
    const kids = [];
    pages.forEach((items) => {
      let s = '0 g\n';
      items.forEach((it) => {
        if (it.t === 'borde') s += `q 0.6 G 0.4 w [2 2] 0 d ${pt(it.x)} ${Y(it.y + it.h)} ${pt(it.w)} ${pt(it.h)} re S Q\n`;
        if (it.t === 'linea') s += `q ${it.gris ?? 0.6} G ${it.w || 0.4} w ${pt(it.x)} ${Y(it.y)} m ${pt(it.x2)} ${Y(it.y)} l S Q\n`;
        if (it.t === 'caja') s += `q ${(it.color || [0.93, 0.95, 0.98]).map((c) => c.toFixed(3)).join(' ')} rg ${pt(it.x)} ${Y(it.y + it.h)} ${pt(it.w)} ${pt(it.h)} re f Q\n`;
        if (it.t === 'circulo') {
          const cx = Number(pt(it.x)), cy = Number(Y(it.y)), r = Number(pt(it.r)), k = r * 0.5523;
          s += `q ${(it.color || [1, 1, 1]).map((c) => c.toFixed(3)).join(' ')} rg ${cx + r} ${cy} m ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c f Q\n`;
        }
        if (it.t === 'logo' && logo) {
          let clip = '';
          if (it.redondo) {   // recorte redondo: el logo viene sobre un cuadrado blanco
            const cx = Number(pt(it.x + it.s / 2)), cy = Number(Y(it.y + it.s / 2)), r = Number(pt(it.s / 2)), k = r * 0.5523;
            clip = `${cx + r} ${cy} m ${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c W n `;
          }
          s += `q ${clip}${pt(it.s)} 0 0 ${pt(it.s)} ${pt(it.x)} ${Y(it.y + it.s)} cm /Logo Do Q\n`;
        }
        if (it.t === 'texto') s += `BT ${it.color ? `${it.color.map((c) => c.toFixed(3)).join(' ')} rg ` : '0 g '}/${it.bold ? 'F2' : 'F1'} ${it.pt.toFixed(2)} Tf ${pt(it.x)} ${Y(it.y)} Td (${enc(it.s)}) Tj ET\n`;
        if (it.t === 'talle') s += `BT ${it.color.map((c) => c.toFixed(3)).join(' ')} rg /F2 ${it.a.pt.toFixed(2)} Tf ${pt(it.x)} ${Y(it.y)} Td (${enc(it.a.s)}) Tj${it.b ? ` /F2 ${it.b.pt.toFixed(2)} Tf (${enc(it.b.s)}) Tj` : ''} ET\n`;
        if (it.t === 'barras') s += '0 g\n';   // barras siempre en negro (el texto anterior pudo dejar otro color)
        if (it.t === 'barras') it.bars.forEach((b) => { s += `${pt(it.x + b.x * it.mod)} ${Y(it.y + it.h)} ${pt(b.w * it.mod)} ${pt(it.h)} re f\n`; });
      });
      const content = add({ stream: s });
      kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595.28 841.89] /Resources << /Font << /F1 ${fontR} 0 R /F2 ${fontB} 0 R >>${logo ? ` /XObject << /Logo ${imgId} 0 R >>` : ''} >> /Contents ${content} 0 R >>`));
    });
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;
    const catalog = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    // Armado binario
    const te = new TextEncoder();
    const parts = [];
    let len = 0;
    const push = (u8) => { parts.push(u8); len += u8.length; };
    const pushS = (str) => { const u = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) u[i] = str.charCodeAt(i) & 255; push(u); };
    pushS('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    const offsets = [];
    objs.forEach((o, i) => {
      offsets.push(len);
      pushS(`${i + 1} 0 obj\n`);
      if (o && o.img) {
        pushS(`<< /Type /XObject /Subtype /Image /Width ${o.img.size} /Height ${o.img.size} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${o.img.jpeg.length} >>\nstream\n`);
        push(o.img.jpeg);
        pushS('\nendstream');
      } else if (o && o.stream !== undefined) {
        const body = te.encode(o.stream);
        pushS(`<< /Length ${body.length} >>\nstream\n`);
        push(body);
        pushS('\nendstream');
      } else {
        pushS(o);
      }
      pushS('\nendobj\n');
    });
    const xref = len;
    pushS(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  /* =========================================================
     ETIQUETAS DE CUELLO (DTF): logo TSF + talle + código de barras.
     Se estampan por dentro del cuello cuando llega la mercadería.
     Todo en milímetros; se dibuja igual en la vista previa y en el PDF.
     ========================================================= */
  const cue = { modelo: null, cant: {}, ancho: null, fondo: false, nombres: false, pagina: 0 };
  const CUE_CELDA = { w: 60, h: 31 };            // lugar que ocupa cada etiqueta en la hoja
  const esOscuro = (hex) => {
    const h = String(hex || '#ffffff').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16) || 0xffffff;
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
  };
  const PT = 25.4 / 72;   // 1 punto en mm
  function anchoTxt(s, pt, font, esp = 0) {
    medidor.font = `${font === 'BI' ? 'italic bold' : font === 'B' ? 'bold' : ''} ${pt}px Arial, Helvetica, sans-serif`;
    return medidor.measureText(s).width * PT + esp * pt * PT * Math.max(0, s.length - 1);
  }
  /* Elementos de una etiqueta centrada en (cx, cy) */
  function dibujoCuello(v, m, cx, cy) {
    const col = (m.colores.find((c) => c.nombre === v.color) || {}).hex;
    const oscuro = esOscuro(col);
    const ink = oscuro ? [1, 1, 1] : [0.106, 0.165, 0.431];   // blanco o azul de la marca
    const out = [];
    const texto = (s, x, y, pt, font, esp = 0, color = ink) => out.push({ t: 'txt', s, x, y, pt, font, esp, color });
    // Fila 1: TSF + recuadro del talle
    const ptTsf = 36, wTsf = anchoTxt('TSF', ptTsf, 'BI'), caja = 9.6, sep = 2.6;
    const x0 = cx - (wTsf + sep + caja) / 2, yTop = cy - 13;
    texto('TSF', x0, yTop + 9.2, ptTsf, 'BI');
    const bx = x0 + wTsf + sep;
    out.push({ t: 'rect', x: bx, y: yTop, w: caja, h: caja, r: 1.6, lw: 0.45, color: ink });
    const ptT = 3.8, tl = 'TALLE';
    texto(tl, bx + caja / 2 - anchoTxt(tl, ptT, 'B', 0.12) / 2, yTop + 2.6, ptT, 'B', 0.12);
    const ptN = String(v.talle).length > 2 ? 11 : 15;
    texto(String(v.talle), bx + caja / 2 - anchoTxt(String(v.talle), ptN, 'B') / 2, yTop + 8.2, ptN, 'B');
    // Fila 2: nombre
    const nom = 'TU ESTAMPA · SANTA FE', ptNom = 5.6;
    texto(nom, cx - anchoTxt(nom, ptNom, 'B', 0.22) / 2, yTop + 13.6, ptNom, 'B', 0.22);
    // Línea fina
    out.push({ t: 'rect', x: cx - 26, y: yTop + 15.2, w: 52, h: 0.18, color: ink, fill: true });
    // Código de barras (en remeras oscuras, en recuadro blanco con barras negras)
    const b = barras(v.codigo);
    const bw = 52, bh = 7.6, by = yTop + 16.6;
    let barColor = ink, txtColor = ink;
    if (oscuro) {
      out.push({ t: 'rect', x: cx - bw / 2 - 3.6, y: by - 0.9, w: bw + 7.2, h: bh + 4.4, r: 0.6, color: [1, 1, 1], fill: true });
      barColor = [0.11, 0.11, 0.12]; txtColor = barColor;
    }
    out.push({ t: 'bars', x: cx - bw / 2, y: by, h: bh, mod: bw / b.total, bars: b.bars, color: barColor });
    const ptC = 4.4;
    texto(v.codigo, cx - anchoTxt(v.codigo, ptC, 'B', 0.2) / 2, by + bh + 2.4, ptC, 'B', 0.2, txtColor);
    return out;
  }
  /* Reparte las etiquetas en una hoja del ancho del DTF */
  function hojaCuello(lista, anchoMm, cfg) {
    const mg = 5, gap = 3, cw = CUE_CELDA.w, ch = CUE_CELDA.h + (cfg.nombres ? 4 : 0);
    const cols = Math.max(1, Math.floor((anchoMm - mg * 2 + gap) / (cw + gap)));
    const rows = Math.ceil(lista.length / cols);
    const items = [];
    lista.forEach(({ v, m }, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const x = mg + c * (cw + gap), y = mg + r * (ch + gap);
      const hex = (m.colores.find((k) => k.nombre === v.color) || {}).hex || '#ffffff';
      if (cfg.fondo) {
        const n = parseInt(hex.replace('#', ''), 16) || 0;
        items.push({ t: 'rect', x, y, w: cw, h: CUE_CELDA.h, r: 2, color: [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255], fill: true });
      }
      items.push(...dibujoCuello(v, m, x + cw / 2, y + CUE_CELDA.h / 2));
      if (cfg.nombres) { const s = `${m.nombre} · ${v.color} · T${v.talle}`; items.push({ t: 'txt', s, x: x + cw / 2 - anchoTxt(s, 6, 'R') / 2, y: y + CUE_CELDA.h + 3.2, pt: 6, font: 'R', esp: 0, color: [0.45, 0.47, 0.52] }); }
    });
    return { w: anchoMm, h: Math.max(40, mg * 2 + rows * (ch + gap) - gap), items, cols };
  }
  /* Ruta de rectángulo con esquinas redondeadas (para el PDF) */
  function rutaRedonda(x, y, w, h, r) {
    const k = 0.5523 * r;
    return `${x + r} ${y} m ${x + w - r} ${y} l ${x + w - r + k} ${y} ${x + w} ${y + r - k} ${x + w} ${y + r} c ${x + w} ${y + h - r} l ${x + w} ${y + h - r + k} ${x + w - r + k} ${y + h} ${x + w - r} ${y + h} c ${x + r} ${y + h} l ${x + r - k} ${y + h} ${x} ${y + h - r + k} ${x} ${y + h - r} c ${x} ${y + r} l ${x} ${y + r - k} ${x + r - k} ${y} ${x + r} ${y} c h`;
  }
  function pintarCuello(canvas, hoja) {
    const s = canvas.width / hoja.w;
    canvas.height = Math.round(hoja.h * s);
    const c = canvas.getContext('2d');
    c.clearRect(0, 0, canvas.width, canvas.height);
    const rgb = (k) => `rgb(${k.map((x) => Math.round(x * 255)).join(',')})`;
    hoja.items.forEach((it) => {
      if (it.t === 'rect') {
        c.beginPath();
        if (c.roundRect && it.r) c.roundRect(it.x * s, it.y * s, it.w * s, it.h * s, it.r * s); else c.rect(it.x * s, it.y * s, it.w * s, it.h * s);
        if (it.fill) { c.fillStyle = rgb(it.color); c.fill(); } else { c.strokeStyle = rgb(it.color); c.lineWidth = it.lw * s; c.stroke(); }
      }
      if (it.t === 'txt') {
        c.fillStyle = rgb(it.color);
        c.font = `${it.font === 'BI' ? 'italic bold' : it.font === 'B' ? 'bold' : ''} ${it.pt * PT * s}px Arial, Helvetica, sans-serif`;
        if ('letterSpacing' in c) { c.letterSpacing = `${it.esp * it.pt * PT * s}px`; c.fillText(it.s, it.x * s, it.y * s); c.letterSpacing = '0px'; }
        else { let x = it.x; for (const ch of it.s) { c.fillText(ch, x * s, it.y * s); x += anchoTxt(ch, it.pt, it.font) + it.esp * it.pt * PT; } }
      }
      if (it.t === 'bars') { c.fillStyle = rgb(it.color); it.bars.forEach((b) => c.fillRect((it.x + b.x * it.mod) * s, it.y * s, Math.max(0.5, b.w * it.mod * s), it.h * s)); }
    });
  }
  /* PDF vectorial del tamaño de la hoja (para el DTF o para abrir en Corel) */
  function pdfCuello(hoja) {
    const P = (mm) => (mm * 72 / 25.4).toFixed(3);
    const Hh = hoja.h;
    const enc = (str) => { let o = ''; for (const ch of str) { const code = ch.charCodeAt(0); if (ch === '(' || ch === ')' || ch === '\\') o += '\\' + ch; else if (code < 32 || code > 126) o += '\\' + (code > 255 ? 63 : code).toString(8).padStart(3, '0'); else o += ch; } return o; };
    const col = (k, stroke) => `${k.map((x) => x.toFixed(3)).join(' ')} ${stroke ? 'RG' : 'rg'}`;
    let s = '';
    hoja.items.forEach((it) => {
      if (it.t === 'rect') {
        // En el PDF el eje Y va hacia arriba: se invierte con una matriz
        s += `q 2.83465 0 0 -2.83465 0 ${P(Hh)} cm ${it.fill ? col(it.color) : `${col(it.color, true)} ${it.lw} w`} `;
        s += it.r ? rutaRedonda(it.x, it.y, it.w, it.h, it.r) : `${it.x} ${it.y} ${it.w} ${it.h} re`;
        s += ` ${it.fill ? 'f' : 'S'} Q\n`;
      }
      if (it.t === 'txt') s += `BT ${col(it.color)} /${it.font === 'BI' ? 'F3' : it.font === 'B' ? 'F2' : 'F1'} ${it.pt.toFixed(2)} Tf ${(it.esp * it.pt).toFixed(3)} Tc ${P(it.x)} ${P(Hh - it.y)} Td (${enc(it.s)}) Tj ET\n`;
      if (it.t === 'bars') { s += `${col(it.color)}\n`; it.bars.forEach((b) => { s += `${P(it.x + b.x * it.mod)} ${P(Hh - it.y - it.h)} ${P(b.w * it.mod)} ${P(it.h)} re f\n`; }); }
    });
    const objs = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${P(hoja.w)} ${P(Hh)}] /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R >> >> /Contents 4 0 R >>`,
      null,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-BoldOblique /Encoding /WinAnsiEncoding >>',
    ];
    const body = new TextEncoder().encode(s);
    let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offs = [];
    const parts = [];
    let len = 0;
    const pushS = (str) => { const u = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) u[i] = str.charCodeAt(i) & 255; parts.push(u); len += u.length; };
    pushS(out);
    objs.forEach((o, i) => {
      offs.push(len);
      pushS(`${i + 1} 0 obj\n`);
      if (o === null) { pushS(`<< /Length ${body.length} >>\nstream\n`); parts.push(body); len += body.length; pushS('\nendstream'); } else pushS(o);
      pushS('\nendobj\n');
    });
    const xref = len;
    pushS(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  async function renderCuello(el) {
    const modelos = Store.data.modelos;
    if (!cue.modelo || !modeloDe(cue.modelo)) cue.modelo = modelos[0] && modelos[0].id;
    const m = modeloDe(cue.modelo);
    if (!cue.ancho) cue.ancho = Number(cotizador().dtfAncho) || 59;
    const varDe = (mm, c, t) => Store.data.variantes.find((x) => x.modelo_id === mm.id && x.color === c && x.talle === t);
    // Lista a imprimir: todas las cantidades cargadas, de todos los modelos
    const lista = [];
    modelos.forEach((mm) => mm.colores.forEach((c) => mm.talles.forEach((t) => {
      const v = varDe(mm, c.nombre, t);
      const n = v ? Number(cue.cant[v.id]) || 0 : 0;
      for (let i = 0; i < n; i++) lista.push({ v, m: mm });
    })));
    el.innerHTML = head('Códigos de barra', 'Etiquetas para estampar por dentro del cuello, con el código de cada remera. Cargá lo que llegó del proveedor y descargá la hoja para el DTF.',
      `<div class="seg"><button type="button" data-tipo="a4">Etiquetas A4</button><button type="button" class="on" data-tipo="cuello">Cuello (DTF)</button></div>`) + `
      <div class="cu-layout">
        <div class="lbl-controls">
          <section class="box"><h2>Qué etiquetas</h2>
            <div class="form-grid">
              <label class="field"><span class="field-label">Modelo</span><select id="cu-mod">${modelos.map((x) => `<option value="${x.id}" ${x.id === m.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
              <label class="field"><span class="field-label">Ancho del DTF (cm)</span><input type="number" id="cu-ancho" min="20" max="120" value="${cue.ancho}"></label>
            </div>
            <p class="field-help">Cuántas de cada color y talle (por ejemplo, lo que te llegó del proveedor):</p>
            <div class="table-wrap"><table class="tbl cu-grid"><thead><tr><th>Color</th>${m.talles.map((t) => `<th>T${esc(t)}</th>`).join('')}</tr></thead><tbody>
              ${m.colores.map((c) => `<tr><td><span class="color-name"><i style="background:${c.hex}"></i>${esc(c.nombre)}</span></td>${m.talles.map((t) => { const v = varDe(m, c.nombre, t); return `<td>${v ? `<input type="number" min="0" max="500" data-v="${v.id}" value="${cue.cant[v.id] || ''}" aria-label="${esc(c.nombre)} talle ${esc(t)}">` : '–'}</td>`; }).join('')}</tr>`).join('')}
            </tbody></table></div>
            <div class="row-actions" style="justify-content:flex-start">
              <button type="button" class="panel-btn" id="cu-todas">Una de cada combinación (todos los modelos)</button>
              <button type="button" class="panel-btn" id="cu-vaciar">Vaciar</button>
            </div>
            <label class="check"><input type="checkbox" id="cu-fondo" ${cue.fondo ? 'checked' : ''}> Mostrar el color de la remera de fondo (para ver o armar en Corel, no para imprimir)</label>
            <label class="check"><input type="checkbox" id="cu-nom" ${cue.nombres ? 'checked' : ''}> Escribir modelo, color y talle debajo de cada una</label>
          </section>
        </div>
        <section class="box lbl-preview">
          <div class="lbl-preview-head"><h2>${lista.length} ${lista.length === 1 ? 'etiqueta' : 'etiquetas'} · <span id="cu-med"></span></h2></div>
          <div class="cu-scroll"><canvas id="cu-canvas" class="cu-page" width="900" height="400" role="img" aria-label="Vista previa de la hoja de etiquetas de cuello"></canvas></div>
          <div class="row-actions" style="justify-content:stretch"><button type="button" class="download" id="cu-pdf" ${lista.length ? '' : 'disabled'}>↓ Descargar PDF</button></div>
          <p class="field-help">El PDF es vectorial y a tamaño real: se abre en Corel (Importar) o en el programa del DTF. En la vista previa cada etiqueta se ve sobre el color de su remera; el PDF sale sin fondo salvo que marques la casilla.</p>
        </section>
      </div>`;
    try { await loadScript('../vendor/jsbarcode.min.js'); } catch (e) { toast('No se pudo cargar el generador de códigos.', true); return; }
    const hoja = hojaCuello(lista, cue.ancho * 10, cue);
    $('#cu-med', el).textContent = `hoja de ${cue.ancho} × ${(hoja.h / 10).toLocaleString('es-AR', { maximumFractionDigits: 1 })} cm`;
    // En pantalla siempre se ve cada etiqueta sobre el color de su remera (el PDF respeta la casilla)
    pintarCuello($('#cu-canvas', el), cue.fondo ? hoja : hojaCuello(lista, cue.ancho * 10, { ...cue, fondo: true }));
    const re = () => renderEtiquetas(el);
    $$('.seg [data-tipo]', el).forEach((b) => b.addEventListener('click', () => { lbl.tipo = b.dataset.tipo; guardarLbl(); refresh(); }));
    $('#cu-mod', el).addEventListener('change', (e) => { cue.modelo = e.target.value; re(); });
    $('#cu-ancho', el).addEventListener('change', (e) => { cue.ancho = clamp(Math.round(Number(e.target.value) || 59), 20, 120); re(); });
    $$('.cu-grid input', el).forEach((inp) => inp.addEventListener('change', () => { cue.cant[inp.dataset.v] = clamp(Math.round(Number(inp.value) || 0), 0, 500); re(); }));
    $('#cu-todas', el).addEventListener('click', () => { Store.data.variantes.forEach((v) => { cue.cant[v.id] = 1; }); cue.nombres = true; re(); });
    $('#cu-vaciar', el).addEventListener('click', () => { cue.cant = {}; re(); });
    $('#cu-fondo', el).addEventListener('change', (e) => { cue.fondo = e.target.checked; re(); });
    $('#cu-nom', el).addEventListener('change', (e) => { cue.nombres = e.target.checked; re(); });
    $('#cu-pdf', el).addEventListener('click', () => {
      downloadBlob(pdfCuello(hoja), `etiquetas-cuello-${new Date().toISOString().slice(0, 10)}.pdf`);
      toast('PDF listo, a tamaño real.');
    });
  }

  /* Aviso para pasar los códigos al formato nuevo (una sola vez) */
  function avisoCodigos(el) {
    const viejos = Store.data.variantes.filter((v) => /^TE-/i.test(v.codigo)).length;
    if (!viejos) return;
    const ej = Store.data.modelos[0];
    el.insertAdjacentHTML('afterbegin', `<section class="box cod-aviso"><h2>Códigos más fáciles de leer</h2>
      <p>Tus códigos todavía tienen el formato viejo (por ejemplo <b>TE-U-NEG-03</b>). Pasalos al nuevo: <b>${ej ? esc(codigoDe({ sigla: ej.sigla && ej.sigla.length === 4 ? ej.sigla : siglaModelo(ej.nombre) }, { sigla: siglaColor((ej.colores[1] || ej.colores[0]).nombre) }, '3')) : 'UNIS-NEGR-03'}</b>, con 4 letras para el modelo y el color.
      Las etiquetas que ya imprimiste se van a seguir leyendo con la pistola.</p>
      <div class="row-actions" style="justify-content:flex-start"><button type="button" class="download" id="cod-pasar">Pasar ${viejos} códigos al formato nuevo</button></div></section>`);
    $('#cod-pasar', el).addEventListener('click', async (e) => {
      e.currentTarget.disabled = true; e.currentTarget.textContent = 'Actualizando…';
      const n = await pasarCodigosNuevos();
      toast(`Listo: ${n} códigos actualizados.`);
      barrasCache.clear();
      refresh();
    });
  }
  async function renderEtiquetas(el) {
    await renderEtiquetasTipo(el);
    avisoCodigos(el);
  }
  async function renderEtiquetasTipo(el) {
    if (lbl.tipo === 'cuello') return renderCuello(el);
    const modelos = Store.data.modelos;
    const TODOS = lbl.modelo === '__todos';   // todos los modelos seguidos en las mismas hojas
    if (!TODOS && (!lbl.modelo || !modeloDe(lbl.modelo))) { lbl.modelo = modelos[0] && modelos[0].id; lbl.colores = null; lbl.talles = null; }
    const m = TODOS ? modelos[0] : modeloDe(lbl.modelo);
    if (!m) { el.innerHTML = head('Códigos de barra', 'Primero creá un modelo.'); return; }
    if (!TODOS && !lbl.colores) lbl.colores = m.colores.map((c) => c.nombre);
    if (!TODOS && !lbl.talles) lbl.talles = m.talles.slice();
    if (!HOJAS[lbl.hoja]) lbl.hoja = 'a4-24';
    // Orden: por modelo, color y talle, como en el catálogo
    const ordenV = (a, b) => {
      const ma = modeloDe(a.modelo_id), mb = modeloDe(b.modelo_id);
      return modelos.indexOf(ma) - modelos.indexOf(mb)
        || ma.colores.findIndex((c) => c.nombre === a.color) - ma.colores.findIndex((c) => c.nombre === b.color)
        || ma.talles.indexOf(a.talle) - ma.talles.indexOf(b.talle);
    };
    const vars = Store.data.variantes
      .filter((v) => (TODOS ? !!modeloDe(v.modelo_id) : v.modelo_id === m.id && lbl.colores.includes(v.color) && lbl.talles.includes(v.talle)))
      .sort(ordenV);
    const lista = [];
    vars.forEach((v) => { const n = lbl.porStock ? Math.max(0, v.stock) : lbl.copias; for (let i = 0; i < n; i++) lista.push(v); });
    const H = HOJAS[lbl.hoja];
    const porHoja = H.cols * H.rows;

    el.innerHTML = head('Códigos de barra', 'Armá tus etiquetas en hoja A4, mirá cómo quedan y descargá el PDF para imprimir. Después escaneá cada bolsa para cargar el stock.',
      '<div class="seg"><button type="button" class="on" data-tipo="a4">Etiquetas A4</button><button type="button" data-tipo="cuello">Cuello (DTF)</button></div><button type="button" class="panel-btn" data-act="scan">▦ Escanear</button>') + `
      <div class="lbl-layout">
        <div class="lbl-controls">
          <section class="box"><h2>Qué etiquetas</h2>
            <div class="form-grid">
              <label class="field"><span class="field-label">Modelo</span><select id="lb-mod"><option value="__todos" ${TODOS ? 'selected' : ''}>Todos los modelos juntos</option>${modelos.map((x) => `<option value="${x.id}" ${!TODOS && x.id === m.id ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
              <label class="field"><span class="field-label">Copias de cada una</span><input type="number" id="lb-cop" min="1" max="50" value="${lbl.copias}" ${lbl.porStock ? 'disabled' : ''}></label>
              ${TODOS ? `<p class="field-help full">Van todos los modelos, colores y talles seguidos, sin dejar hojas a medias. ${lbl.porStock ? 'Sale una etiqueta por cada remera en stock.' : ''}</p>` : `<div class="field full"><span class="field-label">Colores</span><div class="chip-list" id="lb-col">${m.colores.map((c) => `<button type="button" aria-pressed="${lbl.colores.includes(c.nombre)}" data-c="${esc(c.nombre)}"><span class="color-name"><i style="background:${c.hex}"></i>${esc(c.nombre)}</span></button>`).join('')}</div></div>
              <div class="field full"><span class="field-label">Talles</span><div class="chip-list" id="lb-tal">${m.talles.map((t) => `<button type="button" aria-pressed="${lbl.talles.includes(t)}" data-t="${esc(t)}">T${esc(t)}</button>`).join('')}</div></div>`}
              <label class="check full"><input type="checkbox" id="lb-stock" ${lbl.porStock ? 'checked' : ''}> Una etiqueta por cada remera en stock</label>
            </div>
          </section>
          <section class="box"><h2>Hoja y diseño</h2>
            <div class="form-grid">
              <label class="field full"><span class="field-label">Tipo de hoja A4</span><select id="lb-hoja">${Object.entries(HOJAS).map(([k, h]) => `<option value="${k}" ${k === lbl.hoja ? 'selected' : ''}>${h.label}</option>`).join('')}</select></label>
              <label class="field full"><span class="field-label">Diseño</span><select id="lb-estilo">
                <option value="marca" ${lbl.estilo === 'marca' ? 'selected' : ''}>Colgante con marca: logo, Instagram, WhatsApp y QR a la web</option>
                <option value="clasica" ${lbl.estilo !== 'marca' ? 'selected' : ''}>Clásica: solo para el stock</option></select></label>
              ${lbl.estilo === 'marca' && (H.w < 50 || H.h < 28) ? '<p class="field-help full">Esta hoja es muy chica para la colgante con marca: sale la clásica. Usá la de 24 por hoja (70 × 37 mm).</p>' : ''}
              ${lbl.estilo === 'marca' ? '<p class="field-help full">Sin precio, porque queda colgada en la remera. El extremo derecho de la franja azul queda libre para la pistola etiquetadora.</p>' : `
              <label class="check"><input type="checkbox" id="lb-logo" ${lbl.logo ? 'checked' : ''}> Logo</label>
              <label class="check"><input type="checkbox" id="lb-precio" ${lbl.precio ? 'checked' : ''}> Precio</label>`}
              <label class="check"><input type="checkbox" id="lb-nombre" ${lbl.nombre ? 'checked' : ''}> Nombre del modelo</label>
              <label class="check"><input type="checkbox" id="lb-bordes" ${lbl.bordes || H.bordes ? 'checked' : ''} ${H.bordes ? 'disabled' : ''}> Líneas de corte</label>
              <label class="field"><span class="field-label">Margen de seguridad</span><select id="lb-margen">${[0, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${Number(lbl.margen) === n ? 'selected' : ''}>${n ? `${n} mm${n === 4 ? ' (recomendado)' : ''}` : 'Sin margen'}</option>`).join('')}</select></label>
              <p class="field-help full">Achica el diseño hacia adentro de cada etiqueta, porque la mayoría de las impresoras deja sin imprimir 3 a 5 mm del borde de la hoja. Si igual se corta algo, subilo a 5 o 6 mm.</p>
              <label class="field"><span class="field-label">Empezar en la etiqueta N°</span><input type="number" id="lb-desde" min="1" max="${porHoja}" value="${lbl.desde}"></label>
            </div>
            <details style="margin-top:8px"><summary><b>Ajuste fino de la impresora</b></summary>
              <div class="form-grid" style="margin-top:8px">
                <label class="field"><span class="field-label">Mover a la derecha (mm)</span><input type="number" id="lb-ax" step="0.5" value="${lbl.ajusteX}"></label>
                <label class="field"><span class="field-label">Mover hacia abajo (mm)</span><input type="number" id="lb-ay" step="0.5" value="${lbl.ajusteY}"></label>
              </div>
              <p class="field-help">Imprimí una hoja de prueba en papel común, ponela sobre la hoja de etiquetas a contraluz y corregí acá si quedó corrida. Usá números negativos para mover a la izquierda o hacia arriba.</p>
            </details>
            <p class="field-help">«Empezar en la etiqueta N°» sirve para aprovechar una hoja que ya usaste en parte.</p>
          </section>
        </div>
        <section class="box lbl-preview">
          <div class="lbl-preview-head">
            <h2>${lista.length} ${lista.length === 1 ? 'etiqueta' : 'etiquetas'} · <span id="lb-npag"></span></h2>
            <div class="lbl-pager"><button type="button" class="icon-btn" id="lb-prev" aria-label="Página anterior">‹</button><span id="lb-pag"></span><button type="button" class="icon-btn" id="lb-next" aria-label="Página siguiente">›</button></div>
          </div>
          <canvas id="lb-canvas" class="lbl-page" width="840" height="1188" role="img" aria-label="Vista previa de la hoja de etiquetas"></canvas>
          <div class="row-actions" style="justify-content:stretch">
            <button type="button" class="download" id="lb-pdf" ${lista.length ? '' : 'disabled'}>↓ Descargar PDF para imprimir</button>
          </div>
          <p class="field-help">Al imprimir elegí <b>tamaño real / 100 %</b> (no «ajustar a la página»). En el celular podés abrir el PDF y mandarlo a la impresora desde Compartir → Imprimir.</p>
        </section>
      </div>`;

    try {
      await loadScript('../vendor/jsbarcode.min.js');
      if (lbl.estilo === 'marca') await loadScript('../vendor/qrcode.js');
    } catch (e) { $('#lb-npag', el).textContent = 'no se pudo cargar el generador de códigos'; return; }
    const logo = lbl.logo || lbl.estilo === 'marca' ? await cargarLogo() : null;
    const pages = lista.length ? paginar(lista, m, lbl) : [];
    lbl.pagina = clamp(lbl.pagina || 0, 0, Math.max(0, pages.length - 1));
    const cv = $('#lb-canvas', el);
    const pintar = () => {
      $('#lb-npag', el).textContent = `${pages.length || 0} ${pages.length === 1 ? 'hoja' : 'hojas'}`;
      $('#lb-pag', el).textContent = pages.length ? `Hoja ${lbl.pagina + 1} de ${pages.length}` : '';
      $('#lb-prev', el).disabled = lbl.pagina <= 0;
      $('#lb-next', el).disabled = lbl.pagina >= pages.length - 1;
      const ctx = cv.getContext('2d');
      if (!pages.length) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.fillStyle = '#888'; ctx.font = '24px Arial'; ctx.textAlign = 'center'; ctx.fillText('Elegí al menos un color y un talle', cv.width / 2, cv.height / 2); ctx.textAlign = 'start'; return; }
      pintarPagina(cv, pages[lbl.pagina], logo);
      // Contorno suave de las etiquetas de la hoja (solo en pantalla)
      const s = cv.width / A4.w;
      ctx.save(); ctx.strokeStyle = 'rgba(13,79,163,.18)'; ctx.lineWidth = 1;
      for (let r = 0; r < H.rows; r++) for (let c = 0; c < H.cols; c++) ctx.strokeRect((H.left + c * (H.w + H.gapX) + Number(lbl.ajusteX)) * s, (H.top + r * (H.h + H.gapY) + Number(lbl.ajusteY)) * s, H.w * s, H.h * s);
      ctx.restore();
    };
    pintar();

    const re = () => { guardarLbl(); renderEtiquetas(el); };
    $('#lb-prev', el).addEventListener('click', () => { lbl.pagina--; pintar(); });
    $('#lb-next', el).addEventListener('click', () => { lbl.pagina++; pintar(); });
    $('#lb-mod', el).addEventListener('change', (e) => { lbl.modelo = e.target.value; lbl.colores = null; lbl.talles = null; re(); });
    $('#lb-cop', el).addEventListener('change', (e) => { lbl.copias = clamp(Math.round(Number(e.target.value) || 1), 1, 50); re(); });
    $('#lb-stock', el).addEventListener('change', (e) => { lbl.porStock = e.target.checked; re(); });
    $('#lb-hoja', el).addEventListener('change', (e) => { lbl.hoja = e.target.value; lbl.desde = 1; lbl.pagina = 0; re(); });
    $('#lb-estilo', el).addEventListener('change', (e) => { lbl.estilo = e.target.value; re(); });
    [['#lb-logo', 'logo'], ['#lb-nombre', 'nombre'], ['#lb-precio', 'precio'], ['#lb-bordes', 'bordes']].forEach(([sel, k]) => { const c = $(sel, el); if (c) c.addEventListener('change', (e) => { lbl[k] = e.target.checked; re(); }); });
    $('#lb-margen', el).addEventListener('change', (e) => { lbl.margen = Number(e.target.value) || 0; re(); });
    $('#lb-desde', el).addEventListener('change', (e) => { lbl.desde = clamp(Math.round(Number(e.target.value) || 1), 1, porHoja); re(); });
    $('#lb-ax', el).addEventListener('change', (e) => { lbl.ajusteX = clamp(Number(e.target.value) || 0, -15, 15); re(); });
    $('#lb-ay', el).addEventListener('change', (e) => { lbl.ajusteY = clamp(Number(e.target.value) || 0, -15, 15); re(); });
    $$('#lb-col button', el).forEach((b) => b.addEventListener('click', () => { const c = b.dataset.c; lbl.colores = lbl.colores.includes(c) ? lbl.colores.filter((x) => x !== c) : [...lbl.colores, c]; lbl.pagina = 0; re(); }));
    $$('#lb-tal button', el).forEach((b) => b.addEventListener('click', () => { const t = b.dataset.t; lbl.talles = lbl.talles.includes(t) ? lbl.talles.filter((x) => x !== t) : [...lbl.talles, t]; lbl.pagina = 0; re(); }));
    el.querySelector('[data-act="scan"]').addEventListener('click', openScanner);
    $$('.seg [data-tipo]', el).forEach((b) => b.addEventListener('click', () => { lbl.tipo = b.dataset.tipo; guardarLbl(); refresh(); }));
    $('#lb-pdf', el).addEventListener('click', () => {
      const blob = pdfEtiquetas(pages, logo);
      downloadBlob(blob, `etiquetas-${TODOS ? 'todas' : m.sigla || 'remeras'}-${new Date().toISOString().slice(0, 10)}.pdf`);
      toast('PDF listo. Imprimilo al 100 % en hoja A4.');
    });
  }

  /* =========================================================
     9. COTIZADOR DTF
     ========================================================= */
  const quote = { modelo_id: null, prendas: 1, base: null, diseno: false, estampas: [{ zona: 'Pecho', ancho: 10, alto: 10, cantidad: 1 }] };
  const PRESETS = [['Logo pecho', 9, 9, 'Pecho'], ['Pecho 10×10', 10, 10, 'Pecho'], ['A4', 21, 29.7, 'Frente completo'], ['Espalda 28×35', 28, 35, 'Espalda'], ['A3', 29.7, 42, 'Espalda'], ['Manga 8×8', 8, 8, 'Manga']];

  function calcular(cfg, q) {
    const m = modeloDe(q.modelo_id);
    const costoCm2 = cfg.metro / (cfg.ancho * 100) * (1 + cfg.merma / 100);
    const precioCm2 = costoCm2 * (1 + cfg.ganancia / 100);
    const base = q.base ?? (m ? m.precio : 0);
    const est = q.estampas.map((e) => {
      const area = (Number(e.ancho) || 0) * (Number(e.alto) || 0);
      const unit = area > 0 ? roundUp(area * precioCm2 + cfg.fijo, cfg.redondeo) : 0;
      return { ...e, area, unit, costo: area * costoCm2 };
    });
    const estPorPrenda = est.reduce((a, e) => a + e.unit * (Number(e.cantidad) || 1), 0);
    const porPrenda = base + estPorPrenda;
    const diseno = q.diseno ? cfg.diseno : 0;
    const prendas = Math.max(1, Number(q.prendas) || 1);
    const total = porPrenda * prendas + diseno;
    const costoRemeras = (m ? m.costo : 0) * prendas;
    const costoDtf = est.reduce((a, e) => a + e.costo * (Number(e.cantidad) || 1), 0) * prendas;
    return { costoCm2, precioCm2, base, est, estPorPrenda, porPrenda, diseno, prendas, total, costoRemeras, costoDtf, ganancia: total - costoRemeras - costoDtf };
  }

  let cfgTimer = 0;
  function renderCotizador(el) {
    const cfg = cotizador();
    if (!quote.modelo_id || !modeloDe(quote.modelo_id)) quote.modelo_id = (Store.data.modelos[0] || {}).id;
    el.innerHTML = head('Cotizador DTF', 'Precio de la remera + cada estampa según sus centímetros cuadrados. Ajustá tus costos abajo y se recalcula solo.') + `
      <div class="quote">
        <div style="display:grid;gap:14px">
          <details class="box" id="q-cfg" open><summary><b>Precios de las estampas: tus costos y rentabilidad</b></summary>
            <p class="field-help" style="margin-top:6px">Estos valores los usa también la tienda online. Los cambios se guardan solos.</p>
            <div class="form-grid" style="margin-top:10px">
              <label class="field"><span class="field-label">Precio del metro de DTF ($)</span><input type="number" data-c="metro" min="0" step="100" value="${cfg.metro}"></label>
              <label class="field"><span class="field-label">Ancho del rollo (cm)</span><input type="number" data-c="ancho" min="10" step="1" value="${cfg.ancho}"></label>
              <label class="field"><span class="field-label">Merma por separaciones (%)</span><input type="number" data-c="merma" min="0" max="100" value="${cfg.merma}"></label>
              <label class="field"><span class="field-label">Rentabilidad sobre el DTF (%)</span><input type="number" data-c="ganancia" min="0" max="2000" value="${cfg.ganancia}"></label>
              <label class="field"><span class="field-label">Fijo por estampa ($)</span><input type="number" data-c="fijo" min="0" step="100" value="${cfg.fijo}"></label>
              <label class="field"><span class="field-label">Armado del diseño ($)</span><input type="number" data-c="diseno" min="0" step="100" value="${cfg.diseno}"></label>
              <label class="field"><span class="field-label">Estampado en prenda del cliente ($ c/u)</span><input type="number" data-c="servicio" min="0" step="100" value="${cfg.servicio}"></label>
              <label class="field"><span class="field-label">Redondear a ($)</span><select data-c="redondeo">${[1, 100, 500, 1000].map((r) => `<option value="${r}" ${r === cfg.redondeo ? 'selected' : ''}>${r === 1 ? 'Sin redondeo' : money(r)}</option>`).join('')}</select></label>
            </div>
            <p class="field-help">El fijo por estampa cubre el planchado y tu tiempo. La merma cubre los espacios entre estampas en el film.</p>
            <h3 style="margin:14px 0 6px;font-size:15px">Así quedan tus estampas</h3>
            <div class="table-wrap"><table class="tbl" id="q-tabla"></table></div>
          </details>
          <details class="box" id="q-dtf"><summary><b>DTF a la venta</b> · página «Imprimí tu DTF»</summary>
            <p class="field-help" style="margin-top:6px">Cómo se vende el DTF solo en la tienda. Si cambiás de impresora, cambiá el ancho acá y listo.</p>
            <div class="form-grid" style="margin-top:8px">
              <label class="field full"><span class="field-label">Cómo se cobra</span><select data-cs="dtfModo"><option value="metro" ${cfg.dtfModo !== 'sueltas' ? 'selected' : ''}>Por metro de lienzo</option><option value="sueltas" ${cfg.dtfModo === 'sueltas' ? 'selected' : ''}>Por estampa suelta (según su tamaño)</option></select></label>
              <label class="field"><span class="field-label">Ancho del lienzo (cm)</span><input type="number" data-c="dtfAncho" min="10" max="200" step="0.5" value="${cfg.dtfAncho}"></label>
              ${cfg.dtfModo === 'sueltas' ? `
              <label class="field"><span class="field-label">Fijo por estampa suelta ($)</span><input type="number" data-c="dtfFijo" min="0" step="100" value="${cfg.dtfFijo}"></label>
              <label class="field"><span class="field-label">Pedido mínimo ($, 0 = sin mínimo)</span><input type="number" data-c="dtfMinimo" min="0" step="500" value="${cfg.dtfMinimo}"></label>` : `
              <label class="field"><span class="field-label">Largo mínimo (cm)</span><input type="number" data-c="dtfMin" min="10" step="10" value="${cfg.dtfMin}"></label>
              <label class="field"><span class="field-label">Aumenta de a (cm)</span><input type="number" data-c="dtfPaso" min="1" step="5" value="${cfg.dtfPaso}"></label>
              <label class="field"><span class="field-label">Precio de venta del metro ($)</span><input type="number" data-c="dtfMetro" min="0" step="500" value="${cfg.dtfMetro || ''}" placeholder="${money(Math.ceil(cfg.metro * (1 + cfg.ganancia / 100) / 500) * 500)} (automático)"></label>`}
            </div>
            <p class="field-help" id="q-dtf-ej"></p>
          </details>
          <details class="box" id="q-uv"><summary><b>Stickers UV a la venta</b> · página «Stickers UV»</summary>
            <p class="field-help" style="margin-top:6px">Cómo se venden los stickers DTF UV en la tienda. Usa la misma merma, rentabilidad y redondeo de arriba.</p>
            <div class="form-grid" style="margin-top:8px">
              <label class="field full"><span class="field-label">Cómo se cobra</span><select data-cs="uvModo"><option value="sueltas" ${cfg.uvModo !== 'metro' ? 'selected' : ''}>Por sticker (según su tamaño)</option><option value="metro" ${cfg.uvModo === 'metro' ? 'selected' : ''}>Por metro de lienzo</option></select></label>
              <label class="field"><span class="field-label">Te cuesta el metro de film UV ($)</span><input type="number" data-c="uvCosto" min="0" step="500" value="${cfg.uvCosto}"></label>
              <label class="field"><span class="field-label">Ancho del rollo UV (cm)</span><input type="number" data-c="uvRollo" min="5" max="200" step="0.5" value="${cfg.uvRollo}"></label>
              <label class="field"><span class="field-label">Ancho útil que vendés (cm)</span><input type="number" data-c="uvAncho" min="5" max="200" step="0.5" value="${cfg.uvAncho}"></label>
              ${cfg.uvModo !== 'metro' ? `
              <label class="field"><span class="field-label">Fijo por sticker ($)</span><input type="number" data-c="uvFijo" min="0" step="50" value="${cfg.uvFijo}"></label>
              <label class="field"><span class="field-label">Pedido mínimo ($, 0 = sin mínimo)</span><input type="number" data-c="uvMinimo" min="0" step="500" value="${cfg.uvMinimo}"></label>` : `
              <label class="field"><span class="field-label">Largo mínimo (cm)</span><input type="number" data-c="uvMin" min="10" step="5" value="${cfg.uvMin}"></label>
              <label class="field"><span class="field-label">Aumenta de a (cm)</span><input type="number" data-c="uvPaso" min="1" step="5" value="${cfg.uvPaso}"></label>
              <label class="field"><span class="field-label">Precio de venta del metro ($)</span><input type="number" data-c="uvMetro" min="0" step="500" value="${cfg.uvMetro || ''}" placeholder="${money(Math.ceil(cfg.uvCosto * (1 + cfg.ganancia / 100) / 500) * 500)} (automático)"></label>`}
            </div>
            <p class="field-help" id="q-uv-ej"></p>
          </details>
          <section class="box"><h2>Prendas</h2>
            <div class="form-grid">
              <label class="field"><span class="field-label">Modelo</span><select id="q-mod">${Store.data.modelos.map((m) => `<option value="${m.id}" ${m.id === quote.modelo_id ? 'selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>
              <label class="field"><span class="field-label">Cantidad de prendas</span><input type="number" id="q-pr" min="1" value="${quote.prendas}" inputmode="numeric"></label>
              <label class="field"><span class="field-label">Precio de la remera ($)</span><input type="number" id="q-base" min="0" step="100" value="${quote.base ?? (modeloDe(quote.modelo_id) || {}).precio ?? 0}"></label>
              <label class="check"><input type="checkbox" id="q-dis" ${quote.diseno ? 'checked' : ''}> Cobrar el armado del diseño (${money(cfg.diseno)})</label>
            </div>
          </section>
          <section class="box"><h2>Estampas por prenda</h2>
            <div class="chip-list" id="q-presets">${PRESETS.map(([n], i) => `<button type="button" data-i="${i}">＋ ${n}</button>`).join('')}</div>
            <div id="q-est"></div>
            <button type="button" class="panel-btn" id="q-add">＋ Estampa a medida</button>
          </section>
        </div>
        <aside class="box quote-total" aria-live="polite" id="q-out"></aside>
      </div>`;

    const drawEst = () => {
      const r = calcular(cotizador(), quote);
      $('#q-est', el).innerHTML = quote.estampas.map((e, i) => `<div class="stamp-row" data-i="${i}">
        <label>Zona<select data-k="zona">${ZONAS.map((z) => `<option ${z === e.zona ? 'selected' : ''}>${z}</option>`).join('')}</select></label>
        <label>Ancho cm<input type="number" data-k="ancho" min="0" step="0.1" value="${e.ancho}" inputmode="decimal"></label>
        <label>Alto cm<input type="number" data-k="alto" min="0" step="0.1" value="${e.alto}" inputmode="decimal"></label>
        <label>Por prenda<input type="number" data-k="cantidad" min="1" value="${e.cantidad}" inputmode="numeric"></label>
        <button type="button" class="icon-btn danger" aria-label="Quitar estampa">✕</button>
        <small class="field-help" style="grid-column:1/-1;margin:0">${num(r.est[i].area, 1)} cm² → <b>${money(r.est[i].unit)}</b> cada una</small></div>`).join('') || '<p class="field-help">Sin estampas: solo la remera lisa.</p>';
      $$('.stamp-row', el).forEach((row) => {
        const i = Number(row.dataset.i);
        $$('[data-k]', row).forEach((inp) => inp.addEventListener('change', () => { quote.estampas[i][inp.dataset.k] = inp.dataset.k === 'zona' ? inp.value : Number(inp.value); drawEst(); }));
        row.querySelector('button').addEventListener('click', () => { quote.estampas.splice(i, 1); drawEst(); });
      });
      drawOut();
    };
    // Tabla de referencia: costo, precio y ganancia por tamaño de estampa
    const drawTabla = () => {
      const c = cotizador();
      const costoCm2 = c.metro / (c.ancho * 100) * (1 + c.merma / 100);
      const precioCm2 = costoCm2 * (1 + c.ganancia / 100);
      const filas = [['Logo pecho', 9, 9], ['Chica', 15, 15], ['Mediana', 20, 20], ['Grande', 28, 28], ['Máxima espalda', 30, 40]];
      $('#q-tabla', el).innerHTML = `<thead><tr><th>Estampa</th><th class="num">Te cuesta</th><th class="num">Cobrás</th><th class="num">Ganás</th></tr></thead><tbody>${filas.map(([n, w, h]) => {
        const costo = w * h * costoCm2;
        const precio = roundUp(w * h * precioCm2 + c.fijo, c.redondeo);
        return `<tr><td>${n} <small style="color:var(--muted)">${w}×${h} cm</small></td><td class="num">${money(costo)}</td><td class="num"><b>${money(precio)}</b></td><td class="num">${money(precio - costo)}</td></tr>`;
      }).join('')}</tbody>`;
    };
    const drawDtf = () => {
      const c = cotizador();
      const ej = $('#q-dtf-ej', el);
      if (!ej) return;
      if (c.dtfModo === 'sueltas') {
        const cm2 = c.metro / (c.ancho * 100) * (1 + c.merma / 100) * (1 + c.ganancia / 100);
        const pr = (w, h) => roundUp(w * h * cm2 + (Number(c.dtfFijo) || 0), c.redondeo);
        ej.innerHTML = `Ejemplos: logo 9×9 cm <b>${money(pr(9, 9))}</b> · 20×20 cm <b>${money(pr(20, 20))}</b> · ${Math.min(28, c.dtfAncho - 1)}×28 cm <b>${money(pr(Math.min(28, c.dtfAncho - 1), 28))}</b>. Usa el mismo precio por cm² del cotizador.`;
      } else {
        const pm = Number(c.dtfMetro) || Math.ceil(c.metro * (1 + c.ganancia / 100) / 500) * 500;
        const costo = c.metro * (Number(c.dtfAncho) || 59) / (Number(c.ancho) || 60);
        ej.innerHTML = `Ejemplos: ${(c.dtfMin / 100).toLocaleString('es-AR')} m <b>${money(pm * c.dtfMin / 100)}</b> · ${((c.dtfMin + c.dtfPaso) / 100).toLocaleString('es-AR')} m <b>${money(pm * (c.dtfMin + c.dtfPaso) / 100)}</b>. Cada metro te cuesta ${money(costo)} y ganás ${money(pm - costo)}.`;
      }
    };
    // Ejemplos de precios de los stickers UV
    const drawUv = () => {
      const c = cotizador();
      const ej = $('#q-uv-ej', el);
      if (!ej) return;
      const costoCm2 = (Number(c.uvCosto) || 0) / ((Number(c.uvRollo) || 27) * 100) * (1 + c.merma / 100);
      if (c.uvModo !== 'metro') {
        const pr = (w, h) => roundUp(w * h * costoCm2 * (1 + c.ganancia / 100) + (Number(c.uvFijo) || 0), c.redondeo);
        ej.innerHTML = `Ejemplos: 5×5 cm <b>${money(pr(5, 5))}</b> (te cuesta ${money(25 * costoCm2)}) · 8×8 cm <b>${money(pr(8, 8))}</b> · 10×10 cm <b>${money(pr(10, 10))}</b>.`;
      } else {
        const pm = Number(c.uvMetro) || Math.ceil(c.uvCosto * (1 + c.ganancia / 100) / 500) * 500;
        const costo = c.uvCosto * (Number(c.uvAncho) || 26) / (Number(c.uvRollo) || 27);
        ej.innerHTML = `Ejemplos: ${(c.uvMin / 100).toLocaleString('es-AR')} m <b>${money(pm * c.uvMin / 100)}</b> · 1 m <b>${money(pm)}</b>. Cada metro te cuesta ${money(costo)} y tu rentabilidad es ${money(pm - costo)}.`;
      }
    };
    const drawOut = () => {
      drawTabla();
      drawDtf();
      drawUv();
      const r = calcular(cotizador(), quote);
      $('#q-out', el).innerHTML = `<small class="eyebrow" style="display:block">Total a cobrar</small><span class="big">${money(r.total)}</span>
        <dl class="breakdown">
          <div><dt>Por prenda</dt><dd>${money(r.porPrenda)}</dd></div>
          <div><dt>Remera${r.prendas > 1 ? `s (${r.prendas} × ${money(r.base)})` : ''}</dt><dd>${money(r.base * r.prendas)}</dd></div>
          <div><dt>Estampas</dt><dd>${money(r.estPorPrenda * r.prendas)}</dd></div>
          ${r.diseno ? `<div><dt>Armado del diseño</dt><dd>${money(r.diseno)}</dd></div>` : ''}
          <hr>
          <div><dt>Costo remeras</dt><dd>− ${money(r.costoRemeras)}</dd></div>
          <div><dt>Costo DTF</dt><dd>− ${money(r.costoDtf)}</dd></div>
          <div class="profit"><dt><b>Tu rentabilidad</b></dt><dd>${money(r.ganancia)}</dd></div>
        </dl>
        <p class="field-help">DTF: te cuesta ${money(r.costoCm2 * 100)} cada 100 cm² (${num(r.costoCm2)} $/cm²) y lo cobrás ${num(r.precioCm2)} $/cm² + ${money(cotizador().fijo)} por estampa.</p>
        <div class="row-actions" style="justify-content:stretch"><button type="button" class="panel-btn" id="q-wa">Copiar para WhatsApp</button><button type="button" class="download" id="q-ped">Crear pedido</button></div>`;
      $('#q-wa', el).addEventListener('click', async () => {
        const m = modeloDe(quote.modelo_id);
        const lines = [`*Presupuesto Tu Estampa SF*`, `${r.prendas} × ${m ? m.nombre : 'Remera'} — ${money(r.base)} c/u`];
        r.est.forEach((e) => lines.push(`• Estampa ${e.zona.toLowerCase()} ${num(e.ancho, 1)}×${num(e.alto, 1)} cm${e.cantidad > 1 ? ` (×${e.cantidad})` : ''}: ${money(e.unit)}`));
        if (r.diseno) lines.push(`• Armado del diseño: ${money(r.diseno)}`);
        lines.push(`Por prenda: ${money(r.porPrenda)}`, `*Total: ${money(r.total)}*`);
        const text = lines.join('\n');
        try { await navigator.clipboard.writeText(text); toast('Presupuesto copiado. Pegalo en WhatsApp.'); }
        catch (e) { openModal('Presupuesto', `<textarea style="width:100%;min-height:200px" readonly>${esc(text)}</textarea>`, (b) => b.querySelector('textarea').select()); }
      });
      $('#q-ped', el).addEventListener('click', () => pedidoForm({ modelo_id: quote.modelo_id, cantidad: r.prendas, estampas: quote.estampas.map((e) => ({ ...e })), total: r.total, notas: r.diseno ? 'Incluye armado del diseño.' : '' }));
    };

    $('#q-mod', el).addEventListener('change', (e) => { quote.modelo_id = e.target.value; quote.base = null; refresh(); });
    $('#q-pr', el).addEventListener('input', (e) => { quote.prendas = Math.max(1, Number(e.target.value) || 1); drawOut(); });
    $('#q-base', el).addEventListener('input', (e) => { quote.base = Number(e.target.value) || 0; drawOut(); });
    $('#q-dis', el).addEventListener('change', (e) => { quote.diseno = e.target.checked; drawOut(); });
    $('#q-add', el).addEventListener('click', () => { quote.estampas.push({ zona: 'Otra', ancho: 10, alto: 10, cantidad: 1 }); drawEst(); });
    $$('#q-presets button', el).forEach((b) => b.addEventListener('click', () => {
      const [, w, h, z] = PRESETS[Number(b.dataset.i)];
      quote.estampas.push({ zona: z, ancho: w, alto: h, cantidad: 1 });
      drawEst();
    }));
    $$('[data-cs]', el).forEach((sel) => sel.addEventListener('change', async () => {
      const c = cotizador();
      c[sel.dataset.cs] = sel.value;
      Store.data.config.cotizador = c;
      await Store.setConfig('cotizador', c);
      const abierto = $('#q-dtf', el).open, abiertoUv = $('#q-uv', el).open;
      refresh();
      if (abierto) $('#q-dtf').open = true;
      if (abiertoUv) $('#q-uv').open = true;
    }));
    // Anchos que no pueden pasar al del rollo (si no, el costo del film sale mal)
    const LIMITES = { uvAncho: ['uvRollo', 'el ancho del rollo UV'], dtfAncho: ['ancho', 'el ancho del rollo DTF'] };
    const avisoCampo = (inp, txt) => {
      let a = inp.parentElement.querySelector('.cz-aviso');
      if (!txt) { if (a) a.remove(); inp.removeAttribute('aria-invalid'); return; }
      if (!a) { a = document.createElement('small'); a.className = 'cz-aviso'; inp.insertAdjacentElement('afterend', a); }
      a.textContent = txt; inp.setAttribute('aria-invalid', 'true');
    };
    $$('[data-c]', el).forEach((inp) => inp.addEventListener('input', () => {
      const c = cotizador();
      const k = inp.dataset.c, val = Number(inp.value) || 0;
      if ((k === 'uvRollo' || k === 'ancho') && val < 10) { avisoCampo(inp, 'Es el ancho del rollo de film: tiene que ser de al menos 10 cm (el UV suele ser 27 o 30; el DTF, 60).'); return; }
      if (k === 'uvRollo' || k === 'ancho') avisoCampo(inp, '');
      if (LIMITES[k]) {
        const [rk, nombre] = LIMITES[k], rollo = Number(c[rk]) || 0;
        if (rollo && (val > rollo || val < 5)) { avisoCampo(inp, val > rollo ? `No puede ser más que ${nombre} (${rollo} cm). Lo normal es ${Math.max(5, rollo - 1)} cm.` : 'Tiene que ser de al menos 5 cm.'); return; }
        avisoCampo(inp, '');
      }
      c[k] = val;
      Store.data.config.cotizador = c;
      drawEst();
      clearTimeout(cfgTimer);
      cfgTimer = setTimeout(async () => {
        try { await Store.setConfig('cotizador', c); toast('✓ Cambios del cotizador guardados.'); }
        catch (err) { toast('No se pudo guardar el cotizador: ' + (err.message || err), true); }
      }, 800);
    }));
    drawEst();
  }

  /* =========================================================
     10. MODELOS Y PRECIOS
     ========================================================= */
  const telaDe = (m) => (((Store.data.config.tienda || {}).telas || {})[m.id]) || 'algodon';
  function renderModelos(el) {
    el.innerHTML = head('Modelos y precios', 'Cada modelo tiene sus colores, talles, costo y precio. Al agregar colores o talles se crean solos los códigos de barra nuevos.',
      '<button type="button" class="panel-btn primary" data-act="new">＋ Nuevo modelo</button>') + `
      <div class="grid-2">${Store.data.modelos.map((m) => {
        const margen = m.costo ? Math.round((m.precio - m.costo) / m.costo * 100) : 0;
        const stock = Store.data.variantes.filter((v) => v.modelo_id === m.id).reduce((a, v) => a + v.stock, 0);
        const visible = m.activo !== false;
        return `<section class="box ${visible ? '' : 'is-off'}"><h2>${esc(m.nombre)} <small class="field-help">· sigla ${esc(m.sigla)}</small>${visible ? '' : ' <span class="badge st-cancelado">Oculto en la tienda</span>'}</h2>
          <label class="tienda-switch"><input type="checkbox" data-vis="${m.id}" ${visible ? 'checked' : ''}><span>Mostrar en la tienda</span></label>
          <p class="field-help" style="margin:4px 0 8px">${visible ? 'Los clientes lo ven y lo pueden pedir.' : 'Los clientes no lo ven. Sigue en el stock, la consulta rápida y los pedidos que cargás vos.'}</p>
          ${(() => {
            const tela = telaDe(m), tec = tela === 'poliester' ? 'sublimacion' : 'dtf';
            const oscuros = tela === 'poliester' ? m.colores.filter((c) => !TENeg.esClaro(c.hex)) : [];
            return `<label class="field mf-tela"><span class="field-label">Tela · técnica en la tienda</span>
              <select data-tela="${m.id}"><option value="algodon" ${tela === 'algodon' ? 'selected' : ''}>Algodón → Estampado DTF</option><option value="mezcla" ${tela === 'mezcla' ? 'selected' : ''}>Mezcla → Estampado DTF</option><option value="poliester" ${tela === 'poliester' ? 'selected' : ''}>Poliéster → Sublimado (solo colores claros)</option></select></label>
              ${oscuros.length ? `<p class="field-help">Para sublimar, la tienda ofrece solo los colores claros. No se muestran: ${oscuros.map((c) => esc(c.nombre)).join(', ')}.</p>` : ''}`;
          })()}
          <dl class="breakdown">
            <div><dt>Costo</dt><dd>${money(m.costo)}</dd></div>
            <div><dt>Precio base (sin estampa)</dt><dd>${money(m.precio)}</dd></div>
            <div class="profit"><dt>Rentabilidad por remera</dt><dd>${money(m.precio - m.costo)} (${margen} %)</dd></div>
            <div><dt>En stock</dt><dd>${stock} u.</dd></div>
          </dl>
          <p class="chip-list" style="margin:10px 0">${m.colores.map((c) => `<span class="color-name" style="font-size:12px"><i style="background:${c.hex}"></i>${esc(c.nombre)}</span>`).join(' ')}</p>
          <p class="field-help">Talles: ${m.talles.map((t) => esc(talleTxt(t))).join(', ')}</p>
          ${gruposTalle(m).length ? `<dl class="breakdown" style="margin-top:8px">${gruposTalle(m).map((g) => `<div><dt>${g.ts.length > 1 ? `Talles ${esc(g.ts[0])} al ${esc(g.ts[g.ts.length - 1])}` : `Talle ${esc(g.ts[0])}`}</dt><dd>costo ${money(g.costo)} · venta ${money(g.precio)}</dd></div>`).join('')}</dl>` : ''}
          <div class="row-actions"><button type="button" class="panel-btn" data-edit="${m.id}">Editar</button></div>
        </section>`;
      }).join('')}</div>`;
    el.querySelector('[data-act="new"]').addEventListener('click', () => modeloForm());
    $$('[data-edit]', el).forEach((b) => b.addEventListener('click', () => modeloForm(b.dataset.edit)));
    // Tela del modelo: se guarda en la configuración de la tienda (la tienda elige técnica y colores)
    $$('[data-tela]', el).forEach((sel) => sel.addEventListener('change', async () => {
      const t = Store.data.config.tienda || {};   // siempre la configuración actual
      await Store.setConfig('tienda', { ...t, telas: { ...(t.telas || {}), [sel.dataset.tela]: sel.value } });
      toast(sel.value === 'poliester' ? 'Guardado: en la tienda va sublimado y con colores claros.' : 'Guardado: en la tienda va con estampado DTF.');
      refresh();
    }));
    // Mostrar u ocultar el modelo en la tienda (no toca el stock)
    $$('[data-vis]', el).forEach((c) => c.addEventListener('change', async () => {
      const m = modeloDe(c.dataset.vis);
      c.disabled = true;
      try {
        await Store.save('modelos', { ...m, activo: c.checked });
        toast(c.checked ? `${m.nombre}: ahora se ve en la tienda.` : `${m.nombre}: oculto en la tienda (sigue en el stock).`);
      } catch (err) { toast('No se pudo guardar: ' + (err.message || err), true); }
      refresh();
    }));
  }

  function modeloForm(id) {
    const m0 = id ? modeloDe(id) : null;
    const colores = m0 ? m0.colores.map((c) => ({ ...c })) : COLORES_INICIALES.slice(0, 2).map((c) => ({ ...c }));
    openModal(m0 ? `Editar ${m0.nombre}` : 'Nuevo modelo', `
      <div class="form-grid">
        <label class="field"><span class="field-label">Nombre</span><input type="text" id="mf-nom" maxlength="40" value="${esc(m0 ? m0.nombre : 'Remera oversize')}"></label>
        <label class="field"><span class="field-label">Sigla para el código (4 letras, ej. OVER, UNIS)</span><input type="text" id="mf-sig" maxlength="4" value="${esc(m0 ? m0.sigla : '')}" placeholder="OVER"></label>
        <label class="field"><span class="field-label">Costo ($)</span><input type="number" id="mf-cos" min="0" step="100" value="${m0 ? m0.costo : 9000}"></label>
        <label class="field"><span class="field-label">Precio base de venta ($)</span><input type="number" id="mf-pre" min="0" step="100" value="${m0 ? m0.precio : 20000}"></label>
        <label class="field full"><span class="field-label">Talles (separados por coma)</span><input type="text" id="mf-tal" value="${esc((m0 ? m0.talles : TALLES_INICIALES).join(', '))}"></label>
        <div class="field full"><span class="field-label">Colores</span><div id="mf-col"></div><button type="button" class="panel-btn" id="mf-add">＋ Agregar color</button></div>
        <details class="field full mf-talles" ${m0 && m0.talles.some((t) => ajusteTalle(m0, t).costo > 0 || ajusteTalle(m0, t).precio > 0) ? 'open' : ''}>
          <summary><b>Precio distinto por talle</b> (opcional, por ejemplo del 6 en adelante)</summary>
          <p class="field-help">Dejá vacío para usar el costo y precio del modelo. Lo que cargues se usa en la tienda, los pedidos, el stock y los resultados.</p>
          <div class="mf-desde">Desde el talle <select id="mf-desde"></select> costo $ <input type="number" id="mf-desde-cos" min="0" step="100"> venta $ <input type="number" id="mf-desde-pre" min="0" step="100"> <button type="button" class="panel-btn" id="mf-desde-ok">Aplicar</button></div>
          <div class="table-wrap"><table class="tbl"><thead><tr><th>Talle</th><th>Costo ($)</th><th>Venta ($)</th></tr></thead><tbody id="mf-tt"></tbody></table></div>
        </details>
      </div>
      <p class="field-help">Si quitás un color o talle que todavía tiene stock, se conserva para no perder unidades.</p>
      <div class="row-actions"><button type="button" class="panel-btn" data-close>Cancelar</button><button type="button" class="download" id="mf-ok">Guardar</button></div>`, (body) => {
      const box = $('#mf-col', body);
      const draw = () => {
        box.innerHTML = colores.map((c, i) => `<div class="stamp-row col-row" data-i="${i}">
          <label>Color<input type="color" data-k="hex" value="${c.hex}" style="padding:2px;height:38px"></label>
          <label>Nombre<input type="text" data-k="nombre" maxlength="24" value="${esc(c.nombre)}"></label>
          <label>Sigla<input type="text" data-k="sigla" maxlength="4" value="${esc(c.sigla)}" placeholder="NEGR"></label>
          <button type="button" class="icon-btn danger" aria-label="Quitar color">✕</button></div>`).join('');
        $$('.stamp-row', box).forEach((r) => {
          const i = Number(r.dataset.i);
          $$('[data-k]', r).forEach((inp) => inp.addEventListener('input', () => { colores[i][inp.dataset.k] = inp.dataset.k === 'sigla' ? inp.value.toUpperCase() : inp.value; }));
          r.querySelector('button').addEventListener('click', () => { colores.splice(i, 1); draw(); });
        });
      };
      draw();
      $('#mf-add', body).addEventListener('click', () => { colores.push({ nombre: 'Nuevo color', sigla: '', hex: '#888888' }); draw(); });
      // Tabla de precios por talle (vacío = usa el del modelo)
      const ajustes = {};
      if (m0) m0.talles.forEach((t) => { const a = ajusteTalle(m0, t); if (a.costo > 0 || a.precio > 0) ajustes[t] = { costo: a.costo || '', precio: a.precio || '' }; });
      const tallesForm = () => $('#mf-tal', body).value.split(',').map((t) => t.trim()).filter(Boolean);
      const drawTalles = () => {
        const ts = tallesForm();
        $('#mf-desde', body).innerHTML = ts.map((t) => `<option>${esc(t)}</option>`).join('');
        $('#mf-tt', body).innerHTML = ts.map((t) => `<tr><td>T${esc(t)}</td>
          <td><input type="number" min="0" step="100" data-t="${esc(t)}" data-k="costo" value="${(ajustes[t] || {}).costo || ''}" placeholder="${$('#mf-cos', body).value || 0}"></td>
          <td><input type="number" min="0" step="100" data-t="${esc(t)}" data-k="precio" value="${(ajustes[t] || {}).precio || ''}" placeholder="${$('#mf-pre', body).value || 0}"></td></tr>`).join('');
        $$('#mf-tt input', body).forEach((inp) => inp.addEventListener('input', () => { ajustes[inp.dataset.t] = { ...(ajustes[inp.dataset.t] || {}), [inp.dataset.k]: inp.value }; }));
      };
      drawTalles();
      ['#mf-tal', '#mf-cos', '#mf-pre'].forEach((s) => $(s, body).addEventListener('change', drawTalles));
      $('#mf-desde-ok', body).addEventListener('click', () => {
        const ts = tallesForm(), desde = ts.indexOf($('#mf-desde', body).value);
        const cos = $('#mf-desde-cos', body).value, pre = $('#mf-desde-pre', body).value;
        if (!cos && !pre) { toast('Escribí el costo o el precio para esos talles.', true); return; }
        ts.slice(desde).forEach((t) => { ajustes[t] = { costo: cos || (ajustes[t] || {}).costo || '', precio: pre || (ajustes[t] || {}).precio || '' }; });
        drawTalles();
      });
      $('#mf-ok', body).addEventListener('click', async () => {
        const nombre = $('#mf-nom', body).value.trim();
        const sigla = limpioSigla($('#mf-sig', body).value).replace(/ /g, '').slice(0, 4) || siglaModelo(nombre);
        const talles = $('#mf-tal', body).value.split(',').map((t) => t.trim()).filter(Boolean);
        const usadas = [];
        const cols = colores.filter((c) => c.nombre.trim()).map((c) => {
          let s = limpioSigla(c.sigla).replace(/ /g, '').slice(0, 4);
          if (!s || usadas.includes(s)) s = siglaColor(c.nombre, usadas);
          usadas.push(s);
          return { nombre: c.nombre.trim(), sigla: s, hex: c.hex };
        });
        if (!nombre || !sigla || !talles.length || !cols.length) { toast('Completá nombre, sigla, talles y al menos un color.', true); return; }
        if (Store.data.modelos.some((x) => x.sigla === sigla && (!m0 || x.id !== m0.id))) { toast('Esa sigla ya la usa otro modelo.', true); return; }
        const m = m0 ? { ...m0, nombre, sigla, talles, colores: cols, costo: Number($('#mf-cos', body).value) || 0, precio: Number($('#mf-pre', body).value) || 0 }
          : nuevoModelo(nombre, sigla, Number($('#mf-cos', body).value) || 0, Number($('#mf-pre', body).value) || 0, cols, talles);
        await Store.save('modelos', m);
        // Precios por talle (solo los talles que tienen algún valor propio)
        const propios = {};
        talles.forEach((t) => {
          const a = ajustes[t] || {}, cos = Math.round(Number(a.costo) || 0), pre = Math.round(Number(a.precio) || 0);
          if (cos > 0 || pre > 0) propios[t] = { ...(cos > 0 ? { costo: cos } : {}), ...(pre > 0 ? { precio: pre } : {}) };
        });
        const cfg = cotizador();
        const porTalle = { ...(cfg.porTalle || {}) };
        if (Object.keys(propios).length) porTalle[m.id] = propios; else delete porTalle[m.id];
        if (JSON.stringify(porTalle) !== JSON.stringify(cfg.porTalle || {})) await Store.setConfig('cotizador', { ...cfg, porTalle });
        // Si cambió la sigla del modelo o de algún color, se actualizan sus códigos
        const recod = m0 ? await regenerarCodigos([m]) : 0;
        const nuevas = variantesDe(m, Store.data.variantes);
        await Store.saveMany('variantes', nuevas);
        // Combinaciones quitadas: se borran solo si no tienen stock
        const sobran = Store.data.variantes.filter((v) => v.modelo_id === m.id && (!m.colores.some((c) => c.nombre === v.color) || !m.talles.includes(v.talle)) && v.stock === 0);
        for (const v of sobran) await Store.remove('variantes', v.id);
        closeModal();
        toast(`Guardado. ${nuevas.length ? `Se crearon ${nuevas.length} códigos nuevos.` : ''}${recod ? ` Se actualizaron ${recod} códigos (las etiquetas viejas se siguen leyendo).` : ''}`);
        refresh();
      });
    });
  }

  /* =========================================================
     11. EDITOR DE IMÁGENES (las 10 herramientas, embebidas)
     ========================================================= */
  let pendingMsg = null;   // mensaje para las herramientas (imagen o lienzo de un pedido)
  function renderEditor(el) {
    el.innerHTML = '<iframe class="editor-frame" id="editor-frame" src="../herramientas.html?embed=1" title="Herramientas de edición de imágenes" allow="clipboard-write"></iframe>';
    const fr = $('#editor-frame', el);
    fr.addEventListener('load', () => {
      if (pendingMsg) { fr.contentWindow.postMessage(pendingMsg, '*'); pendingMsg = null; }
    });
  }
  function enviarAlEditor(msg) {
    if (current === 'editar' && $('#editor-frame')) {
      $('#editor-frame').contentWindow.postMessage(msg, '*');
    } else {
      pendingMsg = msg;
      location.hash = 'editar';
    }
  }
  function openInEditor(blob, name) { enviarAlEditor({ type: 'te-load-image', blob, name }); }
  /* Pedido de DTF: abre «Armar lienzo» con cada diseño en su lugar */
  async function abrirLienzoPedido(p) {
    const it = (p.items || []).find((x) => x.tipo === 'dtf');
    if (!it) return;
    toast('Preparando el lienzo…');
    const files = [];
    const sinDis = it.piezas.filter((pz) => !pz.archivo).reduce((a, pz) => a + (pz.cantidad || 1), 0);
    if (sinDis) { toast(`Hay ${sinDis} ${it.material === 'uv' ? 'stickers' : 'estampas'} sin diseño todavía: cuando tengas la imagen, cargá el pedido de nuevo con el diseño.`, true); return; }
    for (const pz of it.piezas) {
      const im = (p.imagenes || []).find((x) => x.name === pz.archivo);
      const blob = im ? await Store.imageBlob(im.ref).catch(() => null) : null;
      files.push(blob ? { blob, name: pz.nombre || pz.archivo } : null);
    }
    if (files.some((f) => !f)) { toast('Falta alguna imagen del pedido: no se pudo armar el lienzo.', true); return; }
    enviarAlEditor({ type: 'te-load-sheet', files, sheet: { widthCm: it.ancho, heightCm: it.largo, gapMm: 5, items: it.layout } });
  }

  /* =========================================================
     12. AJUSTES
     ========================================================= */
  /* ---------- Ajustes de la tienda: descuentos, otros productos y galería ----------
     Todo se guarda en la configuración «tienda» (la tienda la lee sin iniciar sesión). */
  const GAL_MAX = 12;
  const guardarTienda = (cambios) => Store.setConfig('tienda', { ...(Store.data.config.tienda || {}), ...cambios });
  function ajustesExtra(el) {
    const t0 = Store.data.config.tienda || {};
    // Descuentos por cantidad
    const filas = TENeg.descuentos(t0).map((x) => ({ ...x }));
    const drawDesc = () => {
      $('#aj-desc-rows', el).innerHTML = filas.length ? filas.map((x, i) => `<div class="desc-row-ed" data-i="${i}">
          <label>Desde <input type="number" data-k="desde" min="2" step="1" value="${x.desde}"> prendas</label>
          <label><input type="number" data-k="pct" min="0" max="60" step="0.5" value="${x.pct}"> % menos</label>
          <button type="button" class="icon-btn danger" aria-label="Quitar escalón">✕</button></div>`).join('') : '<p class="field-help">Sin descuento por cantidad.</p>';
      $$('.desc-row-ed', el).forEach((r) => {
        const i = Number(r.dataset.i);
        $$('input', r).forEach((inp) => inp.addEventListener('change', () => { filas[i][inp.dataset.k] = Number(inp.value) || 0; }));
        r.querySelector('button').addEventListener('click', () => { filas.splice(i, 1); drawDesc(); });
      });
    };
    drawDesc();
    $('#aj-desc-add', el).addEventListener('click', () => { const u = filas[filas.length - 1]; filas.push({ desde: u ? u.desde + 10 : 10, pct: u ? u.pct + 5 : 5 }); drawDesc(); });
    $('#aj-desc-save', el).addEventListener('click', async () => {
      const limpias = filas.map((x) => ({ desde: Math.round(x.desde), pct: Math.min(60, Math.max(0, x.pct)) })).filter((x) => x.desde > 1 && x.pct > 0).sort((a, b) => a.desde - b.desde);
      await guardarTienda({ descuentos: limpias });
      toast(limpias.length ? `Descuentos guardados: ${limpias.map((x) => `${x.desde}+ → ${x.pct} %`).join(', ')}.` : 'Sin descuento por cantidad.');
      refresh();
    });
    // Secciones de la portada (prendidas salvo que se apaguen acá)
    $('#aj-secc-rows', el).innerHTML = TENeg.SECCIONES.map((x) => `<div class="otro-row secc-row">
        <label class="tienda-switch"><input type="checkbox" data-secc="${x.id}" ${TENeg.seccion(t0, x.id) ? 'checked' : ''}><span>${esc(x.nombre)}</span></label>
        <small class="field-help" style="margin:0">${esc(x.ayuda)}</small></div>`).join('');
    $$('[data-secc]', el).forEach((c) => c.addEventListener('change', async () => {
      const t = Store.data.config.tienda || {};
      await guardarTienda({ secciones: { ...(t.secciones || {}), [c.dataset.secc]: c.checked } });
      toast(`${TENeg.SECCIONES.find((x) => x.id === c.dataset.secc).nombre}: ${c.checked ? 'se muestra' : 'oculta'} en la portada.`);
    }));
    // Otros productos
    const otros = TENeg.otros(t0);
    $('#aj-otros-rows', el).innerHTML = otros.map((o) => `<div class="otro-row" data-id="${o.id}">
        <label class="tienda-switch"><input type="checkbox" data-k="on" ${o.on ? 'checked' : ''}><span>${esc(o.nombre)}</span></label>
        <label>Desde $ <input type="number" data-k="precio" min="0" step="100" value="${Number(o.precio) || ''}" placeholder="consultar"></label></div>`).join('');
    $('#aj-otros-save', el).addEventListener('click', async () => {
      const v = {};
      $$('.otro-row[data-id]', el).forEach((r) => { v[r.dataset.id] = { on: $('[data-k="on"]', r).checked, precio: Math.max(0, Number($('[data-k="precio"]', r).value) || 0) }; });
      await guardarTienda({ otros: v });
      const n = Object.values(v).filter((x) => x.on).length;
      toast(n ? `Otros productos guardados: se muestran ${n}.` : 'Guardado: la sección «Otros productos» queda oculta.');
    });
    // Galería
    const galeria = () => ((Store.data.config.tienda || {}).galeria || []).slice();
    const drawGal = () => {
      const g = galeria();
      $('#aj-gal-list', el).innerHTML = g.length ? g.map((f, i) => `<figure data-i="${i}"><img src="${esc(f.url)}" alt="" loading="lazy">
          <input type="text" data-k="texto" maxlength="60" value="${esc(f.texto || '')}" placeholder="Ej.: buzos egresados 2026" aria-label="Texto de la foto ${i + 1}">
          <div><button type="button" class="icon-btn" data-mv="-1" aria-label="Mover antes" ${i ? '' : 'disabled'}>←</button><button type="button" class="icon-btn" data-mv="1" aria-label="Mover después" ${i < g.length - 1 ? '' : 'disabled'}>→</button><button type="button" class="icon-btn danger" data-del aria-label="Borrar foto">✕</button></div></figure>`).join('')
        : '<p class="field-help">Todavía no hay fotos: la galería no se muestra en la portada.</p>';
      $$('#aj-gal-list figure', el).forEach((fig) => {
        const i = Number(fig.dataset.i);
        $('[data-k="texto"]', fig).addEventListener('change', async (e) => { const g2 = galeria(); g2[i] = { ...g2[i], texto: e.target.value.trim() }; await guardarTienda({ galeria: g2 }); toast('Texto guardado.'); });
        $$('[data-mv]', fig).forEach((b) => b.addEventListener('click', async () => { const g2 = galeria(), j = i + Number(b.dataset.mv); [g2[i], g2[j]] = [g2[j], g2[i]]; await guardarTienda({ galeria: g2 }); drawGal(); }));
        $('[data-del]', fig).addEventListener('click', async () => {
          if (!confirm('¿Borrar esta foto de la galería?')) return;
          const g2 = galeria(), [f] = g2.splice(i, 1);
          await guardarTienda({ galeria: g2 });
          if (f.ruta && Store.sb) Store.sb.storage.from('pedidos').remove([f.ruta]).catch(() => {});
          drawGal();
        });
      });
    };
    drawGal();
    $('#aj-gal-file', el).addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []).slice(0, GAL_MAX - galeria().length);
      e.target.value = '';
      if (!files.length) { toast(`La galería ya tiene ${GAL_MAX} fotos.`, true); return; }
      let ok = 0;
      for (const f of files) {
        try {
          toast(`Subiendo foto ${ok + 1} de ${files.length}…`);
          const foto = await subirFotoGaleria(f);
          await guardarTienda({ galeria: [...galeria(), foto] });
          ok++;
        } catch (err) { toast('No se pudo subir ' + f.name + ': ' + (err.message || err), true); }
      }
      if (ok) toast(ok === 1 ? 'Foto agregada a la galería.' : `${ok} fotos agregadas a la galería.`);
      drawGal();
    });
  }
  /* Achica la foto (1200 px, JPG) y la sube. En la nube queda con un enlace firmado de larga duración
     (el bucket es privado); en este dispositivo se guarda dentro de los datos. */
  async function subirFotoGaleria(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    if (Store.mode !== 'cloud') return { id: uid(), url: c.toDataURL('image/jpeg', 0.8), texto: '' };
    const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.82));
    const ruta = `galeria/${uid()}.jpg`;
    const { error } = await Store.sb.storage.from('pedidos').upload(ruta, blob, { contentType: 'image/jpeg' });
    if (error) throw error;
    const { data, error: e2 } = await Store.sb.storage.from('pedidos').createSignedUrl(ruta, 60 * 60 * 24 * 365 * 10);
    if (e2) throw e2;
    return { id: uid(), url: data.signedUrl, ruta, texto: '' };
  }

  function renderAjustes(el) {
    const c = Store.conn() || {};
    const cloud = Store.mode === 'cloud';
    const tienda = Store.data.config.tienda || {};
    el.innerHTML = head('Ajustes', '') + `
      <div class="grid-2">
        <section class="box"><h2>☁ Conexión a la nube (Supabase)</h2>
          <p>${cloud ? `✓ Conectado como <b>${esc(Store.user && Store.user.email)}</b>. Los datos se ven igual en el celular y en la PC.` : 'Ahora estás en <b>modo local</b>: los datos quedan solo en este navegador.'}</p>
          <label class="field"><span class="field-label">URL del proyecto</span><input type="url" id="aj-url" placeholder="https://xxxx.supabase.co" value="${esc(c.url || '')}"></label>
          <label class="field"><span class="field-label">Clave pública (anon key)</span><input type="text" id="aj-key" placeholder="eyJhbGciOi…" value="${esc(c.key || '')}"></label>
          <div class="row-actions">
            ${c.url ? '<button type="button" class="panel-btn" id="aj-off">Desconectar</button>' : ''}
            <button type="button" class="download" id="aj-save">Guardar y conectar</button>
          </div>
          <details style="margin-top:12px"><summary><b>Cómo crear tu base gratis (5 minutos)</b></summary>
            <ol class="order-items">
              <li>Entrá a <b>supabase.com</b> y creá una cuenta gratis (no pide tarjeta).</li>
              <li>Tocá <b>New project</b>, poné un nombre (ej. <i>tuestampa</i>), una contraseña y la región <b>São Paulo</b>.</li>
              <li>Abrí <b>SQL Editor</b>, pegá el contenido del archivo <b>supabase/schema.sql</b> (viene en el zip) y tocá <b>Run</b>.</li>
              <li>En <b>Authentication → Users → Add user</b> creá tu usuario con tu email y una contraseña.</li>
              <li>En <b>Project Settings → API</b> copiá la <b>Project URL</b> y la clave <b>anon public</b>, y pegalas acá arriba.</li>
            </ol>
          </details>
        </section>
        <section class="box"><h2>💾 Copia de seguridad</h2>
          <p>El <b>respaldo completo</b> baja en un solo archivo .zip todos tus datos (modelos, stock, pedidos, pagos, recibos, presupuestos, cotizador y ajustes) <b>y las imágenes de los pedidos</b>. Hacelo una vez por semana y guardalo fuera de la PC (Google Drive, pendrive o mail).</p>
          <p class="field-help">${diasSinRespaldo() === null ? 'Todavía no hiciste ningún respaldo.' : `Último respaldo: ${fmtDate(respaldoCfg().ultimo)} (hace ${diasSinRespaldo()} ${diasSinRespaldo() === 1 ? 'día' : 'días'}).`}</p>
          <div class="row-actions" style="justify-content:flex-start">
            <button type="button" class="download" id="aj-resp">💾 Descargar respaldo completo</button>
            <button type="button" class="panel-btn" id="aj-exp">↓ Solo los datos (.json)</button>
            <label class="panel-btn" style="cursor:pointer">⇪ Restaurar copia<input type="file" id="aj-imp" accept="application/json,application/zip,.zip,.json" hidden></label>
          </div>
          <h2 style="margin-top:18px">☁ Respaldo automático en Google Drive</h2>
          ${(() => { const d = driveCfg(), au = Store.data.config.respaldo_auto; return d.url ? `
            <p>✅ Conectado. <b>Todos los días</b> se guarda solo un respaldo de los datos en tu carpeta de Drive (los de más de 60 días se borran solos).${au && au.ultimo ? ` Último automático: ${fmtDate(au.ultimo)}.` : ' El primero se guarda mañana a las 9:17.'}</p>
            <div class="row-actions" style="justify-content:flex-start">
              <button type="button" class="download" id="aj-drive-ya">☁ Guardar respaldo completo en Drive ahora</button>
              <button type="button" class="panel-btn" id="aj-drive-probar">Probar conexión</button>
              <button type="button" class="panel-btn" id="aj-drive-cambiar">Cambiar configuración</button>
            </div>
            <p class="field-help">El automático guarda los datos. El botón «ahora» guarda también las imágenes de los pedidos.</p>` : `
            <p>Una vez configurado, la app guarda sola un respaldo diario en tu carpeta de Drive. Se hace una sola vez y lleva unos 5 minutos.</p>
            <button type="button" class="download" id="aj-drive-conf">☁ Configurar Google Drive</button>`; })()}
          <h2 style="margin-top:18px">🧹 Empezar de cero</h2>
          <p>Borra <b>todos los pedidos</b> (con sus imágenes), el historial de movimientos y deja <b>el stock de todo en 0</b>. Los modelos, códigos de barra, precios y ajustes quedan igual. Antes de borrar se descarga una copia por las dudas.</p>
          <div class="row-actions" style="justify-content:flex-start">
            <button type="button" class="panel-btn" id="aj-stock0">📦 Solo poner el stock en 0 (no toca los pedidos)</button>
            <button type="button" class="panel-btn" id="aj-reset" style="color:#b3261e;border-color:#b3261e">🧹 Borrar pedidos y poner el stock en 0</button></div>
          <h2 style="margin-top:18px">🌐 Accesos</h2>
          <p><a href="../herramientas.html" target="_blank" rel="noopener">Abrir las herramientas en otra pestaña</a></p>
          <p><a href="../index.html" target="_blank" rel="noopener">Abrir la tienda para clientes</a></p>
        </section>
        <section class="box"><h2>🛍 Tienda para clientes</h2>
          <p>La tienda usa estos datos y los precios del cotizador. Los pedidos llegan a <b>Pedidos</b> con la imagen y la medida exacta.</p>
          <div class="field"><span class="field-label">WhatsApp del negocio</span><b class="wa-fijo">${esc(waNegocioLindo())}</b></div>
          <p class="field-help">Es el único número de toda la web (portada, tienda, DTF, stickers, recibos). Está guardado en un solo lugar, el archivo <code>tienda/config.js</code>: si algún día cambia, pedí que lo actualicen ahí.</p>
          <div class="grid-2" style="gap:10px">
            <label class="field"><span class="field-label">Alias para la seña</span><input type="text" id="aj-alias" placeholder="Ej.: tuestampasf" value="${esc(tienda.alias ?? 'tuestampasf')}"></label>
            <label class="field"><span class="field-label">Seña ($)</span><input type="number" id="aj-sena" min="0" step="500" value="${esc(tienda.sena ?? 10000)}"></label>
            <label class="field"><span class="field-label">CBU o CVU (opcional)</span><input type="text" id="aj-cbu" inputmode="numeric" maxlength="22" placeholder="22 números" value="${esc(tienda.cbu || '')}"></label>
            <label class="field"><span class="field-label">Titular de la cuenta (opcional)</span><input type="text" id="aj-tit" maxlength="60" placeholder="Ej.: Lucas Lebrand" value="${esc(tienda.titular || '')}"></label>
          </div>
          <label class="check" style="margin-top:8px"><input type="checkbox" id="aj-mp" ${tienda.mp ? 'checked' : ''}> Cobrar también con <b>Mercado Pago</b></label>
          <label class="field" style="margin-top:6px"><span class="field-label">Costo de Mercado Pago que paga el cliente (%)</span><input type="number" id="aj-mp-rec" min="0" max="30" step="0.01" value="${esc(tienda.mpRecargo ?? 7.61)}"></label>
          <p class="field-help" id="aj-mp-ej"></p>
          <details style="margin:6px 0 10px"><summary><b>Cómo activar Mercado Pago</b></summary>
            <ol class="order-items">
              <li>En <b>mercadopago.com.ar/developers</b> → <b>Tus integraciones</b> → <b>Crear aplicación</b> (tipo «Pagos online», producto «Checkout Pro»).</li>
              <li>En la aplicación → <b>Credenciales de producción</b> → copiá el <b>Access Token</b> (empieza con <code>APP_USR-</code>).</li>
              <li>En Supabase → <b>Project Settings → API Keys</b> → copiá la clave <b>secret</b> (empieza con <code>sb_secret_</code>).</li>
              <li>En Cloudflare → <b>Workers y Pages → tuestampasf → Configuración → Variables y secretos</b> → <b>Agregar</b>, tipo <b>Secreto</b>:<br><code>MP_ACCESS_TOKEN</code> = el Access Token<br><code>SUPABASE_SECRET_KEY</code> = la clave secret de Supabase.</li>
              <li>Volvé acá, marcá «Cobrar también con Mercado Pago» y tocá <b>Guardar</b>.</li>
            </ol>
            <p class="field-help">Las claves quedan guardadas solo en Cloudflare: no las pegues en ningún otro lado ni las compartas.</p>
          </details>
          <p class="field-help">Los pedidos de la tienda quedan «Esperando seña» hasta que tocás «Seña recibida». Si no pagan en ${VENCE_DIAS} días se borran solos. Con seña en 0 no se pide seña.</p>
          <div class="row-actions" style="justify-content:flex-start">
            <button type="button" class="download" id="aj-wa-save">Guardar</button>
            <button type="button" class="panel-btn" id="aj-shop-copy">⧉ Copiar enlace de la tienda</button>
          </div>
        </section>
        <section class="box" id="aj-secc"><h2>🧩 Secciones de la portada</h2>
          <p>Prendé o apagá cada sección. Se guarda al tocar el interruptor.</p>
          <div id="aj-secc-rows"></div>
        </section>
        <section class="box" id="aj-cant"><h2>🏷 Precio por cantidad</h2>
          <p>Descuento automático en la tienda según cuántas prendas lleva el pedido. También se muestra en la portada.</p>
          <div id="aj-desc-rows"></div>
          <div class="row-actions" style="justify-content:flex-start">
            <button type="button" class="panel-btn" id="aj-desc-add">＋ Agregar escalón</button>
            <button type="button" class="download" id="aj-desc-save">Guardar descuentos</button>
          </div>
          <p class="field-help">Ejemplo: desde 10 prendas, 5 %; desde 20, 10 %. Para no dar descuento, borrá todos los escalones y guardá.</p>
        </section>
        <section class="box" id="aj-otros"><h2>☕ Otros productos (sublimados)</h2>
          <p>Aparecen en la portada con un botón de WhatsApp. Apagá los que no ofrezcas. Precio vacío = «Consultá el precio».</p>
          <div id="aj-otros-rows"></div>
          <button type="button" class="download" id="aj-otros-save">Guardar productos</button>
        </section>
        <section class="box" id="aj-gal"><h2>📸 Galería de trabajos</h2>
          <p>Fotos reales de trabajos terminados. Se ven en la portada; si no cargás ninguna, la sección no aparece.</p>
          <div class="gal-panel" id="aj-gal-list"></div>
          <label class="panel-btn" style="cursor:pointer;margin-top:8px">＋ Subir fotos<input type="file" id="aj-gal-file" accept="image/jpeg,image/png,image/webp" multiple hidden></label>
          <p class="field-help">Se achican solas para que la web cargue rápido. Hasta ${GAL_MAX} fotos.</p>
        </section>
      </div>`;
    ajustesExtra(el);
    $('#aj-wa-save', el).addEventListener('click', async () => {
      // Se parte de la configuración ACTUAL (no la de cuando se abrió Ajustes), para no pisar
      // lo guardado después: otros productos, descuentos, galería, secciones y telas.
      const { whatsapp: _viejo, ...sinWa } = Store.data.config.tienda || {};   // el número ya no se guarda acá (solo en tienda/config.js)
      await Store.setConfig('tienda', { ...sinWa, alias: $('#aj-alias', el).value.trim(), cbu: $('#aj-cbu', el).value.replace(/\D/g, '').slice(0, 22), titular: $('#aj-tit', el).value.trim(), sena: Math.max(0, Number($('#aj-sena', el).value) || 0), mp: $('#aj-mp', el).checked, mpRecargo: Math.min(30, Math.max(0, Number($('#aj-mp-rec', el).value) || 0)) });
      toast('Datos de la tienda guardados.');
    });
    // Ejemplo en vivo del recargo de Mercado Pago
    const ejMP = () => {
      const pct = Math.min(30, Math.max(0, Number($('#aj-mp-rec', el).value) || 0));
      const base = Number($('#aj-sena', el).value) || 10000;
      const con = pct > 0 ? Math.ceil(base / (1 - pct / 100) / 10) * 10 : base;
      $('#aj-mp-ej', el).innerHTML = pct > 0
        ? `Con seña de ${money(base)}, por Mercado Pago el cliente paga <b>${money(con)}</b> y a vos te quedan unos ${money(con * (1 - pct / 100))}. Por transferencia paga ${money(base)}. Ejemplo: 6,29 % (al instante) + IVA = 7,61 %; a 35 días: 1,49 % + IVA = 1,8 %.`
        : 'Sin recargo: la comisión de Mercado Pago la pagás vos.';
    };
    $('#aj-mp-rec', el).addEventListener('input', ejMP);
    $('#aj-sena', el).addEventListener('input', ejMP);
    ejMP();
    $('#aj-shop-copy', el).addEventListener('click', async () => {
      const url = new URL('../index.html', location.href).href;
      try { await navigator.clipboard.writeText(url); toast('Enlace copiado: ' + url); } catch (e) { toast(url); }
    });
    $('#aj-save', el).addEventListener('click', async () => {
      const url = $('#aj-url', el).value.trim().replace(/\/$/, '');
      const key = $('#aj-key', el).value.trim();
      if (!/^https:\/\/.+/.test(url) || key.length < 20) { toast('Revisá la URL y la clave.', true); return; }
      try {
        const sb = window.supabase.createClient(url, key);
        const { error } = await sb.from('modelos').select('id').limit(1);
        if (error && !/permission|policy|JWT/i.test(error.message)) throw error;
      } catch (err) {
        toast('No pude conectar: ' + (err.message || err) + '. ¿Corriste el schema.sql?', true);
        return;
      }
      localStorage.setItem(LS_CONN, JSON.stringify({ url, key }));
      sessionStorage.removeItem('te_force_local');
      location.reload();
    });
    const off = $('#aj-off', el);
    if (off) off.addEventListener('click', async () => {
      if (Store.sb) await Store.sb.auth.signOut();
      localStorage.setItem(LS_CONN, JSON.stringify({ off: true }));
      location.reload();
    });
    const up = $('#aj-up', el);
    if (up) up.addEventListener('click', async () => {
      try {
        const local = JSON.parse(localStorage.getItem(LS_DATA));
        up.disabled = true;
        up.textContent = 'Subiendo…';
        for (const t of TABLES) await Store.saveMany(t, (local[t] || []).map((r) => { const x = { ...r }; if (t === 'pedidos') delete x.numero; return x; }));
        for (const [k, v] of Object.entries(local.config || {})) await Store.setConfig(k, v);
        localStorage.removeItem(LS_DATA);
        toast('Datos subidos a la nube.');
        refresh();
      } catch (err) { toast('No se pudo subir: ' + err.message, true); up.disabled = false; }
    });
    $('#aj-resp', el).addEventListener('click', (e) => respaldoCompleto(e.currentTarget));
    const dc = $('#aj-drive-conf', el) || $('#aj-drive-cambiar', el);
    if (dc) dc.addEventListener('click', driveForm);
    const dy = $('#aj-drive-ya', el);
    if (dy) dy.addEventListener('click', (e) => respaldoCompleto(e.currentTarget, true));
    const dp = $('#aj-drive-probar', el);
    if (dp) dp.addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try {
        const d = driveCfg();
        const res = await fetch(d.url, { method: 'POST', body: JSON.stringify({ clave: d.token, prueba: true }) });
        const out = await res.json();
        toast(out.ok ? `Conexión OK: guarda en la carpeta «${out.carpeta}».` : 'Drive respondió: ' + out.error, !out.ok);
      } catch (err) { toast('No conecta con Drive: revisá que el Apps Script esté implementado con acceso «Cualquier usuario».', true); }
      b.disabled = false;
    });
    $('#aj-exp', el).addEventListener('click', () => {
      const blob = new Blob([JSON.stringify({ app: 'tuestampa-panel', version: 1, fecha: new Date().toISOString(), data: Store.data }, null, 1)], { type: 'application/json' });
      downloadBlob(blob, `copia-tuestampa-${new Date().toISOString().slice(0, 10)}.json`);
    });
    /* Empezar de cero: borra pedidos (e imágenes) y movimientos, y pone el stock en 0 */
    /* Stock en 0 sin tocar pedidos ni movimientos (para volver a contar las remeras) */
    $('#aj-stock0', el).addEventListener('click', async (e) => {
      const n = Store.data.variantes.filter((v) => v.stock !== 0).length;
      if (!n) { toast('El stock ya está todo en 0.'); return; }
      if (!confirm(`Se pone en 0 el stock de ${n} ${n === 1 ? 'remera' : 'combinaciones de color y talle'}.\nLos pedidos, pagos y resultados no se tocan.\n\n¿Seguimos?`)) return;
      const btn = e.currentTarget; btn.disabled = true;
      const ahora = new Date().toISOString();
      const ok = await Store.saveMany('variantes', Store.data.variantes.filter((v) => v.stock !== 0).map((v) => ({ ...v, stock: 0, actualizado: ahora })));
      btn.disabled = false;
      if (ok) { toast('Listo: stock en 0. Ahora cargá lo que tenés con Stock → Ingreso.'); refresh(); }
    });
    $('#aj-reset', el).addEventListener('click', async (e) => {
      const n = Store.data.pedidos.length;
      const r = prompt(`Se van a borrar ${n} pedido${n === 1 ? '' : 's'}, todo el historial de movimientos y el stock queda en 0.\nNo se puede deshacer.\n\nPara confirmar escribí BORRAR`);
      if ((r || '').trim().toUpperCase() !== 'BORRAR') { if (r !== null) toast('No se borró nada (había que escribir BORRAR).', true); return; }
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Borrando…';
      try {
        // Copia de seguridad automática antes de borrar
        const blob = new Blob([JSON.stringify({ app: 'tuestampa-panel', version: 1, fecha: new Date().toISOString(), data: Store.data }, null, 1)], { type: 'application/json' });
        downloadBlob(blob, `copia-antes-de-limpiar-${new Date().toISOString().slice(0, 10)}.json`);
        const ahora = new Date().toISOString();
        if (Store.mode === 'cloud') {
          const sb = Store.sb;
          // Imágenes: todo lo que haya en el bucket "pedidos" (carpetas incluidas)
          const rutas = [];
          const listar = async (carpeta, nivel) => {
            for (let off = 0; ; off += 1000) {
              const { data, error } = await sb.storage.from('pedidos').list(carpeta, { limit: 1000, offset: off });
              if (error || !data || !data.length) break;
              for (const it of data) {
                const ruta = carpeta ? `${carpeta}/${it.name}` : it.name;
                if (ruta === 'galeria') continue;   // las fotos de la galería de trabajos se conservan
                if (it.id) rutas.push(ruta); else if (nivel < 4) await listar(ruta, nivel + 1);
              }
              if (data.length < 1000) break;
            }
          };
          await listar('', 0);
          for (let i = 0; i < rutas.length; i += 100) await sb.storage.from('pedidos').remove(rutas.slice(i, i + 100));
          let res = await sb.from('pedidos').delete().neq('id', '');
          if (res.error) throw res.error;
          res = await sb.from('movimientos').delete().neq('id', '');
          if (res.error) throw res.error;
          res = await sb.from('variantes').update({ stock: 0, actualizado: ahora }).neq('id', '');
          if (res.error) throw res.error;
        } else {
          for (const p of Store.data.pedidos) for (const im of (p.imagenes || [])) { try { await Store.removeImage(im.ref || im); } catch (err) { /* sigue */ } }
        }
        Store.data.pedidos = [];
        Store.data.movimientos = [];
        Store.data.variantes.forEach((v) => { v.stock = 0; v.actualizado = ahora; });
        if (Store.mode !== 'cloud') Store.persistLocal();
        toast('Listo: pedidos borrados y stock en 0. ¡A arrancar!');
        refresh();
      } catch (err) {
        toast('No se pudo terminar de limpiar: ' + (err.message || err), true);
        btn.disabled = false; btn.textContent = '🧹 Borrar pedidos y poner el stock en 0';
      }
    });
    $('#aj-imp', el).addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const texto = /\.zip$/i.test(f.name) ? leerDeZip(await f.arrayBuffer(), 'datos.json') : await f.text();
        if (!texto) throw new Error('El zip no tiene datos.json.');
        const j = JSON.parse(texto);
        if (j.app !== 'tuestampa-panel') throw new Error('No es una copia del panel.');
        if (!confirm(`¿Restaurar la copia del ${fmtDate(j.fecha)}?\nSe vuelven a cargar los datos de esa copia (lo que tenga el mismo número se reemplaza). Las imágenes no se suben: quedan en la carpeta del zip.`)) { e.target.value = ''; return; }
        for (const t of TABLES) await Store.saveMany(t, j.data[t] || []);
        for (const [k, v] of Object.entries(j.data.config || {})) await Store.setConfig(k, v);
        toast('Copia restaurada.');
        refresh();
      } catch (err) { toast('No se pudo restaurar: ' + err.message, true); }
    });
  }

  /* =========================================================
     13. INICIO DE LA APP
     ========================================================= */
  function setSync() {
    const pill = $('#sync-pill');
    pill.classList.toggle('is-cloud', Store.mode === 'cloud');
    $('#sync-text').textContent = Store.mode === 'cloud' ? 'En la nube' : 'Modo local';
    pill.title = Store.mode === 'cloud' ? 'Datos sincronizados con Supabase' : 'Datos guardados solo en este dispositivo';
    $('#mode-tip-title').textContent = Store.mode === 'cloud' ? 'Conectado a la nube' : 'Modo local';
    $('#mode-tip-text').textContent = Store.mode === 'cloud' ? 'Tus datos se guardan en Supabase y se ven en todos tus dispositivos.' : 'Los datos quedan en este dispositivo. Conectá Supabase en Ajustes para usarlos desde el celular y la PC.';
    $('#logout-btn').hidden = Store.mode !== 'cloud';
  }

  // Vuelve a intentar la nube: borra "seguir en modo local" y "desconectar" de este navegador
  function volverALaNube() {
    sessionStorage.removeItem('te_force_local');
    try { const c = JSON.parse(localStorage.getItem(LS_CONN) || 'null'); if (c && c.off) localStorage.removeItem(LS_CONN); } catch (e) { localStorage.removeItem(LS_CONN); }
  }
  // Enlace .../panel/?nube=1 → fuerza la conexión a la nube
  if (new URLSearchParams(location.search).has('nube')) {
    volverALaNube();
    history.replaceState(null, '', location.pathname + location.hash);
  }

  /* Aviso fijo cuando el panel abre en modo local pero hay una nube configurada */
  function avisoModoLocal() {
    let a = document.getElementById('aviso-local');
    const t = window.TIENDA_CONFIG || {};
    const hayNube = !!(t.supabaseUrl && t.supabaseKey);
    if (Store.mode !== 'local' || !hayNube) { if (a) a.remove(); return; }
    if (a) return;
    a = document.createElement('div');
    a.id = 'aviso-local';
    a.className = 'aviso-local';
    a.setAttribute('role', 'alert');
    a.innerHTML = `<span>⚠ Estás en <b>modo local</b>: ves datos guardados solo en este navegador, no los de la nube (los del celular).</span>
      <button type="button" class="download" id="aviso-local-btn">Conectar a la nube</button>`;
    const main = document.getElementById('contenido');
    main.parentNode.insertBefore(a, main);
    a.querySelector('button').addEventListener('click', () => { volverALaNube(); location.reload(); });
  }

  async function start() {
    let res;
    try {
      res = await Store.init();
    } catch (err) {
      console.error(err);
      $('#sync-pill').classList.add('is-error');
      $('#sync-text').textContent = 'Sin conexión';
      toast('No se pudo conectar con la nube. Abrí en modo local o revisá Ajustes.', true);
      sessionStorage.setItem('te_force_local', '1');
      res = await Store.init();
    }
    if (res === 'login') { showLogin(); return; }
    $('#login').hidden = true;
    setSync();
    avisoModoLocal();
    try { await limpiarSinSena(); } catch (e) { console.warn(e); }
    go((location.hash || '#inicio').slice(1));
  }

  function showLogin() {
    $('#login').hidden = false;
    $('#login-email').focus();
  }

  function init() {
    $$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
    document.addEventListener('click', (e) => { const b = e.target.closest('#modal-body [data-close]'); if (b) closeModal(); });
    $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
    window.addEventListener('hashchange', () => go(location.hash.slice(1)));
    initScanner();
    $('#login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = $('#login-error');
      err.textContent = '';
      const { error } = await Store.sb.auth.signInWithPassword({ email: $('#login-email').value.trim(), password: $('#login-pass').value });
      if (error) { err.textContent = 'Email o contraseña incorrectos.'; return; }
      start();
    });
    $('#login-local').addEventListener('click', () => { sessionStorage.setItem('te_force_local', '1'); start(); });
    $('#logout-btn').addEventListener('click', async () => { if (Store.sb) await Store.sb.auth.signOut(); location.reload(); });
    // Animación del header (mismas chispas que las herramientas)
    const energy = $('.header-energy');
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
    start();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
