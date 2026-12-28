// Pantalla de progreso: la semana en un círculo, tres círculos pequeños y dos gráficos de barras.

import { h, montar } from '../comun/ui.js';
import { desdeProgreso, resumenProgreso } from '../nucleo/progreso.js';
import { sumarDias, lunesDe } from '../nucleo/fechas.js';
import { cabecera, barra } from './semana.js';

const decimal = (n) => String(n).replace('.', ',');
const corta = (fecha) => `${Number(fecha.slice(8))}/${Number(fecha.slice(5, 7))}`;

export async function pantallaProgreso(ctx) {
  const { atletaId } = ctx.sesion;
  const hoy = ctx.hoy();
  const turno = ctx.turno;
  const contenido = h('div', { 'aria-busy': 'true' }, h('p', { class: 'descanso' }, 'Cargando tu progreso…'));
  montar(
    cabecera(ctx, { atras: { etiqueta: 'Volver al inicio', accion: () => ctx.volver('#/') } }),
    h('h1', { class: 'progreso-titulo' }, 'Tu progreso'),
    contenido,
    barra(ctx, 'progreso'),
  );

  let datos;
  try {
    const desde = desdeProgreso(await ctx.almacen.objetivo(atletaId).catch(() => null), hoy);
    const hasta = sumarDias(lunesDe(hoy), 6);
    const sesiones = await ctx.almacen.sesionesEntre(atletaId, desde, hasta);
    const registros = await ctx.almacen.registros(atletaId, sesiones.map((s) => s.id));
    const actividades = await ctx.almacen.actividades(atletaId, desde, hasta).catch(() => []);
    datos = resumenProgreso({ desde, hoy, sesiones, registros, actividades });
  } catch (e) {
    if (await ctx.siCodigoInvalido(e?.estado)) return;
    if (turno !== ctx.turno) return;
    contenido.replaceChildren(h('p', { class: 'descanso' }, 'No se ha podido cargar tu progreso. Revisa tu conexión.'));
    contenido.removeAttribute('aria-busy');
    return;
  }
  if (turno !== ctx.turno) return;

  const semana = datos.semanas[datos.semanas.length - 1];
  contenido.replaceChildren(
    h('section', { class: 'progreso-semana' },
      h('h2', {}, 'Esta semana'),
      anillo('grande', semana.hechos, semana.puestos, `${semana.hechos} de ${semana.puestos}`, 'entrenos'),
      h('p', {}, mensaje(semana)),
      h('p', { class: 'progreso-km' }, `${decimal(semana.km)} km apuntados`)),
    h('section', { class: 'progreso-anillos' },
      anillo('', datos.hechos, datos.tocaban, `${datos.hechos}/${datos.tocaban}`, 'valorados'),
      anillo('', datos.esfuerzo ?? 0, 10, datos.esfuerzo == null ? '–' : decimal(datos.esfuerzo), 'esfuerzo medio'),
      anillo('', 1, datos.km ? 1 : 0, decimal(datos.km), 'km en total')),
    linea('Ritmo medio', datos.semanas, (w) => w.ritmo, (v) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`,
      true, (min, max) => { const extra = Math.max(0, 90 - (max - min)) / 2; return [min - extra, max + extra]; }, 'Minutos por km. Más arriba, más rápido. Sale de lo que apuntas con distancia y tiempo.'),
    linea('Esfuerzo por semana', datos.semanas, (w) => w.esfuerzo, decimal, false, () => [1, 10],
      'Media de tus valoraciones, del 1 al 10.'),
    grafico('Entrenos por semana', datos.semanas, (w) => w.hechos, (w) => w.puestos,
      (w) => `${w.hechos} de ${w.puestos}`, 'Borde: puestos en tu plan. Relleno: valorados.'),
    grafico('Kilómetros por semana', datos.semanas, (w) => w.km, () => 0,
      (w) => decimal(w.km), 'Solo cuentan los km que apuntas al valorar o al añadir una actividad.'),
  );
  contenido.removeAttribute('aria-busy');
}

const svg = (etiqueta, atributos, texto) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
  for (const [k, v] of Object.entries(atributos)) n.setAttribute(k, v);
  if (texto != null) n.textContent = texto;
  return n;
};

// Gráfico de línea: un punto por semana con dato. Las semanas sin dato se saltan.
function linea(titulo, semanas, valor, texto, alReves, escala, pie) {
  const con = semanas.map((w, i) => ({ i, v: valor(w), lunes: w.lunes })).filter((p) => p.v != null);
  if (!con.length) return h('section', { class: 'grafico' }, h('h2', {}, titulo), h('p', {}, `Todavía no hay datos. ${pie}`));
  // La escala no se ajusta a los datos sin más: una diferencia pequeña no debe parecer enorme.
  const [min, max] = escala(Math.min(...con.map((p) => p.v)), Math.max(...con.map((p) => p.v)));
  const x = (i) => (semanas.length === 1 ? 172 : 44 + (i * 254) / (semanas.length - 1));
  const y = (v) => {
    const parte = (v - min) / (max - min);
    return 28 + (alReves ? parte : 1 - parte) * 82;
  };
  const dibujo = svg('svg', { viewBox: '0 0 320 140', role: 'img', 'aria-label': `${titulo}: ${con.map((p) => `semana del ${corta(p.lunes)}, ${texto(p.v)}`).join('; ')}` });
  // Tres líneas de escala con su valor.
  for (const v of [min, (min + max) / 2, max]) {
    dibujo.append(svg('line', { x1: 30, x2: 312, y1: y(v), y2: y(v) }));
    dibujo.append(svg('text', { x: 12, y: y(v) + 3 }, texto(alReves ? Math.round(v) : Math.round(v * 10) / 10)));
  }
  const puntos = con.map((p) => `${x(p.i)},${y(p.v)}`).join(' ');
  dibujo.append(svg('polygon', { class: 'area', points: `${x(con[0].i)},118 ${puntos} ${x(con[con.length - 1].i)},118` }));
  dibujo.append(svg('polyline', { points: puntos }));
  for (const p of con) {
    dibujo.append(svg('circle', { cx: x(p.i), cy: y(p.v), r: 5 }));
    dibujo.append(svg('text', { x: x(p.i), y: y(p.v) - 11, class: 'valor' }, texto(p.v)));
  }
  semanas.forEach((w, i) => dibujo.append(svg('text', { x: x(i), y: 136 }, corta(w.lunes))));
  const [antes, ahora] = [con[con.length - 2], con[con.length - 1]];
  // El ritmo son segundos por km: se dice en segundos y «más rápido», que se entiende mejor.
  const cambio = !antes ? null : alReves
    ? comparar(antes.v - ahora.v, (d) => `${d} s/km`, 'más rápido', 'más lento')
    : comparar(Math.round((ahora.v - antes.v) * 10) / 10, decimal, 'más', 'menos');
  return h('section', { class: 'grafico' }, encabezado(titulo, texto(ahora.v), cambio), dibujo, h('p', {}, pie));
}

function comparar(d, texto, sube, baja) {
  if (!d) return 'Igual que la anterior';
  return `${d > 0 ? '▲' : '▼'} ${texto(Math.abs(d))} ${d > 0 ? sube : baja} que la anterior`;
}

// Título, la última cifra en grande y cuánto cambia respecto a la semana anterior con dato.
const encabezado = (titulo, cifra, cambio) => h('header', {},
  h('h2', {}, titulo),
  h('strong', {}, cifra),
  cambio ? h('em', {}, cambio) : null);

function mensaje({ hechos, puestos }) {
  if (!puestos) return 'Semana sin entrenos en tu plan.';
  if (hechos >= puestos) return '¡Semana completa!';
  if (!hechos) return 'A por el primero.';
  return puestos - hechos === 1 ? 'Te queda uno.' : `Te quedan ${puestos - hechos}.`;
}

// Un círculo que se llena: la parte hecha de un total.
function anillo(clase, parte, total, dentro, rotulo) {
  const pct = total ? Math.min(100, Math.round((parte / total) * 100)) : 0;
  return h('div', { class: `anillo ${clase}`.trim(), role: 'img', 'aria-label': `${rotulo}: ${dentro}` },
    h('div', { class: 'anillo-aro', style: { background: `conic-gradient(var(--aro) ${pct}%, var(--aro-fondo) 0)` } },
      h('div', { class: 'anillo-centro' }, h('b', {}, dentro), clase ? h('small', {}, rotulo) : null)),
    clase ? null : h('small', {}, rotulo));
}

function grafico(titulo, semanas, valor, meta, texto, pie) {
  const maximo = Math.max(1, ...semanas.map((w) => Math.max(valor(w), meta(w))));
  const alto = (v) => `${Math.round((v / maximo) * 100)}%`;
  // Sin comparar con la semana pasada: esta aún no ha terminado y siempre saldría perdiendo.
  const ahora = semanas[semanas.length - 1];
  return h('section', { class: 'grafico' },
    encabezado(titulo, texto(ahora), 'Esta semana, aún en curso'),
    h('ul', {}, semanas.map((w) => h('li', { 'aria-label': `Semana del ${corta(w.lunes)}: ${texto(w)}` },
      h('b', { 'aria-hidden': 'true' }, texto(w)),
      h('span', { 'aria-hidden': 'true' },
        meta(w) ? h('i', { class: 'meta', style: { height: alto(meta(w)) } }) : null,
        h('i', { style: { height: alto(valor(w)) } })),
      h('small', { 'aria-hidden': 'true' }, corta(w.lunes))))),
    h('p', {}, pie));
}
