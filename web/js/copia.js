// Guardar todos los datos en un archivo y cargarlos en otro navegador o en otra dirección.
// Cargar SUMA: nunca borra ni pisa lo que ya hubiera (en ejercicios se queda el que tenga más intentos).
import { obtener, sumar, todos } from "./almacen.js";

const FORMATO = "entrenador-ajedrez";
const CLAVES = { partidas: "url", analisis: "url", progreso: "id", meta: "clave" };

export async function crearCopia() {
  const datos = {};
  for (const n of Object.keys(CLAVES)) datos[n] = await todos(n);
  return { formato: FORMATO, version: 1, fecha: new Date().toISOString(), datos };
}

/** Devuelve cuántos elementos nuevos ha añadido de cada tipo. Si el archivo no vale, no toca nada. */
export async function cargarCopia(texto) {
  let c;
  try { c = JSON.parse(texto); } catch { c = null; }
  const bien = c?.formato === FORMATO && c.version === 1 && Object.entries(CLAVES).every(([n, k]) =>
    Array.isArray(c.datos?.[n]) && c.datos[n].every((x) => x && typeof x === "object" && typeof x[k] === "string"));
  if (!bien) throw new Error("Ese archivo no es una copia del Entrenador.");
  // Sin un usuario puesto, se entra con el de la copia.
  const actual = await obtener("meta", "actual");
  const pisar = {
    progreso: (nuevo, viejo) => (nuevo.intentos || 0) > (viejo.intentos || 0),
    meta: (nuevo) => nuevo.clave === "actual" && !actual?.usuario && !!nuevo.usuario,
  };
  return sumar(c.datos, CLAVES, pisar);
}
