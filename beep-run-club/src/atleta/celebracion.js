// La celebración al guardar una valoración: el rojo estalla desde el botón, entran el logo, la
// mascota y el confeti, y se recoge sola en la tarjeta del plan del inicio. Un toque la salta.

import { h, agregar } from '../comun/ui.js';
import { VISTA, PIEZAS } from './logo-piezas.js';
import { lunesDe, sumarDias } from '../nucleo/fechas.js';
import { mensajeCelebracion, mensajeActividad } from '../nucleo/celebracion.js';

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const SALE = 'cubic-bezier(.2,.8,.3,1)';
const REBOTE = 'cubic-bezier(.3,1.6,.5,1)';

async function leerMensaje(ctx, guardado) {
  const { atletaId, nombre } = ctx.sesion;
  if (guardado.deporte) return mensajeActividad({ nombre, deporte: guardado.deporte, pendiente: guardado.pendiente });
  const base = { nombre, sid: guardado.sid, pendiente: guardado.pendiente };
  const leer = async () => {
    const lunes = lunesDe(guardado.fecha);
    const [sesiones, objetivo] = await Promise.all([
      ctx.almacen.sesionesEntre(atletaId, lunes, sumarDias(lunes, 6)),
      ctx.almacen.objetivo(atletaId).catch(() => null),
    ]);
    const registros = await ctx.almacen.registros(atletaId, sesiones.map((s) => s.id));
    return mensajeCelebracion({ ...base, sesiones, registros, objetivo });
  };
  // Si los datos tardan, se celebra igual con el mensaje corto.
  return Promise.race([leer(), espera(700).then(() => null)])
    .catch(() => null)
    .then((m) => m ?? mensajeCelebracion(base));
}

// Trozos que salen disparados desde (x, y) y caen.
function lluvia(padre, x, y, { cuantos, fuerza, dura, retraso, colores }) {
  for (let i = 0; i < cuantos; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (220 + Math.random() * 520) * fuerza;
    const ancho = 6 + Math.random() * 9;
    const giro = (Math.random() - 0.5) * 900;
    const trozo = h('i', { class: `trozo ${colores[i % colores.length]}` });
    Object.assign(trozo.style, {
      left: `${x}px`, top: `${y}px`, width: `${ancho}px`,
      height: `${Math.random() < 0.5 ? ancho : ancho * 2.2}px`, borderRadius: Math.random() < 0.35 ? '50%' : '3px',
    });
    padre.append(trozo);
    const pasos = Array.from({ length: 13 }, (_, n) => {
      const k = (n / 12) * dura;
      const avance = (v * (1 - Math.exp(-2.4 * k))) / 2.4;
      return {
        transform: `translate(${Math.cos(a) * avance}px, ${Math.sin(a) * avance + 190 * k * k}px) rotate(${giro * k}deg)`,
        opacity: Math.min(1, (dura - k) / 0.4),
      };
    });
    trozo.animate(pasos, { duration: dura * 1000, delay: retraso, fill: 'both' }).onfinish = () => trozo.remove();
  }
}

