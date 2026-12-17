/* =========================================================
   Guía de talles de la tienda: «¿Qué talle soy?»
   Tabla de medidas (1 a 10 con su letra) y una ayuda que sugiere
   el talle a partir del ancho de una remera que te quede bien.
   ========================================================= */
(() => {
  'use strict';

  // número, letra, ancho de axila a axila y largo (cm)
  const TALLES = [
    [1, 'S', 47, 67], [2, 'M', 49, 69], [3, 'L', 53, 72], [4, 'XL', 55, 74], [5, 'XXL', 58, 76],
    [6, '3XL', 60, 80], [7, '4XL', 62, 82], [8, '5XL', 66, 84], [9, '6XL', 68, 86], [10, '7XL', 70, 90],
  ];

  let dlg = null;

  function fila([n, letra, ancho, largo], i) {
    const titulo = i === 0 ? '<tr class="tg-sec"><th colspan="3" scope="colgroup">Línea clásica</th></tr>'
      : i === 5 ? '<tr class="tg-sec"><th colspan="3" scope="colgroup">Talles especiales</th></tr>' : '';
    return `${titulo}<tr data-n="${n}"><th scope="row"><b>${n}</b> <span>(${letra})</span></th><td>${ancho} cm</td><td>${largo} cm</td></tr>`;
  }

  // El talle que corresponde: el primero cuyo ancho alcanza al de la remera que te queda bien
  function sugerir(ancho) {
    if (!(ancho > 30 && ancho < 120)) return null;
    return TALLES.find((t) => t[2] >= ancho - 0.5) || TALLES[TALLES.length - 1];
  }

  function crear() {
    dlg = document.createElement('dialog');
    dlg.className = 'tg-dialog';
    dlg.setAttribute('aria-labelledby', 'tg-titulo');
    dlg.innerHTML = `
      <div class="tg-head">
        <h2 id="tg-titulo">¿Qué talle soy?</h2>
        <button type="button" class="tg-cerrar" aria-label="Cerrar">✕</button>
      </div>
      <p class="tg-sub">Remeras de algodón peinado · medidas en centímetros</p>
      <div class="tg-ayuda">
        <label for="tg-ancho"><b>Medí una remera que te quede bien</b>: apoyala estirada y medí de axila a axila.</label>
        <div class="tg-ayuda-fila">
          <input type="number" id="tg-ancho" min="30" max="120" step="0.5" inputmode="decimal" placeholder="Ej.: 52">
          <span>cm</span>
        </div>
        <p class="tg-res" id="tg-res" aria-live="polite"></p>
      </div>
      <table class="tg-tabla">
        <thead><tr><th scope="col">Talle</th><th scope="col">Ancho<small>de axila a axila</small></th><th scope="col">Largo<small>del hombro al ruedo</small></th></tr></thead>
        <tbody>${TALLES.map(fila).join('')}</tbody>
      </table>
      <p class="tg-nota">Las medidas pueden variar de 1 a 2 cm porque se toman al cortar la prenda. ¿Dudas? Escribinos y te ayudamos a elegir.</p>`;
    document.body.appendChild(dlg);

    const cerrar = () => dlg.close();
    dlg.querySelector('.tg-cerrar').addEventListener('click', cerrar);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) cerrar(); });   // tocar afuera cierra

    const inp = dlg.querySelector('#tg-ancho'), res = dlg.querySelector('#tg-res');
    inp.addEventListener('input', () => {
      dlg.querySelectorAll('tr.tg-sug').forEach((r) => r.classList.remove('tg-sug'));
      const t = sugerir(Number(inp.value.replace(',', '.')));
      if (!t) { res.innerHTML = ''; return; }
      const fila = dlg.querySelector(`tr[data-n="${t[0]}"]`);
      if (fila) { fila.classList.add('tg-sug'); fila.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      // Si el modelo elegido tiene ese talle, se puede sumar directo
      const boton = [...document.querySelectorAll('#sizes button')].find((b) => b.textContent.trim().split(/\s/)[0] === String(t[0]) && !b.disabled);
      res.innerHTML = `Te recomendamos el <b>talle ${t[0]} (${t[1]})</b>: mide ${t[2]} cm de ancho.`
        + (boton ? ' <button type="button" class="tg-sumar">Sumar una talle ' + t[0] + '</button>' : '');
      const sumar = res.querySelector('.tg-sumar');
      if (sumar) sumar.addEventListener('click', () => { boton.click(); cerrar(); });
    });
  }

  function abrir() {
    if (!dlg) crear();
    dlg.showModal();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('talle-guia');
    if (b) b.addEventListener('click', abrir);
  });

  window.TETalles = { abrir };
})();
