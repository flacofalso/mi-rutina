// Texto de resumen de la sesión para enviar al entrenador por WhatsApp.
import { fmtNum } from './ui.js';

const CARAS = ['', '😫', '😕', '😐', '🙂', '💪'];
export const SENSACIONES = ['', 'Muy mal', 'Mal', 'Normal', 'Bien', 'Excelente'];

// Una serie con datos reales (las cargas sugeridas sin tocar no cuentan).
const conDatos = (r) => r.hecho || r.reps || r.rpe || (r.kg !== '' && r.kg != null && !r.kgSugerido);

// "S3: 23 kg × 15 · RIR 0 🎥"  (o "· @8" en ejercicios con RPE)
export function lineaSerie(r, n, grabar = false, intensidad = '') {
  const kg = r.kg === '' || r.kg == null ? 'sin carga' : typeof r.kg === 'number' ? `${fmtNum(r.kg)} kg` : String(r.kg);
  const reps = r.reps !== '' && r.reps != null ? ` × ${r.reps}` : '';
  const v = String(r.rpe ?? '').trim();
  const rpe = !v ? '' : ` · ${v.startsWith('@') || /rir/i.test(v) ? v : /rir/i.test(intensidad) ? 'RIR ' + v : '@' + v}`;
  return `S${n}: ${kg}${reps}${rpe}${grabar ? ' 🎥' : ''}`;
}

// Textos breves para enviar junto a cada video: solo las series que se graban.
//   Extensiones de tricep con agarre V en polea alta
//   S3: 23 kg × 15 · @0 🎥
export function textosVideos(s) {
  return s.ejercicios.flatMap((e) => (e.grabar || [])
    .filter((n) => e.registros[n - 1] && conDatos(e.registros[n - 1]))
    .map((n) => ({ ejercicio: e.nombre, serie: n, texto: `${e.nombre}
${lineaSerie(e.registros[n - 1], n, true, e.intensidad)}` })));
}

export function textoResumen(s) {
  const fecha = new Date(s.fecha).toLocaleDateString('es-CL', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = (iso) => new Date(iso).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const l = [];
  l.push(`🏋️ *${s.semana} · ${s.diaNombre || 'Día ' + s.dia}*`);
  l.push(`📅 ${fecha.charAt(0).toUpperCase() + fecha.slice(1)}${s.fin ? ` · ${hora(s.fecha)}–${hora(s.fin)}` : ''}`);
  if (s.pesoCorporal) l.push(`⚖️ Peso corporal: ${fmtNum(s.pesoCorporal)} kg`);
  if (s.sensacion) l.push(`${CARAS[s.sensacion]} Cómo me sentí: ${s.sensacion}/5 (${SENSACIONES[s.sensacion]})`);
  if (s.notas?.trim()) l.push(`📝 ${s.notas.trim()}`);
  l.push('');

  const videos = [];
  for (const e of s.ejercicios) {
    const hechas = e.registros.map((r, i) => ({ ...r, i })).filter(conDatos);
    l.push(`*${e.nombre}* (${e.series}×${e.reps} · ${e.intensidad})`);
    if (!hechas.length) { l.push('   — no realizado'); continue; }
    for (const r of hechas) {
      const grabar = e.grabar?.includes(r.i + 1);
      if (grabar) videos.push(`${e.nombre} S${r.i + 1}`);
      l.push(`   ${lineaSerie(r, r.i + 1, grabar, e.intensidad)}`);
    }
    if (e.nota?.trim()) l.push(`   📝 ${e.nota.trim()}`);
  }
  if (videos.length) {
    l.push('');
    l.push(`🎥 Videos adjuntos: ${videos.join(', ')}`);
  }
  return l.join('\n');
}
