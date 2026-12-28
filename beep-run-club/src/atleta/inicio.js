// Pantalla de inicio: qué toca hoy, los accesos a la semana y al mes, y lo que queda.

import { h, icono, montar } from '../comun/ui.js';
import { ordenarSesiones } from '../nucleo/plan.js';
import { estadoSesion, ESFUERZO } from '../nucleo/registro.js';
import { etiquetaDia, fechaLarga, sumarDias, lunesDe, DIAS_LARGOS, diaSemana } from '../nucleo/fechas.js';
import { claveMes, mesDe } from '../nucleo/calendario.js';
import { resumenObjetivo } from '../nucleo/objetivo.js';
import { cabecera, barra } from './semana.js';
import { nombreDeporte, textoResumen } from '../nucleo/actividad.js';

const ejercicios = (n) => `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}`;
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export async function pantallaInicio(ctx) {
  const { atletaId, nombre } = ctx.sesion;
  const hoy = ctx.hoy();
  const contenido = h('div', { 'aria-busy': 'true' }, h('p', { class: 'descanso' }, 'Cargando tu plan…'));

  montar(
    cabecera(ctx),
    h('p', { class: 'antetitulo inicio-fecha' }, mayuscula(fechaLarga(hoy))),
    h('h1', { class: 'inicio-saludo' }, `Hola, ${nombre.trim().split(/\s+/)[0]}`),
    ctx.almacen.tipo === 'demo' ? h('p', { class: 'aviso-demo' }, 'Modo demo: datos de ejemplo guardados en este móvil.') : null,
    contenido,
    barra(ctx, 'inicio'),
  );

  let sesiones, registros;
  // Solo si el entrenador se las ha activado a este atleta.
  const pideLibres = ctx.almacen.actividadesLibres(atletaId).catch(() => false);
  // Las actividades libres de los 14 días de antes y de después. Si no se pueden leer, el inicio sale igual.
  const pideActividades = ctx.almacen.actividades(atletaId, sumarDias(hoy, -14), sumarDias(hoy, 14)).catch(() => []);
  // Si no se puede leer el objetivo, el inicio sale igual, sin su tarjeta.
  const pideObjetivo = ctx.almacen.objetivo(atletaId).catch(() => null);
  try {
    // Una semana atrás para avisar de lo que quedó sin valorar, y una adelante para el descanso.
    sesiones = ordenarSesiones(await ctx.almacen.sesionesEntre(atletaId, sumarDias(hoy, -7), sumarDias(hoy, 7)));
    registros = await ctx.almacen.registros(atletaId, sesiones.map((s) => s.id));
  } catch (e) {
    if (await ctx.siCodigoInvalido(e?.estado)) return;
    contenido.replaceChildren(h('p', { class: 'descanso' }, 'No se ha podido cargar tu plan. Revisa tu conexión.'));
    contenido.removeAttribute('aria-busy');
    return;
  }

  const deHoy = sesiones.filter((s) => s.fecha === hoy);
  const domingo = sumarDias(lunesDe(hoy), 6);
  const quedan = sesiones.filter((s) => s.fecha > hoy && s.fecha <= domingo);
  const sinValorar = sesiones.filter((s) => s.fecha < hoy && !registros[s.id]);

  const objetivo = resumenObjetivo(await pideObjetivo, hoy, sesiones, registros);

  const libres = await pideLibres;
  const actividades = libres ? await pideActividades : [];

  contenido.replaceChildren(...[
    tiraSemana(ctx, hoy, sesiones, registros),
    sinValorar.length ? avisoSinValorar(ctx, sinValorar) : null,
    ...(deHoy.length ? deHoy.map((s) => tarjetaHoy(ctx, s, registros[s.id])) : [descanso(sesiones, hoy)]),
    libres ? h('button', { type: 'button', class: 'boton boton-ancho anadir-actividad', onclick: () => ctx.ir('#/actividad/nueva') }, icono('mas'), 'Añadir actividad') : null,
    objetivo ? tarjetaObjetivo(objetivo) : null,
    h('h2', { class: 'inicio-titulo' }, 'Lo que queda'),
    quedan.length
      ? h('ul', { class: 'quedan' }, quedan.map((s) => fila(ctx, s)))
      : h('p', { class: 'descanso' }, 'No queda nada más esta semana.'),
    actividades.length ? h('h2', { class: 'inicio-titulo' }, 'Tus actividades') : null,
    actividades.length ? h('ul', { class: 'quedan' }, actividades.map((a) => filaActividad(ctx, a))) : null,
  ].filter(Boolean));
  contenido.removeAttribute('aria-busy');
}

// Cuánto falta para el objetivo, en qué semana del plan va y lo que lleva de esta.
function tarjetaObjetivo(o) {
  const barra = (n) => {
    const i = h('i', { class: n < o.semana ? 'hecha' : '' });
    if (n === o.semana && o.hechas) i.style.setProperty('--parte', `${Math.round((o.hechas / o.deLaSemana) * 100)}%`);
    return i;
  };
  return h('section', { class: 'objetivo', 'aria-label': 'Tu plan' },
    h('div', { class: 'objetivo-cabecera' },
      h('h2', {}, o.titulo),
      h('small', {}, o.semana ? `Semana ${o.semana} de ${o.semanas}` : `${o.semanas} ${o.semanas === 1 ? 'semana' : 'semanas'}`)),
    h('div', { class: 'objetivo-barras', 'aria-hidden': 'true' }, Array.from({ length: o.semanas }, (_, n) => barra(n + 1))),
    o.empieza ? h('p', {}, o.empieza) : null,
    o.deLaSemana ? h('p', { class: 'objetivo-puntos' },
      h('span', { 'aria-hidden': 'true' }, Array.from({ length: o.deLaSemana }, (_, n) => h('i', { class: n < o.hechas ? 'hecha' : '' }))),
      `${o.hechas} de ${o.deLaSemana} esta semana`) : null);
}

