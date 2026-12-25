// Apuntar (o corregir) una actividad libre: deporte, duración y día.

import { h, montar, grupoRadio, confirmar, tostada } from '../comun/ui.js';
import { rngSeguro } from '../comun/entorno.js';
import { generarId } from '../nucleo/codigos.js';
import { sumarDias, esFecha } from '../nucleo/fechas.js';
import { DEPORTES, PRINCIPALES, DIAS_ATRAS, DIAS_DELANTE, MAX_MINUTOS, MAX_NOMBRE, CON_DISTANCIA, textoRitmo, nombreDeporte } from '../nucleo/actividad.js';
import { leerTiempo, formatearTiempo } from '../nucleo/ritmo.js';
import { celebrar } from './celebracion.js';
import { cabecera, esRutaCalendario } from './semana.js';

const RAPIDOS = [30, 45, 60, 90];

export async function pantallaActividad(ctx, id, dia) {
  const { atletaId, codigo } = ctx.sesion;
  const hoy = ctx.hoy();
  const turno = ctx.turno;
  // Se vuelve adonde se estaba: el inicio o la semana.
  const salir = () => ctx.volver('#/', esRutaCalendario);
  const atras = { etiqueta: 'Volver', accion: salir };
  let previa = null;
  const libres = await ctx.almacen.actividadesLibres(atletaId).catch(() => false);
  if (turno !== ctx.turno) return;
  if (!libres) { salir(); return; }
  if (id !== 'nueva') {
    montar(cabecera(ctx, { atras }), h('p', { class: 'cargando', role: 'status' }, 'Cargando…'));
    previa = (await ctx.almacen.actividades(atletaId, sumarDias(hoy, -DIAS_ATRAS), sumarDias(hoy, DIAS_DELANTE))).find((a) => a.id === id) ?? null;
    if (turno !== ctx.turno) return;
    if (!previa) { salir(); return; }
  }
  const actividad = previa ? { ...previa } : { id: generarId(rngSeguro), deporte: null, fecha: esFecha(dia) ? dia : hoy, minutos: null };
  const error = h('p', { class: 'error', 'aria-live': 'polite' });

  const nombre = h('input', {
    id: 'act-nombre', class: 'entrada', maxlength: String(MAX_NOMBRE), autocomplete: 'off', placeholder: 'Escribe cuál',
    value: actividad.nombre ?? '',
    oninput: () => { actividad.nombre = nombre.value; error.textContent = ''; },
  });
  const campoNombre = h('label', { class: 'campo', for: 'act-nombre', hidden: actividad.deporte !== 'otro' }, h('span', {}, '¿Qué deporte?'), nombre);
  let conFlechas = false;
  const deportes = grupoRadio({
    etiqueta: 'Deporte', clase: 'deportes', opciones: DEPORTES, valor: actividad.deporte,
    alElegir: (v) => {
      actividad.deporte = v;
      campoNombre.hidden = v !== 'otro';
      pintarDistancia();
      error.textContent = '';
      // Al pulsar «Otro» se escribe directamente; con las flechas no se quita el foco de la lista.
      if (v === 'otro' && !conFlechas) { nombre.focus({ preventScroll: true }); campoNombre.scrollIntoView({ block: 'center' }); }
      conFlechas = false;
    },
  });
  const verMas = h('button', { type: 'button', class: 'boton-texto', onclick: () => desplegar(!deportes.classList.contains('todos')) });
  const desplegar = (todos) => {
    deportes.classList.toggle('todos', todos);
    verMas.textContent = todos ? 'Ver menos deportes' : 'Ver más deportes';
    verMas.setAttribute('aria-expanded', String(todos));
  };
  // Con las flechas se recorre toda la lista: se despliega antes, para no enfocar un botón oculto.
  deportes.addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) { conFlechas = true; desplegar(true); } }, true);
  desplegar(actividad.deporte !== 'otro' && DEPORTES.findIndex(([d]) => d === actividad.deporte) >= PRINCIPALES);

  const minutos = h('input', {
    id: 'act-minutos', class: 'entrada', type: 'number', inputmode: 'numeric', min: '1', max: String(MAX_MINUTOS),
    value: actividad.minutos ? String(actividad.minutos) : '',
    oninput: () => { actividad.minutos = minutos.value ? Number(minutos.value) : null; error.textContent = ''; pintarDistancia(); },
  });
  const rapidos = h('div', { class: 'chips' }, RAPIDOS.map((m) => h('button', {
    type: 'button', class: 'chip', onclick: () => { minutos.value = String(m); actividad.minutos = m; error.textContent = ''; pintarDistancia(); },
  }, `${m} min`)));
  // En los deportes de distancia, una sola casilla de tiempo: «45» son minutos; «27:40» o «27,40», con segundos.
  const totalSegundos = () => (actividad.minutos || 0) * 60 + (actividad.segundos || 0);
  const tiempo = h('input', {
    id: 'act-tiempo', class: 'entrada', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Por ejemplo, 27:40',
    oninput: () => {
      const texto = tiempo.value.trim();
      const seg = texto ? leerTiempo(texto) : null;
      // Menos de un minuto o algo que no se entiende: que al guardar avise, no que se pierda.
      actividad.minutos = !texto ? null : seg >= 60 ? Math.floor(seg / 60) : NaN;
      actividad.segundos = seg >= 60 && seg % 60 ? seg % 60 : null;
      error.textContent = '';
      pintarDistancia();
    },
  });
  // Texto y no número: en los móviles en español los decimales se escriben con coma.
  const km = h('input', {
    id: 'act-km', class: 'entrada', inputmode: 'decimal', autocomplete: 'off', placeholder: 'Por ejemplo, 5,2',
    value: actividad.km ? String(actividad.km).replace('.', ',') : '',
    oninput: () => {
      const t = km.value.trim().replace(',', '.');
      actividad.km = t ? Number(t) : null;
      error.textContent = '';
      pintarDistancia();
    },
  });
  const ritmo = h('p', { class: 'ritmo-calculado', 'aria-live': 'polite' });
  const campoTiempo = h('label', { class: 'campo', for: 'act-tiempo' }, h('span', {}, 'Tiempo (opcional)'), tiempo);
  const campoMinutos = h('div', { class: 'pila' }, h('label', { class: 'campo', for: 'act-minutos' }, h('span', {}, 'Duración (minutos)'), minutos), rapidos);
  let conDistancia = null;
  const campoKm = h('label', { class: 'campo', for: 'act-km' }, h('span', {}, 'Kilómetros (opcional)'), km);
  function pintarDistancia() {
    const unidad = CON_DISTANCIA[actividad.deporte];
    campoKm.hidden = campoTiempo.hidden = !unidad;
    campoMinutos.hidden = !!unidad;
    // Al cambiar de tipo de deporte, el tiempo ya escrito pasa a la casilla que se ve.
    if (conDistancia !== !!unidad) {
      conDistancia = !!unidad;
      if (unidad) tiempo.value = totalSegundos() ? formatearTiempo(totalSegundos()) : '';
      else minutos.value = actividad.minutos ? String(actividad.minutos) : '';
    }
    const texto = textoRitmo(actividad);
    ritmo.hidden = !texto;
    ritmo.textContent = texto ? `${unidad === 'km/h' ? 'Velocidad' : 'Ritmo'}: ${texto}` : '';
  }
  const fecha = h('input', {
    id: 'act-fecha', class: 'entrada', type: 'date', value: actividad.fecha, min: sumarDias(hoy, -DIAS_ATRAS), max: sumarDias(hoy, DIAS_DELANTE),
    onchange: () => { actividad.fecha = fecha.value; },
  });

  pintarDistancia();

  const hecho = (r, texto) => {
    if (r.ok) { tostada(r.pendiente ? 'Guardado en el móvil: se enviará al haber conexión' : texto); salir(); return; }
    if (r.estado) { ctx.siCodigoInvalido(r.estado); return; }
    error.textContent = r.errores.join(' ');
  };
  const fallo = () => ({ ok: false, errores: ['No se ha podido guardar.'] });
  const boton = h('button', { type: 'submit', class: 'boton boton-principal boton-ancho' }, 'Guardar');

  montar(
    cabecera(ctx, { atras }),
    h('h1', { class: 'saludo' }, previa ? 'Corregir actividad' : 'Añadir actividad'),
    h('form', {
      class: 'pila', novalidate: true,
      onsubmit: async (e) => {
        e.preventDefault();
        // La celebración nace en el botón. Solo al apuntarla, no al corregirla.
        const caja = boton.getBoundingClientRect();
        const origen = [caja.x + caja.width / 2, caja.y + caja.height / 2];
        boton.disabled = true;
        const r = await ctx.almacen.guardarActividad(atletaId, codigo, actividad, hoy).catch(fallo);
        boton.disabled = false;
        if (r.ok && !previa) { celebrar(ctx, { deporte: nombreDeporte(actividad), pendiente: !!r.pendiente, origen, volver: salir }); return; }
        hecho(r, 'Actividad guardada');
      },
    },
    deportes, verMas, campoNombre,
    campoMinutos,
    campoKm,
    campoTiempo,
    ritmo,
    h('label', { class: 'campo', for: 'act-fecha' }, h('span', {}, 'Día'), fecha),
    error, boton,
    previa ? h('button', {
      type: 'button', class: 'boton boton-ancho',
      onclick: async () => {
        if (!(await confirmar({ titulo: '¿Borrar la actividad?', texto: 'No se puede recuperar.', aceptar: 'Borrar' }))) return;
        hecho(await ctx.almacen.borrarActividad(atletaId, codigo, id).catch(fallo), 'Actividad borrada');
      },
    }, 'Borrar') : null));
}
