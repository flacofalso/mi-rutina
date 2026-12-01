import { state, eliminarSesion, norm } from '../data.js';
import {
  esc, fmtFecha, fmtHora, fmtNum, toast, compartirTexto, copiarTexto, elegirArchivo, puedeCompartirArchivos, compartirVideo,
} from '../ui.js';
import { textoResumen, textosVideos } from '../resumen.js';

export function vistaHistorial(el, params) {
  if (params.id) return detalle(el, params.id);
  const ses = state.sesiones;

  // Progreso: mejor serie (más kilos) por ejercicio y sesión
  const ejercicios = [...new Set(ses.flatMap((s) => s.ejercicios.map((e) => e.nombre)))].sort((a, b) => a.localeCompare(b));
  const sel = params.ej && ejercicios.find((n) => norm(n) === norm(decodeURIComponent(params.ej)));

  el.innerHTML = `
    <h2 class="titulo-pag">Historial</h2>
    ${ses.length ? `
    <ul class="lista-sesiones">
      ${ses.map((s) => {
        const series = s.ejercicios.reduce((a, e) => a + e.registros.filter((r) => r.hecho).length, 0);
        return `<li><a href="#/historial/${s.id}" class="tarjeta fila-sesion">
          <div><b>${esc(s.diaNombre)}</b> · ${esc(s.semana)}<small>${esc(fmtFecha(s.fecha))} · ${series} series${s.pesoCorporal ? ` · ${fmtNum(s.pesoCorporal)} kg` : ''}</small></div>
          <span class="flecha">›</span></a></li>`;
      }).join('')}
    </ul>

    <section class="seccion">
      <h2 class="titulo-sec">Progreso por ejercicio</h2>
      <select id="sel-ej" class="campo-select">
        <option value="">Elige un ejercicio…</option>
        ${ejercicios.map((n) => `<option value="${esc(n)}" ${n === sel ? 'selected' : ''}>${esc(n)}</option>`).join('')}
      </select>
      ${sel ? tablaProgreso(sel) : ''}
    </section>` : '<p class="vacio">Aún no registras sesiones. Cuando termines un entrenamiento aparecerá aquí.</p>'}`;

  const s = el.querySelector('#sel-ej');
  if (s) s.onchange = () => { location.hash = s.value ? `#/historial/ej/${encodeURIComponent(s.value)}` : '#/historial'; };
}

const kgCorto = (k) => (typeof k === 'number' ? fmtNum(k) : String(k ?? ''));

function tablaProgreso(nombre) {
  const filas = [];
  for (const s of state.sesiones) {
    const e = s.ejercicios.find((x) => norm(x.nombre) === norm(nombre));
    const hechas = e?.registros.filter((r) => r.hecho && r.kg !== '' && r.kg != null);
    if (!hechas?.length) continue;
    // Solo los kilos numéricos cuentan para la mejor serie y el volumen ("18 + 2 placas" se muestra tal cual)
    const numericas = hechas.filter((r) => typeof r.kg === 'number');
    const mejor = numericas.length
      ? numericas.reduce((a, r) => (r.kg > a.kg || (r.kg === a.kg && Number(r.reps) > Number(a.reps)) ? r : a))
      : hechas[0];
    const vol = numericas.reduce((a, r) => a + r.kg * (Number(r.reps) || 0), 0);
    filas.push({ fecha: s.fecha, mejor, vol, series: hechas.map((r) => `${kgCorto(r.kg)}×${r.reps || '–'}`).join(' · ') });
  }
  if (!filas.length) return '<p class="vacio">Sin registros con kilos para este ejercicio.</p>';
  return `<table class="tabla">
    <thead><tr><th>Fecha</th><th>Mejor serie</th><th>Volumen</th></tr></thead>
    <tbody>${filas.map((f) => `<tr><td>${esc(fmtFecha(f.fecha, { day: 'numeric', month: 'short' }))}</td><td><b>${esc(kgCorto(f.mejor.kg))}${typeof f.mejor.kg === 'number' ? ' kg' : ''} × ${esc(f.mejor.reps || '–')}</b><small>${esc(f.series)}</small></td><td>${f.vol ? Math.round(f.vol).toLocaleString('es-CL') + ' kg' : '–'}</td></tr>`).join('')}</tbody>
  </table>`;
}

