// Análisis en un servidor propio, si la página lo anuncia con <meta name="motor-servidor">.
// En GitHub esa marca no existe, así que allí todo sigue calculándose en el navegador.
// Si el servidor falla o no contesta, se devuelve lo que haya llegado y el navegador hace el resto.

const SIN_RESPUESTA = 15000; // ms sin noticias antes de seguir por nuestra cuenta
const DESCANSO = 60000;      // tras un fallo, no volver a intentarlo hasta pasado este tiempo
let noAntesDe = 0;

export const hayServidor = () => !!document.querySelector('meta[name="motor-servidor"]') && Date.now() >= noAntesDe;

/** Devuelve una lista con las líneas de cada posición (undefined en las que no han llegado). */
export async function analizarEnServidor(fens, alLlegar, senal) {
  const lineas = new Array(fens.length);
  const corte = new AbortController();
  senal.abortar = () => corte.abort();
  let reloj;
  const vigilar = () => { clearTimeout(reloj); reloj = setTimeout(() => corte.abort(), SIN_RESPUESTA); };
  try {
    vigilar();
    const r = await fetch("api/analizar", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fens }), signal: corte.signal,
    });
    if (!r.ok) throw new Error(`el servidor respondió ${r.status}`);
    const lector = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let resto = "", recibidas = 0;
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      vigilar();
      const trozos = (resto + value).split("\n");
      resto = trozos.pop();
      for (const t of trozos) {
        const d = JSON.parse(t);
        if (!d.lineas?.length) continue; // aviso de "sigo aquí"
        lineas[d.i] = d.lineas;
        alLlegar(++recibidas);
      }
    }
    if (recibidas < fens.length) throw new Error("respuesta incompleta");
  } catch (err) {
    if (!senal.cancelado) { noAntesDe = Date.now() + DESCANSO; console.warn("Análisis en el servidor:", err.message); }
  } finally {
    clearTimeout(reloj);
    senal.abortar = null;
  }
  return lineas;
}
