// Con mala cobertura, una lectura puede tardar medio minuto aunque el móvil ya tenga los datos.

/** Cuánto se espera al servidor antes de enseñar la copia guardada en el móvil. */
export const ESPERA_LECTURA = 1000;

/**
 * El dato del servidor si llega a tiempo; si no, la copia del móvil. `copia` devuelve null (o falla)
 * cuando no hay nada guardado, y entonces se sigue esperando al servidor. La petición al servidor
 * no se cancela: cuando llega, deja la copia al día para la siguiente pantalla.
 */
export async function conCopia(red, copia, ms = ESPERA_LECTURA) {
  let reloj;
  const tarda = new Promise((r) => { reloj = setTimeout(() => r(true), ms); });
  const llega = red.then(() => false, () => false);
  const pendiente = await Promise.race([llega, tarda]);
  clearTimeout(reloj);
  if (pendiente) {
    const local = await copia().catch(() => null);
    if (local !== null && local !== undefined) return local;
  }
  return red;
}
