// Pantalla de la semana: de lunes a domingo, con hoy resaltado. También la cabecera común.

import { claveMes, mesDe } from '../nucleo/calendario.js';
import { h, icono, montar } from '../comun/ui.js';
import { agruparPorDia } from '../nucleo/plan.js';
import { estadoSesion, ESFUERZO } from '../nucleo/registro.js';
import { etiquetaDia, rangoSemana, sumarDias, diferenciaDias, fechaLarga, lunesDe } from '../nucleo/fechas.js';
import { diaCorto } from '../nucleo/cambios.js';
import { nombreDeporte, textoResumen, DIAS_ATRAS, DIAS_DELANTE } from '../nucleo/actividad.js';

/** La ruta de la semana que contiene esa fecha («#/» si es la actual). */
export function rutaSemana(ctx, fecha) {
  const lunes = lunesDe(fecha);
  return lunes === ctx.lunesHoy() ? '#/' : `#/semana/${lunes}`;
}

/** Rutas que son el calendario (semana o mes): adonde vuelve «atrás» desde una sesión. */
export const esRutaCalendario = (r) => r === '#/' || r.startsWith('#/semana') || r.startsWith('#/mes');

export function cabecera(ctx, { atras = null } = {}) {
  return h('header', { class: 'cabecera' },
    atras
      ? h('button', { type: 'button', class: 'boton-icono', 'aria-label': atras.etiqueta, onclick: atras.accion }, icono('atras'))
      : h('div', { class: 'logo', role: 'img', 'aria-label': 'Beep Run Club' }),
    atras ? h('div', { class: 'logo', role: 'img', 'aria-label': 'Beep Run Club' }) : null,
    atras ? h('span', { style: { width: '48px' } })
      : h('button', { type: 'button', class: 'boton-icono', 'aria-label': 'Ajustes', onclick: () => ctx.ir('#/ajustes') }, icono('ajustes')));
}

// Barra de abajo de las tres pantallas principales.
export function barra(ctx, activa) {
  const boton = (id, clase, texto, ruta) => h('button', {
    type: 'button', class: `acceso ${clase}`, 'aria-current': activa === id ? 'page' : null, onclick: () => ctx.ir(ruta),
  }, texto);
  return h('nav', { class: 'accesos', 'aria-label': 'Secciones' },
    boton('inicio', 'acceso-inicio', 'Hoy', '#/'),
    boton('semana', 'acceso-semana', 'Semana', '#/semana'),
    boton('mes', 'acceso-mes', 'Mes', `#/mes/${claveMes(mesDe(ctx.hoy()))}`),
    boton('progreso', 'acceso-progreso', 'Progreso', '#/progreso'));
}

function textoSemana(dif) {
  if (dif === 0) return 'Esta semana';
  if (dif === 1) return 'La semana que viene';
  if (dif === -1) return 'La semana pasada';
  return dif > 0 ? `Dentro de ${dif} semanas` : `Hace ${-dif} semanas`;
}

