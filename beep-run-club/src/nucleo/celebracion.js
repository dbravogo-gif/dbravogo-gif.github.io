// Lo que dice la celebración al guardar una valoración. `sesiones` son las de la semana de la
// sesión valorada; `registros`, sus valoraciones por id.

import { validarObjetivo } from './objetivo.js';

export function mensajeCelebracion({ nombre, sid, sesiones = [], registros = {}, objetivo = null, pendiente = false }) {
  const corto = String(nombre ?? '').trim().split(/\s+/)[0];
  const conNombre = (texto) => (corto ? `${texto}, ${corto}` : texto);
  const esta = sesiones.find((s) => s.id === sid);
  const v = validarObjetivo(objetivo);
  const entera = !!esta && (registros[sid]?.hechos?.length ?? 0) >= esta.ejercicios.length;

  let titulo = `¡${conNombre('Buen entreno')}!`;
  let linea = 'Un entreno más en las piernas.';
  if (v.ok && entera && esta.fecha === v.objetivo.fecha) {
    titulo = `¡${v.objetivo.distancia} completado!`;
    linea = `${conNombre('Lo has conseguido')}.`;
  } else if (sesiones.length > 1 && sesiones.every((s) => registros[s.id])) {
    titulo = '¡Semana completada!';
    linea = `${sesiones.length} de ${sesiones.length}. ¡${conNombre('Así se hace')}!`;
  } else if (v.ok && esta && esta.fecha >= v.objetivo.inicio && esta.fecha < v.objetivo.fecha) {
    linea = `Un paso más hacia tu ${v.objetivo.distancia}.`;
  }
  if (pendiente) linea = 'Sin conexión: se enviará cuando tengas cobertura.';
  return { titulo, linea };
}

export function mensajeActividad({ nombre, deporte, pendiente = false }) {
  const corto = String(nombre ?? '').trim().split(/\s+/)[0];
  return {
    titulo: `¡Buen entrenamiento${corto ? `, ${corto}` : ''}!`,
    linea: pendiente ? 'Sin conexión: se enviará cuando tengas cobertura.' : `${deporte} apuntado. ¡Sigue así!`,
  };
}
