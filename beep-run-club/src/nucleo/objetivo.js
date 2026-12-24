// El objetivo del plan de un atleta ({ distancia, inicio, fecha }) y lo que enseña su tarjeta de
// inicio. El entrenador lo pone en la ficha; sin objetivo no hay tarjeta.

import { esFecha, lunesDe, sumarDias, diferenciaDias, fechaLarga } from './fechas.js';
import { ordenarSesiones } from './plan.js';

export const DISTANCIAS = ['5K', '10K', '21K'];

export function validarObjetivo(o) {
  const errores = [];
  if (!DISTANCIAS.includes(o?.distancia)) errores.push('Elige la distancia.');
  if (!esFecha(o?.inicio)) errores.push('Pon el día en que empieza el plan.');
  if (!esFecha(o?.fecha)) errores.push('Pon el día del objetivo.');
  if (!errores.length && o.fecha < o.inicio) errores.push('El objetivo no puede ser antes de empezar.');
  if (!errores.length && diferenciaDias(o.inicio, o.fecha) > 7 * 30) errores.push('El plan no puede durar más de 30 semanas.');
  return errores.length ? { ok: false, errores } : { ok: true, objetivo: { distancia: o.distancia, inicio: o.inicio, fecha: o.fecha } };
}

/**
 * Lo que se propone al entrenador a partir del plan cargado: el último tramo de semanas seguidas
 * (una semana entera sin nada lo corta) y la distancia del título de la última sesión, si la dice.
 */
export function proponerObjetivo(sesiones) {
  const orden = ordenarSesiones(sesiones);
  if (!orden.length) return { distancia: '', inicio: '', fecha: '' };
  const ultima = orden[orden.length - 1];
  let inicio = ultima.fecha;
  for (let i = orden.length - 2; i >= 0; i--) {
    if (diferenciaDias(lunesDe(orden[i].fecha), lunesDe(inicio)) > 7) break;
    inicio = orden[i].fecha;
  }
  const distancia = DISTANCIAS.find((d) => new RegExp(`(^|[^0-9])${d}\\b`, 'i').test(ultima.titulo)) ?? '';
  return { distancia, inicio, fecha: ultima.fecha };
}

/**
 * Los datos de la tarjeta, o null si no toca enseñarla. `sesiones` son las que se tengan de esta
 * semana (pueden venir más); `registros`, sus valoraciones por id.
 */
export function resumenObjetivo(objetivo, hoy, sesiones = [], registros = {}) {
  const v = validarObjetivo(objetivo);
  if (!v.ok || hoy > v.objetivo.fecha) return null;
  const { distancia, inicio, fecha } = v.objetivo;
  const faltan = diferenciaDias(hoy, fecha);
  const titulo = faltan === 0 ? `Hoy es tu ${distancia}` : faltan === 1 ? `Tu ${distancia} es mañana` : `Tu ${distancia} en ${faltan} días`;
  const semanas = diferenciaDias(lunesDe(inicio), lunesDe(fecha)) / 7 + 1;
  if (hoy < inicio) {
    return { titulo, semanas, semana: 0, deLaSemana: 0, hechas: 0, empieza: `Empiezas el ${fechaLarga(inicio)}` };
  }
  const lunes = lunesDe(hoy);
  const domingo = sumarDias(lunes, 6);
  const semana = diferenciaDias(lunesDe(inicio), lunes) / 7 + 1;
  const deAhora = sesiones.filter((s) => s.fecha >= lunes && s.fecha <= domingo && s.fecha >= inicio && s.fecha <= fecha);
  return {
    titulo, semanas, semana, empieza: null,
    deLaSemana: deAhora.length,
    hechas: deAhora.filter((s) => registros[s.id]).length,
  };
}
