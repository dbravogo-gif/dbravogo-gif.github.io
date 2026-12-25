// Qué novedades ha quitado el entrenador de su lista. Quitar no borra nada del atleta: solo deja de
// salir en Novedades. Si el atleta corrige lo que apuntó, vuelve a salir como novedad.

const MAX_OCULTAS = 500;

export const cuandoNovedad = (n) => (n.registro ?? n.cambio ?? n.actividad).actualizado ?? 0;

export function claveNovedad(n) {
  const [tipo, id] = n.actividad ? ['a', n.actividad.id] : n.cambio ? ['c', n.sesion.id] : ['v', n.sesion.id];
  return `${tipo}|${n.atleta.id}|${id}|${cuandoNovedad(n)}`;
}

/** `quitadas`: { hasta, ocultas }. Todo lo anterior a `hasta` se quitó de golpe. */
export function visibles(todo, quitadas) {
  const ocultas = new Set(quitadas?.ocultas ?? []);
  return todo.filter((n) => cuandoNovedad(n) > (quitadas?.hasta ?? 0) && !ocultas.has(claveNovedad(n)));
}

export const quitarUna = (quitadas, n) => ({
  hasta: quitadas?.hasta ?? 0,
  ocultas: [...(quitadas?.ocultas ?? []), claveNovedad(n)].slice(-MAX_OCULTAS),
});

export function quitarTodas(quitadas, lista) {
  const hasta = Math.max(quitadas?.hasta ?? 0, ...lista.map(cuandoNovedad));
  // Las quitadas una a una que sean más nuevas siguen haciendo falta: si no, volverían a salir.
  return { hasta, ocultas: (quitadas?.ocultas ?? []).filter((c) => Number(c.split('|').pop()) > hasta) };
}
