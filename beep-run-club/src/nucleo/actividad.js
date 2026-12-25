// Actividad libre: lo que el atleta hace fuera del plan. Solo deporte y duración (y el día).

import { esFecha, sumarDias } from './fechas.js';

// De más a menos habituales. Los primeros PRINCIPALES se ven de entrada; el resto, al pulsar
// «Ver más deportes». «Otro» va siempre al final.
export const PRINCIPALES = 8;
export const DEPORTES = [
  ['correr', 'Correr'], ['caminar', 'Caminar'], ['gimnasio', 'Gimnasio'], ['bici', 'Bici'], ['natacion', 'Natación'], ['padel', 'Pádel'],
  ['trekking', 'Trekking'], ['trail', 'Trail'], ['futbol', 'Fútbol'], ['yoga', 'Yoga'], ['fuerza', 'Fuerza'], ['pilates', 'Pilates'],
  ['tenis', 'Tenis'], ['baloncesto', 'Baloncesto'], ['spinning', 'Spinning'], ['btt', 'BTT'], ['esqui', 'Esquí'], ['cinta', 'Cinta'],
  ['crossfit', 'CrossFit'], ['baile', 'Baile'], ['escalada', 'Escalada'], ['pelota', 'Pelota'], ['eliptica', 'Elíptica'], ['hiit', 'HIIT'],
  ['boxeo', 'Boxeo'], ['golf', 'Golf'], ['voley', 'Vóley'], ['patinaje', 'Patinaje'], ['surf', 'Surf'], ['triatlon', 'Triatlón'],
  ['movilidad', 'Movilidad'], ['snowboard', 'Snowboard'], ['paddlesurf', 'Paddle surf'], ['kayak', 'Kayak'], ['remo', 'Remo'], ['hyrox', 'Hyrox'],
  ['gravel', 'Gravel'], ['pickleball', 'Pickleball'], ['esquifondo', 'Esquí de fondo'], ['otro', 'Otro'],
];
export const MAX_MINUTOS = 1440;
// Cualquier día: hasta un año hacia atrás o hacia delante (el tope solo evita fechas mal escritas).
export const DIAS_ATRAS = 365;
export const DIAS_DELANTE = 365;
export const MAX_NOMBRE = 40;
export const MAX_KM = 1000;

// Deportes en los que se puede apuntar la distancia, y cómo se mide en cada uno lo rápido que se va:
// a pie, minutos por km; sobre ruedas y similares, km/h; nadando, minutos cada 100 m.
export const CON_DISTANCIA = {
  correr: 'min/km', trail: 'min/km', caminar: 'min/km', trekking: 'min/km', cinta: 'min/km',
  bici: 'km/h', btt: 'km/h', gravel: 'km/h', patinaje: 'km/h', esquifondo: 'km/h', kayak: 'km/h', remo: 'km/h', paddlesurf: 'km/h',
  natacion: 'min/100 m',
};

const reloj = (seg) => `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
const decimal = (n) => String(n).replace('.', ',');

/** Ritmo o velocidad calculados a partir del tiempo y los km. null si falta algo. */
export function textoRitmo({ deporte, minutos, segundos = 0, km }) {
  const unidad = CON_DISTANCIA[deporte];
  const total = (minutos || 0) * 60 + (segundos || 0);
  if (!unidad || !(km > 0) || !(total > 0)) return null;
  if (unidad === 'km/h') return `${decimal((Math.round((km * 36000) / total) / 10).toFixed(1))} km/h`;
  const porKm = total / km;
  return `${reloj(Math.round(unidad === 'min/km' ? porKm : porKm / 10))} ${unidad === 'min/km' ? '/km' : '/100 m'}`;
}

/** «27 min 40 s · 5,2 km · 5:19 /km». */
export function textoResumen(a) {
  const tiempo = a.minutos ? `${textoDuracion(a.minutos)}${a.segundos ? ` ${a.segundos} s` : ''}` : null;
  return [a.km ? `${decimal(a.km)} km` : null, tiempo, textoRitmo(a)].filter(Boolean).join(' · ') || 'Sin tiempo ni distancia';
}

/** El que escribió el atleta si eligió «Otro»; si no, el de la lista. */
export const nombreDeporte = (a) => (a.deporte === 'otro' && a.nombre) || (DEPORTES.find(([d]) => d === a.deporte)?.[1] ?? 'Otro');

/** 45 → «45 min»; 90 → «1 h 30 min». */
export function textoDuracion(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} h` : null, m || !h ? `${m} min` : null].filter(Boolean).join(' ');
}

/** `hoy` entra de fuera. Devuelve { ok, errores, actividad }. */
export function validarActividad(a, hoy) {
  const errores = [];
  const actividad = { deporte: a?.deporte, fecha: a?.fecha };
  if (actividad.deporte === 'otro') {
    actividad.nombre = String(a?.nombre ?? '').trim();
    if (!actividad.nombre || actividad.nombre.length > MAX_NOMBRE) errores.push('Escribe qué deporte es.');
  }
  if (!DEPORTES.some(([d]) => d === actividad.deporte)) errores.push('Elige el deporte.');
  // En los deportes de distancia el tiempo es opcional; en el resto, hace falta la duración.
  const distancia = !!CON_DISTANCIA[actividad.deporte];
  if (!distancia || a?.minutos != null) {
    if (Number.isInteger(a?.minutos) && a.minutos >= 1 && a.minutos <= MAX_MINUTOS) actividad.minutos = a.minutos;
    else errores.push(distancia ? 'Revisa el tiempo.' : 'Indica cuántos minutos.');
  }
  // Distancia (y segundos, para afinar el ritmo): opcionales y solo donde tienen sentido.
  if (CON_DISTANCIA[actividad.deporte]) {
    if (a.km != null) {
      if (!(Number.isFinite(a.km) && a.km > 0 && a.km <= MAX_KM)) errores.push('Revisa los kilómetros.');
      else actividad.km = Math.round(a.km * 100) / 100 || 0.01;
    }
    if (a.segundos && actividad.minutos) {
      if (!(Number.isInteger(a.segundos) && a.segundos > 0 && a.segundos <= 59)) errores.push('Los segundos van de 0 a 59.');
      else actividad.segundos = a.segundos;
    }
  }
  if (!esFecha(actividad.fecha)) errores.push('Elige el día.');
  else if (actividad.fecha < sumarDias(hoy, -DIAS_ATRAS) || actividad.fecha > sumarDias(hoy, DIAS_DELANTE)) errores.push('Ese día queda demasiado lejos.');
  return { ok: errores.length === 0, errores, actividad };
}

/** La más reciente primero. */
export const ordenarActividades = (lista) => [...lista].sort((x, y) => y.fecha.localeCompare(x.fecha) || x.id.localeCompare(y.id));
