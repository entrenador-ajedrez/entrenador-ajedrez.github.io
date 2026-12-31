// Pantalla "Mis datos": guardar todo en un archivo y cargarlo en otro sitio.
import { cargarCopia, crearCopia } from "../copia.js";
import { $, esc } from "../util.js";

export function montar(vista) {
  vista.innerHTML = `
    <section class="creditos">
      <div class="cabecera-vista"><h1>Mis datos</h1></div>
      <p>Tus partidas, análisis y ejercicios están guardados solo en este navegador. Aquí puedes llevártelos a otro.</p>
      <div class="tarjeta"><h3>1. Donde los tienes ahora</h3>
        <p>Guarda el archivo. En el iPhone, elige «Guardar en Archivos».</p>
        <button id="btn-guardar" class="principal" disabled>Preparando…</button></div>
      <div class="tarjeta" style="margin-top:14px"><h3>2. Donde los quieres</h3>
        <p>Carga ese archivo. Se suma a lo que haya; no borra nada.</p>
        <button id="btn-cargar">Cargar archivo</button>
        <input type="file" id="archivo" accept=".json,application/json" hidden></div>
      <p id="aviso-datos" role="status"></p>
    </section>`;
  const aviso = (t, mal) => { const a = $("#aviso-datos"); if (a) { a.className = mal ? "error" : ""; a.innerHTML = t; } };

  // El archivo se prepara antes: el iPhone solo deja compartir justo al pulsar, sin esperas.
  let archivo = null;
  crearCopia().then((c) => {
    archivo = new File([JSON.stringify(c)], `entrenador-${c.fecha.slice(0, 10)}.json`, { type: "application/json" });
    const b = $("#btn-guardar");
    if (b) { b.disabled = false; b.textContent = "Guardar mis datos"; }
  }).catch((e) => aviso("No se han podido leer tus datos: " + esc(e.message), true));

  $("#btn-guardar").onclick = async () => {
    const tactil = matchMedia("(pointer: coarse)").matches;
    if (tactil && navigator.canShare?.({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo] }); aviso("Hecho. Ahora ábrelo en el otro sitio y cárgalo."); return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(archivo); a.download = archivo.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    aviso("Guardado en Descargas. Ahora cárgalo en el otro sitio.");
  };

  $("#btn-cargar").onclick = () => $("#archivo").click();
  $("#archivo").onchange = async (ev) => {
    const f = ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    aviso("Cargando…");
    try {
      const n = await cargarCopia(await f.text());
      aviso(`Listo. Añadido: ${n.partidas} partidas, ${n.analisis} análisis y ${n.progreso} ejercicios.
        <br><button id="btn-ver" class="principal" style="margin-top:10px">Ver mis partidas</button>`);
      // Se vuelve a abrir la web para que todo se lea de nuevo
      $("#btn-ver").onclick = () => { location.hash = "#/partidas"; location.reload(); };
    } catch (e) { aviso(esc(e.message) + " No se ha cambiado nada.", true); }
  };
}
