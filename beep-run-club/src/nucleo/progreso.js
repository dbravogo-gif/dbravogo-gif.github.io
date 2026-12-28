// Lo que enseña «Progreso»: por semanas, entrenos puestos y valorados y kilómetros apuntados.
// Solo sale de lo que ya se guarda: el plan, las valoraciones y las actividades libres.

import { lunesDe, sumarDias, diferenciaDias } from './fechas.js';

export const MAX_SEMANAS = 8;
const A_PIE = ['correr', 'trail', 'cinta'];
const redondo = (n) => Math.round(n * 10) / 10;

/** Primer lunes que se enseña: el del comienzo del plan, sin pasar de las últimas ocho semanas. */
export function desdeProgreso(objetivo, hoy) {
  const tope = sumarDias(lunesDe(hoy), -7 * (MAX_SEMANAS - 1));
  const inicio = objetivo?.inicio && objetivo.inicio <= hoy ? lunesDe(objetivo.inicio) : tope;
  return inicio > tope ? inicio : tope;
}

export function resumenProgreso({ desde, hoy, sesiones = [], registros = {}, actividades = [] }) {
  const n = diferenciaDias(desde, lunesDe(hoy)) / 7 + 1;
  const semanas = Array.from({ length: n }, (_, i) => ({ lunes: sumarDias(desde, 7 * i), puestos: 0, hechos: 0, km: 0, suma: 0, seg: 0, kmSeg: 0 }));
  const semanaDe = (fecha) => semanas[diferenciaDias(desde, lunesDe(fecha)) / 7];
  let tocaban = 0; let hechos = 0; let esfuerzo = 0;
  for (const s of sesiones) {
    const w = semanaDe(s.fecha);
    if (!w) continue;
    const r = registros[s.id];
    w.puestos += 1;
    if (r || s.fecha <= hoy) tocaban += 1;
    if (!r) continue;
    w.hechos += 1;
    hechos += 1;
    esfuerzo += r.esfuerzo;
    w.suma += r.esfuerzo;
    for (const c of Object.values(r.carrera ?? {})) {
      w.km += c.distancia ?? 0;
      // Para el ritmo solo vale lo que tiene distancia y tiempo a la vez.
      if (c.distancia && c.tiempo) { w.kmSeg += c.distancia; w.seg += c.tiempo; }
    }
  }
  for (const a of actividades) {
    const w = semanaDe(a.fecha);
    if (!w || !a.km || !A_PIE.includes(a.deporte)) continue;
    w.km += a.km;
    if (a.minutos) { w.kmSeg += a.km; w.seg += a.minutos * 60 + (a.segundos ?? 0); }
  }
  const km = redondo(semanas.reduce((t, w) => t + w.km, 0));
  semanas.forEach((w) => {
    w.km = redondo(w.km);
    w.ritmo = w.kmSeg ? Math.round(w.seg / w.kmSeg) : null; // segundos por km
    w.esfuerzo = w.hechos ? redondo(w.suma / w.hechos) : null;
    delete w.suma; delete w.seg; delete w.kmSeg;
  });
  // Las semanas vacías del principio no se enseñan (quien acaba de empezar).
  const primera = semanas.findIndex((w) => w.puestos || w.km);
  semanas.splice(0, primera < 0 ? semanas.length - 1 : primera);
  return { semanas, hechos, tocaban, km, esfuerzo: hechos ? redondo(esfuerzo / hechos) : null };
}
