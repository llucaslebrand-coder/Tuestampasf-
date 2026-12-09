/* ==========================================================
   Tu Estampa SF · Worker de Cloudflare
   - La web (HTML, CSS, imágenes) la sirve Cloudflare directamente.
   - /api/pago            → arma el link de pago de Mercado Pago de un pedido.
   - /api/pago/estado     → dice si un pedido ya está pagado (página de regreso).
   - /api/mp/webhook      → Mercado Pago avisa los pagos: se verifican y se marca el pedido.
   - /api/vendedor        → datos del vendedor de un link (nombre y stock sin números).
   - /api/vendedor/asignar → marca un pedido recién hecho de la tienda con su vendedor.
   - Una vez por día visita la base de Supabase para que no se pause y,
     si está configurado en Panel → Ajustes, guarda un respaldo de los datos
     en la carpeta de Google Drive (a través del Apps Script del dueño).

   Claves (se cargan en Cloudflare → tuestampasf → Configuración →
   Variables y secretos, NUNCA en el código):
     MP_ACCESS_TOKEN       Access Token de producción de Mercado Pago
     SUPABASE_SECRET_KEY   clave secreta (sb_secret_…) o service_role de Supabase
   Opcional, para que te llegue un WhatsApp cuando entra un pago (CallMeBot):
     AVISO_WA_TEL          tu número con código de país, ej. 5493425990005
     AVISO_WA_KEY          la apikey que te manda CallMeBot
   ========================================================== */
const SUPABASE_URL = 'https://mqbmmzoutrexqebszpqt.supabase.co';
const SUPABASE_KEY = 'sb_publishable_SbFNSnBsBg-4safCAEsErA_ZUFEMZ93'; // clave pública (la misma de tienda/config.js)

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});
const ID_OK = /^[a-z0-9]{6,40}$/;
const mpToken = (env) => (env.MP_ACCESS_TOKEN || '').trim();

/* ---------- Supabase con la clave secreta (lee y marca pedidos) ---------- */
function sbHeaders(env) {
  const k = (env.SUPABASE_SECRET_KEY || '').trim();   // sin espacios ni saltos de línea pegados de más
  const h = { apikey: k, 'Content-Type': 'application/json' };
  if (k.startsWith('eyJ')) h.Authorization = `Bearer ${k}`;   // clave service_role antigua
  return h;
}
async function leerPedido(env, id) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/pedidos?id=eq.${encodeURIComponent(id)}&select=id,numero,origen,estado,total,sena,sena_pagada,cliente,pago,fecha,historial`, { headers: sbHeaders(env) });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Supabase ${res.status} ${t.slice(0, 120)}`);
  }
  const rows = await res.json();
  return rows[0] || null;
}
async function marcarPagado(env, id, pago, cubreTodo) {
  const body = { sena_pagada: true, pago };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/pedidos?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { ...sbHeaders(env), Prefer: 'return=minimal' },
    body: JSON.stringify(cubreTodo ? { ...body, pago: { ...pago, total: true } } : body),
  });
  if (!res.ok) throw new Error(`Supabase PATCH ${res.status}`);
}
/* Monto a cobrar: la seña si hay, si no el total (siempre calculado acá, nunca desde el navegador) */
const montoDe = (p) => Math.round(Number(p.sena) > 0 ? Number(p.sena) : Number(p.total));
/* Recargo por pagar con Mercado Pago (%), configurable en Panel → Ajustes → Tienda */
async function recargoMP(env) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/config?clave=eq.tienda&select=valor`, { headers: sbHeaders(env) });
    const rows = res.ok ? await res.json() : [];
    const v = Number(rows[0] && rows[0].valor && rows[0].valor.mpRecargo);
    return Number.isFinite(v) ? Math.min(Math.max(v, 0), 30) : 0;
  } catch (e) { return 0; }
}
/* Monto con recargo: calculado para que, después de la comisión, quede el monto completo (redondeado a $10) */
const conRecargo = (base, pct) => (pct > 0 ? Math.ceil(base / (1 - pct / 100) / 10) * 10 : base);

/* ---------- Aviso por WhatsApp al dueño (CallMeBot, opcional) ---------- */
async function avisarDueno(env, texto) {
  const tel = (env.AVISO_WA_TEL || '').replace(/\D/g, ''), key = (env.AVISO_WA_KEY || '').trim();
  if (!tel || !key) return;
  try {
    const r = await fetch(`https://api.callmebot.com/whatsapp.php?phone=${tel}&apikey=${encodeURIComponent(key)}&text=${encodeURIComponent(texto)}`);
    if (!r.ok) console.log('CallMeBot respondió', r.status);
  } catch (e) { console.log('No se pudo avisar por WhatsApp', e && e.message); }
}
const pesos = (n) => '$ ' + Math.round(Number(n) || 0).toLocaleString('es-AR');

