// Novedades: las valoraciones recientes de todos los atletas, con las duras resaltadas.

import { h, icono, montar } from '../comun/ui.js';
import { leerLocal, guardarLocal } from '../comun/entorno.js';
import { fechaLarga, lunesDe } from '../nucleo/fechas.js';
import { diaCorto } from '../nucleo/cambios.js';
import { esDura } from '../nucleo/registro.js';
import { nombreDeporte, textoDuracion } from '../nucleo/actividad.js';
import { cabeceraPanel, pestanas, insigniaEsfuerzo } from './comun.js';

const CLAVE_VISTO = 'beep_entrenador_visto';

export async function pantallaNovedades(ctx) {
  const lista = h('ul', { class: 'lista', 'aria-busy': 'true' }, h('li', { class: 'vacio' }, 'Cargando…'));
  montar(cabeceraPanel(ctx), pestanas('novedades'),
    h('h1', { class: 'oculto-visual' }, 'Novedades'),
    h('p', { class: 'suave', style: { margin: '4px 0 12px' } }, 'Lo último que han valorado tus atletas, lo que han apuntado y los días que han cambiado. Las que conviene mirar van con borde rojo.'),
    lista);

  const visto = leerLocal(CLAVE_VISTO, 0);
  const [novedades, cambios, actividades] = await Promise.all([ctx.almacen.novedades(40), ctx.almacen.cambiosRecientes(20), ctx.almacen.actividadesRecientes(30)]);
  const cuando = (n) => (n.registro ?? n.cambio ?? n.actividad).actualizado ?? 0;
  const todo = [...novedades, ...cambios, ...actividades].sort((x, y) => cuando(y) - cuando(x));
  const nueva = (n) => (cuando(n) > visto ? h('span', { class: 'nuevo' }, 'Nueva') : null);
  if (todo.length === 0) {
    lista.replaceChildren(h('li', { class: 'vacio' }, 'Todavía no hay novedades.'));
  } else {
    lista.replaceChildren(...todo.map((n) => {
      const { atleta, sesion, registro, cambio, actividad } = n;
      if (actividad) {
        return h('li', {}, h('a', { class: 'tarjeta', href: `#/atleta/${atleta.id}/${lunesDe(actividad.fecha)}` },
          h('div', { class: 'linea1' }, h('h3', {}, `${atleta.nombre} · ${nombreDeporte(actividad)}`), nueva(n)),
          h('p', { class: 'suave' }, `${fechaLarga(actividad.fecha)} · ${textoDuracion(actividad.minutos)}`)));
      }
      if (cambio) {
        return h('li', {}, h('a', { class: 'tarjeta movida', href: `#/atleta/${atleta.id}/${lunesDe(sesion.fecha)}` },
          h('div', { class: 'linea1' }, h('h3', {}, `${atleta.nombre} ha movido «${sesion.titulo}»`), nueva(n)),
          h('p', { class: 'suave' }, `Del ${diaCorto(cambio.de)} al ${diaCorto(cambio.a)}`)));
      }
      const dura = esDura(registro);
      const nombreDe = (id) => sesion.ejercicios.find((e) => e.id === id)?.nombre ?? '?';
      return h('li', {}, h('a', { class: `tarjeta${dura ? ' dura' : ''}`, href: `#/atleta/${atleta.id}/sesion/${sesion.id}` },
        h('div', { class: 'linea1' },
          h('h3', {}, `${atleta.nombre} · ${sesion.titulo}`),
          h('span', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            nueva(n),
            insigniaEsfuerzo(registro.esfuerzo))),
        h('p', { class: 'suave' }, `${fechaLarga(registro.fecha ?? sesion.fecha)} · ${registro.hechos.length} de ${sesion.ejercicios.length} hechos${registro.strava ? ' · con Strava' : ''}`),
        registro.duros.length ? h('p', { style: { fontWeight: '600', color: 'var(--rojo-texto)', display: 'flex', gap: '6px', alignItems: 'center' } },
          icono('bandera'), `Demasiado duro: ${registro.duros.map(nombreDe).join(', ')}`) : null,
        registro.comentario ? h('p', {}, `«${registro.comentario}»`) : null));
    }));
  }
  lista.removeAttribute('aria-busy');
  const ultima = Math.max(0, ...todo.map(cuando));
  if (ultima > visto) guardarLocal(CLAVE_VISTO, ultima);
}