function tarjetaHoy(ctx, sesion, registro) {
  const estado = estadoSesion(sesion, registro);
  return h('section', { class: 'hoy-tarjeta', 'aria-label': `Hoy: ${sesion.titulo}` },
    h('div', { class: 'hoy-cabecera' },
      h('span', { class: 'antetitulo' }, registro ? 'Hoy' : 'Hoy toca'),
      h('span', { class: 'hoy-etiquetas' },
        sesion.intensidad === 'exigente' ? h('span', { class: 'etiqueta' }, 'Exigente') : null,
        estado === 'hecha' ? h('span', { class: 'etiqueta' }, icono('check'), 'Hecha') : null,
        estado === 'parcial' ? h('span', { class: 'etiqueta' }, 'A medias') : null)),
    h('h2', {}, sesion.titulo),
    h('p', {}, `${ejercicios(sesion.ejercicios.length)}: ${sesion.ejercicios.map((e) => e.nombre).join(' · ')}`),
    registro ? h('p', {}, `Esfuerzo ${registro.esfuerzo} · ${ESFUERZO[registro.esfuerzo]}`) : null,
    sesion.nota ? h('div', { class: 'hoy-nota' }, h('b', {}, 'Tu entrenador'), sesion.nota) : null,
    h('button', { type: 'button', class: 'boton boton-ancho', onclick: () => ctx.ir(`#/sesion/${sesion.id}`) }, 'Ver entreno'),
    registro ? null : h('button', { type: 'button', class: 'boton-texto hoy-cambiar', onclick: () => ctx.ir(`#/sesion/${sesion.id}/mover`) }, 'Hoy no puedo: cambiar de día'));
}

function descanso(sesiones, hoy) {
  const siguiente = sesiones.find((s) => s.fecha > hoy);
  const cuando = siguiente && (siguiente.fecha === sumarDias(hoy, 1) ? 'Mañana' : `El ${DIAS_LARGOS[diaSemana(siguiente.fecha)]}`);
  // Sin nada ni esta semana ni en los próximos días no es descanso: es que aún no hay plan.
  const hayPlan = siguiente || sesiones.some((s) => s.fecha >= lunesDe(hoy));
  return h('section', { class: 'descanso-tarjeta' },
    h('div', { class: 'mascota', 'aria-hidden': 'true' }),
    h('h2', {}, hayPlan ? 'Hoy descansas' : 'Sin entrenos por ahora'),
    h('p', {}, hayPlan ? 'También es parte del plan.' : 'Cuando tu entrenador añada tu plan, lo verás aquí.'),
    siguiente ? h('p', {}, `${cuando}: ${siguiente.titulo}.`) : null);
}

function avisoSinValorar(ctx, pendientes) {
  const n = pendientes.length;
  const ultima = pendientes[n - 1];
  return h('button', { type: 'button', class: 'aviso-valorar', onclick: () => ctx.ir(`#/sesion/${ultima.id}`) },
    h('span', {}, n === 1 ? `Tienes sin valorar: ${ultima.titulo}` : `Tienes ${n} entrenos sin valorar`),
    icono('adelante'));
}

// Los siete días de esta semana: relleno si está valorado, con punto si queda algo, marcado hoy.
function tiraSemana(ctx, hoy, sesiones, registros) {
  const lunes = lunesDe(hoy);
  return h('div', { class: 'tira', role: 'group', 'aria-label': 'Tu semana' },
    Array.from({ length: 7 }, (_, n) => {
      const fecha = sumarDias(lunes, n);
      const delDia = sesiones.filter((s) => s.fecha === fecha);
      const hecho = delDia.length && delDia.every((s) => registros[s.id]);
      const estado = hecho ? 'valorado' : delDia.length ? 'con entreno' : 'sin entreno';
      return h('button', {
        type: 'button',
        class: ['tira-dia', hecho ? 'hecho' : delDia.length ? 'pendiente' : '', fecha === hoy ? 'hoy' : ''].filter(Boolean).join(' '),
        'aria-label': `${fechaLarga(fecha)}: ${estado}`,
        'aria-current': fecha === hoy ? 'date' : null,
        onclick: () => ctx.ir(delDia.length ? `#/sesion/${delDia[0].id}` : '#/semana'),
      }, 'LMXJVSD'[n], h('b', {}, String(Number(fecha.slice(8)))));
    }));
}

function fila(ctx, sesion) {
  const e = etiquetaDia(sesion.fecha);
  return h('li', {},
    h('button', { type: 'button', class: 'fila-sesion', onclick: () => ctx.ir(`#/sesion/${sesion.id}`) },
      h('span', { class: 'fila-dia', 'aria-hidden': 'true' }, e.corto, h('b', {}, e.num)),
      h('span', {},
        h('span', { class: 'oculto-visual' }, `${fechaLarga(sesion.fecha)}: `),
        h('strong', {}, sesion.titulo),
        h('small', {}, `${ejercicios(sesion.ejercicios.length)}${sesion.intensidad === 'exigente' ? ' · exigente' : ''}`))));
}

function filaActividad(ctx, a) {
  const e = etiquetaDia(a.fecha);
  return h('li', {},
    h('button', { type: 'button', class: 'fila-sesion', onclick: () => ctx.ir(`#/actividad/${a.id}`) },
      h('span', { class: 'fila-dia', 'aria-hidden': 'true' }, e.corto, h('b', {}, e.num)),
      h('span', {},
        h('span', { class: 'oculto-visual' }, `${fechaLarga(a.fecha)}: `),
        h('strong', {}, nombreDeporte(a)),
        h('small', {}, textoResumen(a)))));
}