/* ---------- Crear el link de pago ---------- */
async function crearPago(request, env) {
  if (!env.MP_ACCESS_TOKEN || !env.SUPABASE_SECRET_KEY) return json({ error: 'Mercado Pago no está configurado' }, 503);
  const { pedido: id } = await request.json().catch(() => ({}));
  if (!ID_OK.test(String(id || ''))) return json({ error: 'Pedido inválido' }, 400);
  const p = await leerPedido(env, id);
  if (!p || p.origen !== 'tienda') return json({ error: 'No encontramos el pedido' }, 404);
  if (p.sena_pagada) return json({ error: 'Este pedido ya está pagado' }, 409);
  if (p.estado === 'cancelado') return json({ error: 'El pedido está cancelado' }, 409);
  const base = montoDe(p);
  if (!(base > 0)) return json({ error: 'Monto inválido' }, 400);
  const monto = conRecargo(base, await recargoMP(env));
  const origin = new URL(request.url).origin;
  const codigo = p.id.slice(-6).toUpperCase();
  const pref = {
    items: [{
      id: p.id,
      title: `${Number(p.sena) > 0 ? 'Seña' : 'Pago'} pedido ${codigo} · Tu Estampa SF${monto > base ? ' (incluye costo de Mercado Pago)' : ''}`,
      quantity: 1,
      unit_price: monto,
      currency_id: 'ARS',
    }],
    external_reference: p.id,
    metadata: { pedido: p.id },
    back_urls: {
      success: `${origin}/tienda/pago.html?r=ok&p=${p.id}`,
      pending: `${origin}/tienda/pago.html?r=pendiente&p=${p.id}`,
      failure: `${origin}/tienda/pago.html?r=error&p=${p.id}`,
    },
    auto_return: 'approved',
    notification_url: `${origin}/api/mp/webhook`,
    statement_descriptor: 'TU ESTAMPA SF',
  };
  const res = await fetch('https://api.mercadopago.com/checkout/preferences', {
    method: 'POST',
    headers: { Authorization: `Bearer ${mpToken(env)}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': `${p.id}-${monto}-${Date.now()}` },
    body: JSON.stringify(pref),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.init_point) {
    console.log('Mercado Pago rechazó la preferencia', res.status, JSON.stringify(data).slice(0, 500));
    return json({ error: `Mercado Pago rechazó el pago: ${(data.message || data.error || res.status)}`.slice(0, 160) }, 502);
  }
  return json({ url: data.init_point });
}

/* ---------- Aviso de Mercado Pago (webhook) ---------- */
async function webhook(request, env, ctx) {
  if (!env.MP_ACCESS_TOKEN || !env.SUPABASE_SECRET_KEY) return json({ ok: false }, 200);
  const url = new URL(request.url);
  const body = await request.json().catch(() => ({}));
  const tipo = body.type || body.topic || url.searchParams.get('type') || url.searchParams.get('topic');
  const pagoId = (body.data && body.data.id) || url.searchParams.get('data.id') || url.searchParams.get('id');
  if (tipo !== 'payment' || !/^\d+$/.test(String(pagoId || ''))) return json({ ok: true, ignorado: true });
  // Se consulta el pago directo a Mercado Pago: así nadie puede mandar un aviso falso
  const res = await fetch(`https://api.mercadopago.com/v1/payments/${pagoId}`, { headers: { Authorization: `Bearer ${mpToken(env)}` } });
  if (!res.ok) return json({ ok: false }, 500);   // Mercado Pago reintenta más tarde
  const pago = await res.json();
  const id = pago.external_reference;
  if (pago.status !== 'approved' || !ID_OK.test(String(id || ''))) return json({ ok: true, estado: pago.status });
  const p = await leerPedido(env, id);
  if (!p) return json({ ok: true, sinPedido: true });
  if (p.sena_pagada && p.pago && String(p.pago.id) === String(pago.id)) return json({ ok: true, repetido: true });
  const monto = Number(pago.transaction_amount) || 0;
  if (monto + 1 < montoDe(p)) {
    console.log('Pago menor al esperado', id, monto, montoDe(p));
    return json({ ok: true, montoInsuficiente: true });
  }
  await marcarPagado(env, id, {
    proveedor: 'mercadopago', id: pago.id, estado: pago.status, monto,
    metodo: pago.payment_method_id || '', fecha: pago.date_approved || new Date().toISOString(),
    recargo: Math.max(0, Math.round(monto - montoDe(p))),
  }, monto + 1 >= Number(p.total));
  const aviso = avisarDueno(env, `💰 Pago recibido con Mercado Pago\n${pesos(monto)} · pedido ${p.numero ? `#${p.numero} ` : ''}(${p.id.slice(-6).toUpperCase()})\nCliente: ${(p.cliente || '').slice(0, 60)}\nYa figura como pagado en el panel.`);
  if (ctx && ctx.waitUntil) ctx.waitUntil(aviso); else await aviso;
  return json({ ok: true });
}

/* ---------- Estado del pago (página de regreso) ---------- */
async function estadoPago(request, env) {
  const id = new URL(request.url).searchParams.get('p') || '';
  if (!ID_OK.test(id) || !env.SUPABASE_SECRET_KEY) return json({ pagado: false });
  const p = await leerPedido(env, id).catch(() => null);
  return json({ pagado: !!(p && p.sena_pagada), monto: p ? montoDe(p) : 0, total: p ? Number(p.total) : 0 });
}

/* ---------- Vendedores (links personales) ---------- */
const COD_OK = /^[a-z0-9]{4,16}$/;
async function leerVendedor(env, codigo) {
  if (!COD_OK.test(String(codigo || ''))) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/config?clave=eq.vendedores&select=valor`, { headers: sbHeaders(env) });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  const rows = await res.json();
  const lista = (rows[0] && rows[0].valor && rows[0].valor.lista) || [];
  return lista.find((s) => s.codigo === codigo && s.activo !== false) || null;
}
/* Nombre del vendedor y stock como "hay / pocas / sin stock" (nunca cantidades ni costos) */
async function datosVendedor(request, env) {
  if (!env.SUPABASE_SECRET_KEY) return json({ error: 'No configurado' }, 503);
  const s = await leerVendedor(env, new URL(request.url).searchParams.get('v'));
  if (!s) return json({ error: 'Link de vendedor no válido' }, 404);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/variantes?select=modelo_id,color,talle,stock,minimo`, { headers: sbHeaders(env) });
  const vars = res.ok ? await res.json() : [];
  const stock = {};
  vars.forEach((v) => { stock[`${v.modelo_id}|${v.color}|${v.talle}`] = v.stock <= 0 ? 'sin' : v.stock <= (v.minimo || 0) ? 'pocas' : 'hay'; });
  return json({ nombre: s.nombre, pctVenta: Number(s.pctVenta) || 0, pctEntrega: Number(s.pctEntrega) || 0, stock });
}
/* Deja anotado en el pedido qué vendedor lo trajo (solo pedidos de la tienda recién hechos) */
async function asignarVendedor(request, env) {
  if (!env.SUPABASE_SECRET_KEY) return json({ error: 'No configurado' }, 503);
  const { pedido: id, v, entrega } = await request.json().catch(() => ({}));
  if (!ID_OK.test(String(id || ''))) return json({ error: 'Pedido inválido' }, 400);
  const s = await leerVendedor(env, v);
  if (!s) return json({ error: 'Vendedor no válido' }, 404);
  const p = await leerPedido(env, id);
  if (!p || p.origen !== 'tienda') return json({ error: 'No encontramos el pedido' }, 404);
  if (Date.now() - new Date(p.fecha).getTime() > 2 * 3600e3) return json({ error: 'El pedido es de hace mucho' }, 409);
  const hist = Array.isArray(p.historial) ? p.historial : [];
  if (hist.some((h) => h && h.tipo === 'vendedor')) return json({ ok: true, yaTenia: true });
  const nivel = entrega ? 'entrega' : 'venta';
  const marca = { tipo: 'vendedor', codigo: s.codigo, nombre: s.nombre, nivel, pct: Number(nivel === 'entrega' ? s.pctEntrega : s.pctVenta) || 0, fecha: new Date().toISOString(), pagada: null };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/pedidos?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH', headers: { ...sbHeaders(env), Prefer: 'return=minimal' }, body: JSON.stringify({ historial: [...hist, marca] }),
  });
  if (!res.ok) throw new Error(`Supabase PATCH ${res.status}`);
  return json({ ok: true });
}

async function visitarBase() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/modelos?select=id&limit=1`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  });
  return res.status;
}

/* ---------- Respaldo diario de los datos a Google Drive ---------- */
const TABLAS = ['modelos', 'variantes', 'movimientos', 'pedidos', 'config'];
async function respaldoDrive(env) {
  if (!env.SUPABASE_SECRET_KEY) return 'sin clave secreta';
  const h = sbHeaders(env);
  const r = await fetch(`${SUPABASE_URL}/rest/v1/config?clave=eq.drive&select=valor`, { headers: h });
  const drive = r.ok ? ((await r.json())[0] || {}).valor : null;
  if (!drive || !drive.url || !drive.token) return 'Drive sin configurar';
  const data = {};
  for (const t of TABLAS) {
    // De a 1000 filas (es lo máximo que devuelve Supabase por consulta)
    const filas = [];
    for (let desde = 0; ; desde += 1000) {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${t}?select=*&order=${t === 'config' ? 'clave' : 'id'}&offset=${desde}&limit=1000`, { headers: h });
      if (!res.ok) throw new Error(`Supabase ${t} ${res.status}`);
      const parte = await res.json();
      filas.push(...parte);
      if (parte.length < 1000) break;
    }
    data[t] = t === 'config' ? Object.fromEntries(filas.filter((x) => x.clave !== 'drive').map((x) => [x.clave, x.valor])) : filas;
  }
  const fecha = new Date().toISOString();
  const texto = JSON.stringify({ app: 'tuestampa-panel', version: 2, fecha, origen: 'automatico', data });
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  const res = await fetch(drive.url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ clave: drive.token, nombre: `respaldo-datos-${fecha.slice(0, 10)}.json`, tipo: 'application/json', base64: btoa(bin) }),
    redirect: 'follow',
  });
  const out = await res.json().catch(() => ({}));
  if (!out.ok) throw new Error('Drive respondió: ' + (out.error || res.status));
  // Deja anotado el último respaldo automático (lo muestra el panel)
  await fetch(`${SUPABASE_URL}/rest/v1/config`, {
    method: 'POST',
    headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ clave: 'respaldo_auto', valor: { ultimo: fecha, ok: true } }),
  });
  return 'respaldo en Drive ok';
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    try {
      if (pathname === '/api/pago' && request.method === 'POST') return await crearPago(request, env);
      if (pathname === '/api/pago/estado') return await estadoPago(request, env);
      if (pathname === '/api/mp/webhook') return await webhook(request, env, ctx);
      if (pathname === '/api/vendedor' && request.method === 'GET') return await datosVendedor(request, env);
      if (pathname === '/api/vendedor/asignar' && request.method === 'POST') return await asignarVendedor(request, env);
      if (pathname.startsWith('/api/')) return json({ error: 'No encontrado' }, 404);
    } catch (e) {
      console.log('Error en la API', pathname, e && e.message);
      return json({ error: `Error del servidor: ${(e && e.message) || ''}`.slice(0, 200) }, 500);
    }
    // Todo lo demás: la web de siempre (o la página 404)
    return env.ASSETS.fetch(request);
  },
  // Visita diaria (ver "triggers" en wrangler.jsonc)
  async scheduled(event, env, ctx) {
    ctx.waitUntil(visitarBase().then((s) => console.log('Visita diaria a Supabase:', s)));
    ctx.waitUntil(respaldoDrive(env).then((s) => console.log('Respaldo:', s)).catch((e) => console.log('Respaldo falló:', e.message)));
  },
};