// Deja la tarjeta como estaba antes de este entreno y devuelve cómo llenarla a la vista.
function prepararTarjeta(tarjeta) {
  const puntos = [...tarjeta.querySelectorAll('.objetivo-puntos i')];
  const hechos = puntos.filter((p) => p.classList.contains('hecha'));
  const ultimo = hechos[hechos.length - 1];
  const texto = tarjeta.querySelector('.objetivo-puntos')?.lastChild;
  const barra = tarjeta.querySelector('.objetivo-barras i[style*="--parte"]');
  if (!ultimo || !texto) return async () => {};
  const final = texto.textContent;
  const parte = barra?.style.getPropertyValue('--parte');
  ultimo.classList.remove('hecha');
  texto.textContent = `${hechos.length - 1} de ${puntos.length} esta semana`;
  barra?.style.setProperty('--parte', `${Math.round(((hechos.length - 1) / puntos.length) * 100)}%`);
  return async () => {
    await espera(200);
    ultimo.classList.add('hecha');
    texto.textContent = final;
    ultimo.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.1)' }, { transform: 'scale(1)' }], { duration: 260 });
    await espera(200);
    barra?.classList.add('llenando');
    barra?.style.setProperty('--parte', parte);
    await espera(400);
    tarjeta.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 350 });
    const caja = tarjeta.getBoundingClientRect();
    const chispas = h('div', { class: 'chispas', 'aria-hidden': 'true' });
    document.body.append(chispas);
    lluvia(chispas, caja.x + caja.width / 2, caja.y + caja.height / 2,
      { cuantos: 40, fuerza: 0.45, dura: 1, retraso: 0, colores: ['rojo', 'rojo-oscuro'] });
    setTimeout(() => chispas.remove(), 1200);
  };
}

// Estrellas de cuatro puntas que se encienden y apagan por la pantalla.
function destellos(padre, cuantos) {
  const colores = ['crema', 'crema', 'claro'];
  for (let i = 0; i < cuantos; i++) {
    const lado = 14 + Math.random() * 26;
    const estrella = h('i', { class: `destello ${colores[i % colores.length]}` });
    Object.assign(estrella.style, { left: `${4 + Math.random() * 88}%`, top: `${4 + Math.random() * 88}%`, width: `${lado}px`, height: `${lado}px` });
    padre.append(estrella);
    estrella.animate([
      { transform: 'scale(0) rotate(0deg)', opacity: 0 },
      { transform: 'scale(1) rotate(45deg)', opacity: 1 },
      { transform: 'scale(0) rotate(90deg)', opacity: 0 },
    ], { duration: 650 + Math.random() * 400, delay: 450 + Math.random() * 1200, fill: 'both' });
  }
}

// El logo como dibujo, con cada letra por separado para que salten.
function logoPorPiezas() {
  const nodo = (tipo, atributos) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tipo);
    for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
    return e;
  };
  const svg = nodo('svg', { viewBox: VISTA, class: 'celebra-logo', 'aria-hidden': 'true' });
  const piezas = PIEZAS.map((d) => nodo('path', { d, 'fill-rule': 'evenodd' }));
  agregar(svg, piezas);
  return { svg, piezas };
}

// Las letras caen una a una con rebote y luego hacen la ola; «RUN CLUB» aparece girando.
function animarLogo(piezas) {
  const letras = piezas.slice(0, -1);
  letras.forEach((letra, i) => {
    letra.animate([
      { transform: 'translateY(-520px) scale(.4) rotate(-25deg)', opacity: 0 },
      { transform: 'translateY(0) scale(1.25, .75) rotate(0deg)', opacity: 1, offset: 0.6 },
      { transform: 'translateY(-60px) scale(.92, 1.1)', offset: 0.8 },
      { transform: 'translateY(0) scale(1)', opacity: 1 },
    ], { duration: 520, delay: 220 + i * 110, fill: 'backwards', easing: 'ease-out' });
    letra.animate([
      { transform: 'translateY(0) rotate(0deg)' },
      { transform: 'translateY(-75px) rotate(-7deg) scale(1.08)' },
      { transform: 'translateY(0) rotate(0deg)' },
    ], { duration: 420, delay: 1250 + i * 100, iterations: 2, easing: 'ease-in-out', composite: 'add' });
  });
  piezas[piezas.length - 1].animate([
    { transform: 'scale(0) rotate(-180deg)', opacity: 0 },
    { transform: 'scale(1.3) rotate(8deg)', opacity: 1, offset: 0.7 },
    { transform: 'scale(1) rotate(0deg)', opacity: 1 },
  ], { duration: 600, delay: 800, fill: 'backwards', easing: 'ease-out' });
}