function detalle(el, id) {
  const s = state.sesiones.find((x) => x.id === id);
  if (!s) { el.innerHTML = '<p class="vacio">No se encontró la sesión.</p>'; return; }
  const texto = textoResumen(s);
  const videos = textosVideos(s);
  const conArchivos = puedeCompartirArchivos();
  const archivos = {}; // video elegido para cada tarjeta

  el.innerHTML = `
    <a href="#/historial" class="btn btn-texto">‹ Historial</a>
    <header class="cab-sesion"><div><p class="sobre">${esc(s.semana)} · ${esc(fmtFecha(s.fecha))} · ${fmtHora(s.fecha)}</p><h2>${esc(s.diaNombre)}</h2></div></header>

    ${videos.length ? `
    <section class="seccion para-entrenador">
      <h2 class="titulo-sec">🎥 Para el entrenador</h2>
      <p class="ayuda">Cada video va con su texto. ${conArchivos
        ? 'Toca <b>Adjuntar video</b>, elige la grabación y luego <b>Enviar</b>. El texto también queda copiado: si WhatsApp no lo muestra, pégalo como descripción del video.'
        : 'Copia el texto y envíalo junto al video en WhatsApp.'}</p>
      ${videos.map((v, k) => `
        <article class="tarjeta video-envio" data-v="${k}">
          <pre class="resumen corto">${esc(v.texto)}</pre>
          <p class="archivo-elegido" hidden></p>
          <div class="acciones">
            ${conArchivos ? `<button class="btn btn-wsp" data-adjuntar="${k}">🎥 Adjuntar video</button>` : `<button class="btn btn-wsp" data-enviartexto="${k}">Enviar texto</button>`}
            <button class="btn btn-sec" data-copiar="${k}">Copiar texto</button>
          </div>
        </article>`).join('')}
      ${videos.length > 1 ? '<button class="btn btn-texto" id="copiar-todos">Copiar los textos de todos los videos</button>' : ''}
    </section>` : ''}

    <details class="tarjeta resumen-completo" ${videos.length ? '' : 'open'}>
      <summary>Resumen completo de la sesión</summary>
      <pre class="resumen">${esc(texto)}</pre>
      <div class="acciones">
        <button class="btn btn-sec" id="compartir">Enviar por WhatsApp</button>
        <button class="btn btn-sec" id="copiar">Copiar texto</button>
      </div>
    </details>
    <button class="btn btn-texto btn-peligro" id="eliminar">Eliminar sesión</button>`;

  el.onclick = async (ev) => {
    const t = ev.target;
    const adj = t.closest('[data-adjuntar]');
    if (adj) {
      const k = +adj.dataset.adjuntar;
      const tarjeta = adj.closest('.video-envio');
      if (archivos[k]) {
        // Segundo toque: enviar (iOS exige que compartir ocurra en un toque del usuario)
        const r = await compartirVideo(videos[k].texto, archivos[k]);
        if (r === 'compartido') { tarjeta.classList.add('enviado'); adj.textContent = '✓ Enviado · reenviar'; }
        else if (r === 'error') toast('No se pudo compartir el video. El texto quedó copiado: adjunta el video en WhatsApp y pégalo.', 5000);
        return;
      }
      copiarTexto(videos[k].texto); // respaldo por si WhatsApp descarta el texto
      const f = await elegirArchivo('video/*');
      if (!f) return;
      archivos[k] = f;
      const info = tarjeta.querySelector('.archivo-elegido');
      info.textContent = `📎 ${f.name} · ${(f.size / 1048576).toFixed(1).replace('.', ',')} MB`;
      info.hidden = false;
      adj.textContent = 'Enviar a WhatsApp';
      return;
    }
    const cop = t.closest('[data-copiar]');
    if (cop) { toast((await copiarTexto(videos[+cop.dataset.copiar].texto)) ? 'Texto copiado' : 'No se pudo copiar'); return; }
    const env = t.closest('[data-enviartexto]');
    if (env) { compartirTexto(videos[+env.dataset.enviartexto].texto); return; }
    if (t.closest('#copiar-todos')) { toast((await copiarTexto(videos.map((v) => v.texto).join('\n\n'))) ? 'Textos copiados' : 'No se pudo copiar'); }
  };

  el.querySelector('#compartir').onclick = () => compartirTexto(texto);
  el.querySelector('#copiar').onclick = async () => toast((await copiarTexto(texto)) ? 'Resumen copiado' : 'No se pudo copiar');
  el.querySelector('#eliminar').onclick = async () => {
    if (!confirm('¿Eliminar esta sesión del historial?')) return;
    await eliminarSesion(id);
    location.hash = '#/historial';
  };
}