export async function pantallaSemana(ctx, lunes) {
  const { atletaId } = ctx.sesion;
  const hoy = ctx.hoy();
  const dif = Math.round(diferenciaDias(ctx.lunesHoy(), lunes) / 7);
  const lista = h('ul', { class: 'dias', 'aria-busy': 'true' }, h('li', { class: 'descanso' }, 'Cargando tu semana…'));

  montar(
    cabecera(ctx, { atras: { etiqueta: 'Volver al inicio', accion: () => ctx.volver('#/') } }),
    h('h1', { class: 'oculto-visual' }, 'Tu semana'),
    h('nav', { class: 'selector-semana', 'aria-label': 'Semanas' },
      h('button', { type: 'button', class: 'boton-icono', 'aria-label': 'Semana anterior', onclick: () => ctx.ir(`#/semana/${sumarDias(lunes, -7)}`) }, icono('atras')),
      h('div', { class: 'rango', 'aria-live': 'polite' }, rangoSemana(lunes), h('small', {}, textoSemana(dif))),
      h('button', { type: 'button', class: 'boton-icono', 'aria-label': 'Semana siguiente', onclick: () => ctx.ir(`#/semana/${sumarDias(lunes, 7)}`) }, icono('adelante'))),
    dif !== 0 ? h('p', { style: { textAlign: 'center', margin: '0 0 8px' } },
      h('button', { type: 'button', class: 'boton-texto', onclick: () => ctx.ir('#/semana') }, 'Volver a esta semana')) : null,
    lista,
    barra(ctx, 'semana'),
  );

  let sesiones, registros;
  const pideLibres = ctx.almacen.actividadesLibres(atletaId).catch(() => false);
  const pideActividades = ctx.almacen.actividades(atletaId, lunes, sumarDias(lunes, 6)).catch(() => []);
  try {
    sesiones = await ctx.almacen.sesionesEntre(atletaId, lunes, sumarDias(lunes, 6));
    registros = await ctx.almacen.registros(atletaId, sesiones.map((s) => s.id));
  } catch (e) {
    if (await ctx.siCodigoInvalido(e?.estado)) return;
    lista.replaceChildren(h('li', { class: 'descanso' }, 'No se ha podido cargar la semana. Revisa tu conexión.'));
    return;
  }

  const libres = await pideLibres;
  const actividades = libres ? await pideActividades : [];
  const desde = sumarDias(hoy, -DIAS_ATRAS);
  const limite = sumarDias(hoy, DIAS_DELANTE);

  const dias = agruparPorDia(sesiones, lunes).map(({ fecha, sesiones: delDia }) => {
    const e = etiquetaDia(fecha);
    const esHoy = fecha === hoy;
    return h('li', { class: `dia${esHoy ? ' es-hoy' : ''}`, 'aria-current': esHoy ? 'date' : null },
      h('div', { class: 'dia-etiqueta', 'aria-hidden': 'true' }, h('b', {}, esHoy ? 'HOY' : e.corto), h('span', {}, e.num)),
      h('div', {},
        delDia.length === 0
          ? h('p', { class: 'descanso' }, h('span', { class: 'oculto-visual' }, `${esHoy ? 'Hoy, ' : ''}${fechaLarga(fecha)}: `), 'Descanso')
          : delDia.map((s) => tarjeta(ctx, s, registros[s.id], fecha < hoy, `${esHoy ? 'Hoy, ' : ''}${fechaLarga(fecha)}: `)),
        actividades.filter((a) => a.fecha === fecha).map((a) => h('button', {
          type: 'button', class: 'actividad-semana', onclick: () => ctx.ir(`#/actividad/${a.id}`),
        }, h('b', {}, nombreDeporte(a)), ` · ${textoResumen(a)}`)),
        // Cualquier día, tenga o no entreno del plan.
        libres && fecha >= desde && fecha <= limite ? h('button', {
          type: 'button', class: 'boton-texto anadir-dia', 'aria-label': `Añadir actividad el ${fechaLarga(fecha)}`,
          onclick: () => ctx.ir(`#/actividad/nueva/${fecha}`),
        }, '+ Actividad') : null));
  });
  lista.replaceChildren(...dias);
  lista.removeAttribute('aria-busy');
  // De viernes a domingo, hoy queda fuera de la primera pantalla: se baja hasta él.
  if (dif === 0) lista.querySelector('.es-hoy')?.scrollIntoView({ block: 'center' });
}

function tarjeta(ctx, sesion, registro, pasada, prefijoLector) {
  const estado = estadoSesion(sesion, registro);
  const n = sesion.ejercicios.length;
  const etiquetaEstado = {
    hecha: h('span', { class: 'etiqueta' }, icono('check'), 'Hecha'),
    parcial: h('span', { class: 'etiqueta' }, 'A medias'),
    pendiente: pasada ? h('span', { class: 'etiqueta' }, 'Sin valorar') : null,
  }[estado];
  const boton = h('button', { type: 'button', class: 'tarjeta-sesion', onclick: () => ctx.ir(`#/sesion/${sesion.id}`) },
    h('h3', {}, h('span', { class: 'oculto-visual' }, prefijoLector), sesion.titulo),
    h('span', { class: 'meta' },
      h('span', {}, `${n} ${n === 1 ? 'ejercicio' : 'ejercicios'}`),
      sesion.intensidad === 'exigente' ? h('span', { class: 'etiqueta' }, 'Exigente') : null,
      etiquetaEstado,
      sesion.fechaPlan ? h('span', { class: 'etiqueta' }, `Era el ${diaCorto(sesion.fechaPlan)}`) : null,
      registro ? h('span', {}, `Esfuerzo ${registro.esfuerzo} · ${ESFUERZO[registro.esfuerzo]}`) : null));
  if (registro) return boton;
  return [boton, h('button', {
    type: 'button', class: 'boton-texto mover-enlace', 'aria-label': `Cambiar de día: ${sesion.titulo}`,
    onclick: () => ctx.ir(`#/sesion/${sesion.id}/mover`),
  }, 'Cambiar de día')];
}