export async function celebrar(ctx, guardado) {
  document.querySelector('.celebra')?.remove();
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const titulo = h('h1');
  const linea = h('p');
  const aros = [0, 1, 2].map(() => h('i', { class: 'aro', 'aria-hidden': 'true' }));
  const { svg: logo, piezas } = logoPorPiezas();
  const mascota = h('div', { class: 'mascota', 'aria-hidden': 'true' });
  const confeti = h('div', { 'aria-hidden': 'true' });
  const capa = h('div', { class: 'celebra', role: 'status' }, aros, logo, mascota, titulo, linea, confeti);
  document.body.append(capa);

  const aqui = location.hash;
  let volviendo = false;
  const alNavegar = () => { if (!volviendo && !['', '#/', aqui].includes(location.hash)) quitar(); };
  let fuera = false;
  const quitar = () => { fuera = true; removeEventListener('hashchange', alNavegar); capa.remove(); };
  addEventListener('hashchange', alNavegar);
  let saltada = false;
  let saltar;
  const toque = new Promise((r) => { saltar = r; });
  capa.addEventListener('click', () => { saltada = true; saltar(); });

  leerMensaje(ctx, guardado).then((m) => { titulo.textContent = m.titulo; linea.textContent = m.linea; });

  if (!quieto) {
    const [x, y] = guardado.origen;
    capa.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(150% at ${x}px ${y}px)` }], { duration: 400, easing: SALE });
    animarLogo(piezas);
    capa.animate([0, 9, -8, 6, -4, 0].map((d) => ({ translate: `${d}px ${d * 0.6}px` })), { duration: 330, delay: 520 });
    aros.forEach((aro, i) => aro.animate(
      [{ transform: 'translate(-50%,-50%) scale(.1)', opacity: 0.7 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }],
      { duration: 750, delay: 520 + i * 140, fill: 'both', easing: SALE }));
    mascota.animate([{ transform: 'translateX(-110vw)' }, { transform: 'translateX(0)' }], { duration: 550, delay: 550, fill: 'backwards', easing: SALE });
    for (const el of [titulo, linea]) el.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 450, delay: 850, fill: 'backwards', easing: REBOTE });
    const caja = logo.getBoundingClientRect();
    lluvia(confeti, caja.x + caja.width / 2, caja.y + caja.height, { cuantos: 90, fuerza: 1, dura: 2.2, retraso: 520, colores: ['crema', 'claro', 'crema', 'tinta', 'rojo-oscuro'] });
    destellos(confeti, 18);
  }

  await Promise.race([espera(quieto ? 2500 : 2900), toque]);
  if (fuera) return;

  // La pantalla de destino se carga debajo; cuando está lista, la capa se recoge: en la tarjeta
  // del plan tras una valoración, o en el centro tras una actividad (se vuelve adonde se estaba).
  volviendo = true;
  if (guardado.volver) guardado.volver(); else ctx.volver('#/');
  const lista = () => (guardado.volver ? ctx.pantalla !== 'actividad' : ctx.pantalla === 'inicio') && !document.querySelector('#app [aria-busy]');
  for (let i = 0; i < 40 && !lista(); i++) await espera(50);
  volviendo = false;
  if (fuera) return;
  if (!guardado.volver && ctx.pantalla !== 'inicio') { quitar(); return; }
  const tarjeta = guardado.volver ? null : document.querySelector('#app .objetivo');
  if (quieto || saltada) { quitar(); return; }
  const llenar = tarjeta && guardado.sumaPunto ? prepararTarjeta(tarjeta) : null;
  const caja = tarjeta?.getBoundingClientRect();
  const x = caja ? caja.x + caja.width / 2 : innerWidth / 2;
  const y = caja ? caja.y + caja.height / 2 : innerHeight / 2;
  await capa.animate([{ clipPath: `circle(150% at ${x}px ${y}px)` }, { clipPath: `circle(0px at ${x}px ${y}px)` }],
    { duration: 550, easing: SALE, fill: 'forwards' }).finished.catch(() => {});
  quitar();
  await llenar?.();
}
