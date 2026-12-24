// El atleta puede pasar un entreno a otro día de la misma semana. El plan no se toca: el cambio se
// guarda aparte ({ sesion, de, a }) y se aplica al leer. Si el entrenador cambia la fecha de la
// sesión después, el cambio deja de valer: manda el entrenador.

import { esFecha, lunesDe, diferenciaDias, diaSemana, DIAS_LARGOS } from './fechas.js';
import { ordenarSesiones } from './plan.js';

const mismaSemana = (a, b) => lunesDe(a) === lunesDe(b);

/** ¿Este cambio sigue valiendo para esta sesión del plan? */
export function cambioVigente(sesion, cambio) {
  return !!cambio && cambio.de === sesion.fecha && esFecha(cambio.a) && cambio.a !== sesion.fecha
    && mismaSemana(cambio.a, sesion.fecha);
}

/** Las sesiones tal como las ve el atleta: en su nuevo día, recordando el del plan (fechaPlan). */
export function conCambios(sesiones, cambios) {
  return ordenarSesiones(sesiones.map((s) => (cambioVigente(s, cambios?.[s.id])
    ? { ...s, fecha: cambios[s.id].a, fechaPlan: s.fecha } : s)));
}

/**
 * Prepara el cambio de una sesión del plan a `destino`. `cambio` es null si vuelve a su día.
 * Devuelve { ok, errores, cambio }.
 */
export function prepararCambio(sesion, destino) {
  if (!esFecha(destino) || !mismaSemana(destino, sesion.fecha)) {
    return { ok: false, errores: ['Solo puedes pasarlo a otro día de la misma semana.'], cambio: null };
  }
  return { ok: true, errores: [], cambio: destino === sesion.fecha ? null : { sesion: sesion.id, de: sesion.fecha, a: destino } };
}

/** Texto de aviso si el cambio carga demasiado, o null. No impide cambiarlo. */
export function avisoAlMover(semana, sesion, destino) {
  const otras = semana.filter((s) => s.id !== sesion.id);
  const mismoDia = otras.find((s) => s.fecha === destino);
  if (mismoDia) return `Ese día ya tienes «${mismoDia.titulo}». Se te juntarían dos entrenos.`;
  if (sesion.intensidad !== 'exigente') return null;
  const pegado = otras.find((s) => s.intensidad === 'exigente' && Math.abs(diferenciaDias(destino, s.fecha)) === 1);
  return pegado ? `Te quedarían dos entrenos exigentes seguidos: este y «${pegado.titulo}».` : null;
}

/** «sábado 9». */
export const diaCorto = (fecha) => `${DIAS_LARGOS[diaSemana(fecha)]} ${Number(fecha.slice(8))}`;
