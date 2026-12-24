// «Cambiar de día»: elegir a qué día de la misma semana se pasa un entreno.

import { h, montar, confirmar, tostada } from '../comun/ui.js';
import { lunesDe, sumarDias, diasDeSemana, etiquetaDia, fechaLarga } from '../nucleo/fechas.js';
import { avisoAlMover, diaCorto } from '../nucleo/cambios.js';
import { cabecera, rutaSemana, esRutaCalendario } from './semana.js';

export async function pantallaMover(ctx, sid) {
  const { atletaId, codigo } = ctx.sesion;
  const turno = ctx.turno;
  const atras = { etiqueta: 'Volver', accion: () => ctx.volver(`#/sesion/${sid}`, esRutaCalendario) };
  const pintar = (...nodos) => montar(cabecera(ctx, { atras }), ...nodos);
  pintar(h('p', { class: 'cargando', role: 'status' }, 'Cargando…'));

  let sesion, semana, registro;
  try {
    sesion = await ctx.almacen.sesion(atletaId, sid);
    if (sesion) {
      const lunes = lunesDe(sesion.fecha);
      const [s, r] = await Promise.all([
        ctx.almacen.sesionesEntre(atletaId, lunes, sumarDias(lunes, 6)),
        ctx.almacen.registros(atletaId, [sid]),
      ]);
      semana = s;
      registro = r[sid];
    }
  } catch (e) {
    if (turno !== ctx.turno || await ctx.siCodigoInvalido(e?.estado)) return;
    pintar(h('p', { class: 'descanso' }, 'No se ha podido cargar. Revisa tu conexión.'));
    return;
  }
  if (turno !== ctx.turno) return;
  if (!sesion || registro) {
    pintar(h('h1', { class: 'saludo' }, registro ? 'Ya la has valorado' : 'Esta sesión ya no está'),
      h('p', {}, registro ? 'Un entreno valorado se queda en su día.' : 'Vuelve a tu semana para ver el plan actualizado.'));
    return;
  }

  const delPlan = sesion.fechaPlan ?? sesion.fecha;
  const aviso = h('p', { class: 'error', role: 'alert' });
  const lista = h('ul', { class: 'quedan elegir-dia' });

  const elegir = async (destino) => {
    const pega = destino === delPlan ? null : avisoAlMover(semana, sesion, destino);
    if (pega && !(await confirmar({ titulo: '¿Lo pasas igualmente?', texto: pega, aceptar: 'Sí, cambiar', cancelar: 'Elegir otro día' }))) return;
    if (turno !== ctx.turno) return;
    lista.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    aviso.textContent = '';
    const r = await ctx.almacen.moverSesion(atletaId, codigo, sid, destino)
      .catch(() => ({ ok: false, errores: ['No se ha podido cambiar el día. Revisa tu conexión.'] }));
    if (!r.ok) {
      if (await ctx.siCodigoInvalido(r.estado)) return;
      aviso.textContent = r.errores?.[0] ?? 'No se ha podido cambiar el día.';
      pintarDias();
      return;
    }
    ctx.cache.delete(sid);
    tostada(r.pendiente ? 'Cambiado. Se avisará a tu entrenador cuando tengas conexión.' : `Pasado al ${diaCorto(destino)}.`);
    ctx.volver(rutaSemana(ctx, destino), esRutaCalendario);
  };

  function pintarDias() {
    lista.replaceChildren(...diasDeSemana(lunesDe(sesion.fecha)).map((fecha) => {
      const e = etiquetaDia(fecha);
      const aqui = fecha === sesion.fecha;
      const otras = semana.filter((s) => s.fecha === fecha && s.id !== sid);
      const detalle = [
        aqui ? 'Ahora está aquí' : null,
        !aqui && fecha === delPlan ? 'Su día en el plan' : null,
        fecha === ctx.hoy() ? 'Hoy' : null,
      ].filter(Boolean).join(' · ');
      return h('li', {},
        h('button', { type: 'button', class: 'fila-sesion', disabled: aqui, onclick: () => elegir(fecha) },
          h('span', { class: 'fila-dia', 'aria-hidden': 'true' }, e.corto, h('b', {}, e.num)),
          h('span', {},
            h('span', { class: 'oculto-visual' }, `${fechaLarga(fecha)}: `),
            h('strong', {}, otras.length ? otras.map((s) => s.titulo).join(' y ') : aqui ? sesion.titulo : 'Libre'),
            detalle ? h('small', {}, detalle) : null)));
    }));
  }
  pintarDias();

  pintar(
    h('p', { class: 'antetitulo', style: { marginTop: '20px' } }, 'Cambiar de día'),
    h('h1', {}, '¿A qué día lo pasas?'),
    h('p', { class: 'suave' }, `«${sesion.titulo}», ahora el ${diaCorto(sesion.fecha)}. Tu entrenador verá el cambio.`),
    aviso,
    lista);
}
