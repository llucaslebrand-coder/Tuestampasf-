/* ==========================================================
   Configuración de la tienda Tu Estampa SF
   La usan la página de inicio, la tienda y el panel.
   La clave "publishable" es pública a propósito: la seguridad la dan
   las reglas de supabase/schema.sql.
   ========================================================== */
window.TIENDA_CONFIG = {
  // Supabase: Project URL y clave publishable (o anon public)
  supabaseUrl: 'https://mqbmmzoutrexqebszpqt.supabase.co',
  supabaseKey: 'sb_publishable_SbFNSnBsBg-4safCAEsErA_ZUFEMZ93',
  // WhatsApp del negocio: ÚNICO lugar donde se guarda el número.
  // Lo usan la portada, la tienda, el DTF, los stickers, el pago y el panel (recibos y listas).
  // Con código de área, sin 0 ni 15: 342 479-0005
  whatsapp: '3424790005',
  instagram: 'tuestampasf',
  // Seña para confirmar los pedidos de la tienda (por transferencia)
  alias: 'tuestampasf',
  sena: 10000,
};
