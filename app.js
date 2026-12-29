const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const plano = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const unicos = xs => [...new Set(xs)].sort((a, b) => a.localeCompare(b, "es"));
const TODAS = "Todas las ingenierías";
const COMPROMISO = "Me comprometo a postular a un fondo de emprendimiento durante el proyecto.";
let temas = [], coordinacion = "";
const filtro = { texto: "", area: "", carrera: "", profesor: "", tag: "", disponibles: false };

const estado = t => `<span class="estado ${esc(t.estado)}">${esc(t.estado)}</span>`;
const tags = t => t.tags.length ? `<ul class="tags">${t.tags.map(x => `<li class="${plano(x)}">${esc(x)}</li>`).join("")}</ul>` : "";
const opciones = (xs, vacio, actual) => `<option value="">${vacio}</option>` +
  xs.map(x => `<option${x === actual ? " selected" : ""}>${esc(x)}</option>`).join("");

function vistaTemas() {
  const areas = unicos(temas.map(t => t.area));
  $("#vista").innerHTML = `<section class="portada"><div class="ancho"><div>
      <h1>Encuentra tu tema de título</h1>
      <p>Revisa los proyectos propuestos por los profesores y escribe directamente a quien propone el que te interesa.</p>
      <label class="buscar"><span class="oculto">Buscar temas</span>
        <input type="search" id="texto" placeholder="Busca por palabra clave, por ejemplo: energía" value="${esc(filtro.texto)}"></label>
      </div>
      <aside class="ideas">
        <div><h2>¿Tienes tu propia idea de proyecto de título?</h2><a href="#/idea-titulo">Preséntala a coordinación</a></div>
        <div class="empre"><h2>¿Tienes tu propia idea de emprendimiento?</h2><a href="#/idea">Preséntala a coordinación</a></div>
      </aside>
    </div></section>
    <div class="ancho">
      <nav class="areas" aria-label="Áreas temáticas">${areas.map(a => `<button data-area="${esc(a)}">
        <strong>${esc(a)}</strong><span>${temas.filter(t => t.area === a).length} temas</span></button>`).join("")}</nav>
      <div class="filtros">
        <label>Carrera<select id="carrera">${opciones(unicos(temas.flatMap(t => t.carreras)).filter(c => c !== TODAS), "Todas", filtro.carrera)}</select></label>
        <label>Profesor<select id="profesor">${opciones(unicos(temas.map(t => t.profesor)), "Todos", filtro.profesor)}</select></label>
        <label>Tipo de proyecto<select id="tag">${opciones(unicos(temas.flatMap(t => t.tags)), "Todos", filtro.tag)}</select></label>
        <label class="casilla"><input type="checkbox" id="disponibles"${filtro.disponibles ? " checked" : ""}>Solo temas disponibles</label>
      </div>
      <h2 id="total" role="status"></h2>
      <div class="grilla" id="grilla"></div>
    </div>`;
  $("#texto").oninput = e => { filtro.texto = e.target.value; listar(); };
  $("#carrera").onchange = e => { filtro.carrera = e.target.value; listar(); };
  $("#profesor").onchange = e => { filtro.profesor = e.target.value; listar(); };
  $("#tag").onchange = e => { filtro.tag = e.target.value; listar(); };
  $("#disponibles").onchange = e => { filtro.disponibles = e.target.checked; listar(); };
  document.querySelectorAll("[data-area]").forEach(b => b.onclick = () => {
    filtro.area = filtro.area === b.dataset.area ? "" : b.dataset.area; listar();
  });
  listar();
}

function listar() {
  document.querySelectorAll("[data-area]").forEach(b => b.setAttribute("aria-pressed", b.dataset.area === filtro.area));
  const palabras = plano(filtro.texto).split(/\s+/);
  const visibles = temas.filter(t =>
    (!filtro.area || t.area === filtro.area) &&
    (!filtro.carrera || t.carreras.includes(filtro.carrera) || t.carreras.includes(TODAS)) &&
    (!filtro.profesor || t.profesor === filtro.profesor) &&
    (!filtro.tag || t.tags.includes(filtro.tag)) &&
    (!filtro.disponibles || t.estado === "Disponible") &&
    palabras.every(p => plano(Object.values(t).flat().join(" ")).includes(p)));
  $("#total").textContent = visibles.length === 1 ? "1 tema" : `${visibles.length} temas`;
  $("#grilla").innerHTML = visibles.map(t => `<a class="tarjeta" href="#/tema/${esc(t.codigo)}">
    <div class="fila"><span class="area">${esc(t.area)}</span>${estado(t)}</div>
    <h3>${esc(t.titulo)}</h3>
    ${tags(t)}
    <p class="resumen">${esc(t.contexto)}</p>
    <p class="meta">${esc(t.profesor)}<br>${t.carreras.map(esc).join(" · ")}</p>
  </a>`).join("") || `<p>Ningún tema coincide con tu búsqueda. Prueba con otras palabras o quita algún filtro.</p>`;
}

const compromiso = `<label class="casilla"><input type="checkbox" required>${COMPROMISO}</label>`;
const campoCorreo = `<label>Tu correo institucional<input type="email" name="correo" autocomplete="email" placeholder="nombre.apellido@mayor.cl"
  pattern=".+@u?mayor\\.cl" title="Usa un correo que termine en @mayor.cl o @umayor.cl." required></label>`;
const envio = boton => `<button class="boton">${boton}</button>
  <p class="nota">Se abrirá tu programa de correo con el mensaje listo. La postulación se envía cuando presionas «Enviar» allí.</p>
  <button type="button" class="enlace" id="copiar">¿No se abrió? Copiar el mensaje</button>
  <p id="copiado" role="status"></p>`;

function activarEnvio(f, para, mensaje) {
  f.onsubmit = e => {
    e.preventDefault();
    const m = mensaje();
    location.href = `mailto:${para}?${m.cc ? `cc=${m.cc}&` : ""}subject=${encodeURIComponent(m.asunto)}&body=${encodeURIComponent(m.cuerpo.replace(/\n/g, "\r\n"))}`;
  };
  $("#copiar").onclick = async () => {
    if (!f.reportValidity()) return;
    const m = mensaje();
    await navigator.clipboard.writeText(`Para: ${para}\n${m.cc ? `CC: ${m.cc}\n` : ""}Asunto: ${m.asunto}\n\n${m.cuerpo}`);
    $("#copiado").textContent = "Mensaje copiado. Pégalo en un correo nuevo.";
  };
}

function vistaIdea(empre) {
  const tipo = empre ? "emprendimiento" : "proyecto de título";
  $("#vista").innerHTML = `<div class="ancho">
    <p class="volver"><a href="#/">← Todos los temas</a></p>
    <form class="panel propuesta">
      <h1>Presenta tu idea de ${tipo}</h1>
      <ol class="pasos">
        <li>Descarga la <a href="anteproyecto.docx" download="Plantilla anteproyecto.docx">plantilla de anteproyecto en Word</a>.</li>
        <li>Complétala con tu idea y guárdala.</li>
        <li>Llena estos datos, abre el correo y <strong>adjunta tu anteproyecto</strong> antes de enviarlo.</li>
      </ol>
      <label>Tu nombre<input name="nombre" autocomplete="name" required></label>${campoCorreo}
      <label>Tu carrera<input name="carrera" required></label>
      <label>Título de tu idea<input name="idea" maxlength="250" required></label>
      <label class="casilla"><input type="checkbox" required>Ya completé la plantilla de anteproyecto y la adjuntaré al correo.</label>
      ${empre ? compromiso : ""}${envio("Enviar por correo")}
      <p class="nota">Destinatario: coordinación de título, <span class="correo">${esc(coordinacion)}</span></p>
    </form></div>`;
  const f = $("form");
  activarEnvio(f, coordinacion, () => ({
    asunto: `Anteproyecto, idea propia de ${tipo}: ${f.idea.value.trim()}`,
    cuerpo: `Estimada coordinación:\n\nAdjunto mi anteproyecto con una idea propia de ${tipo}.\n\n` +
      `Nombre: ${f.nombre.value.trim()}\nCarrera: ${f.carrera.value.trim()}\nCorreo: ${f.correo.value.trim()}\nTítulo: ${f.idea.value.trim()}\n\n` +
      (empre ? `${COMPROMISO}\n\n` : "") + "Saludos cordiales."
  }));
}

function vistaTema(t) {
  const inter = t.tags.includes("Interdisciplinario"), empre = t.tags.includes("Emprendimiento");
  const bloque = (titulo, texto) => texto ? `<section><h2>${titulo}</h2><p>${esc(texto)}</p></section>` : "";
  $("#vista").innerHTML = `<div class="ancho">
    <p class="volver"><a href="#/">← Todos los temas</a></p>
    <p class="recordatorio"><span><strong>Recuerda: debes enviar tu ficha de anteproyecto al profesor y a coordinación.</strong><br>
      <span class="correo">${esc(t.correo)} y ${esc(coordinacion)}</span></span>
      <a href="anteproyecto.docx" download="Plantilla anteproyecto.docx">Descargar la ficha en Word</a></p>
    <div class="ficha">
      <article class="panel">
        <div class="fila"><span class="area">${esc(t.area)}</span>${estado(t)}</div>
        <h1>${esc(t.titulo)}</h1>
        ${tags(t)}
        ${empre ? bloque("Requisito obligatorio", "Debes postular a un fondo de emprendimiento durante el proyecto.") : ""}
        ${bloque("Contexto y justificación", t.contexto)}${bloque("Objetivo general", t.objetivo)}
        ${bloque("Resultados esperados", t.resultados)}${bloque("Conocimientos previos", t.previos)}
        ${bloque("Qué ofrece el profesor", t.ofrece)}
        <section><h2>Dirigido a</h2><ul class="carreras">${t.carreras.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
          ${inter ? "<p>Participan dos estudiantes, uno de cada carrera. Cada uno postula por separado.</p>" : ""}</section>
      </article>
      <aside class="panel">
        <h2>Propone</h2>
        <p><strong>${esc(t.profesor)}</strong><br><span class="correo">${esc(t.correo)}</span></p>
        ${t.estado === "Disponible" ? `<form>
          <label>Tu nombre<input name="nombre" autocomplete="name" required></label>${campoCorreo}
          <label>Tu carrera${inter ? `<select name="carrera" required>${opciones(t.carreras, "Elige tu carrera")}</select>` : `<input name="carrera" required>`}</label>
          <label>Comentarios o dudas (opcional)<textarea name="comentarios" rows="6" maxlength="800"></textarea></label>
          ${empre ? compromiso : ""}${envio("Postular y contactarse con el profesor")}
          <p class="nota">Coordinación recibirá una copia de tu correo.</p>
        </form>` : `<p class="nota">Este tema ya fue asignado y no recibe postulaciones.</p>`}
      </aside>
    </div></div>`;
  const f = $("aside form");
  if (!f) return;
  activarEnvio(f, t.correo, () => ({
    cc: coordinacion,
    asunto: `Postulación a tema de título ${t.codigo}: ${t.titulo}`,
    cuerpo: `Estimado/a ${t.profesor}:\n\nMe interesa postular al tema «${t.titulo}» (${t.codigo}).\n\n` +
      `Nombre: ${f.nombre.value.trim()}\nCarrera: ${f.carrera.value.trim()}\nCorreo: ${f.correo.value.trim()}\n\n` +
      (inter ? `Proyecto interdisciplinario: postulo al cupo de ${f.carrera.value}.\n\n` : "") + (empre ? `${COMPROMISO}\n\n` : "") +
      (f.comentarios.value.trim() ? `Comentarios o dudas:\n${f.comentarios.value.trim()}\n\n` : "") + "Saludos cordiales."
  }));
}

function mostrar() {
  const t = temas.find(t => location.hash === `#/tema/${t.codigo}`);
  location.hash.startsWith("#/idea") ? vistaIdea(location.hash === "#/idea") : t ? vistaTema(t) : vistaTemas();
  scrollTo(0, 0);
}

async function iniciar() {
  ({ coordinacion, temas } = await (await fetch("temas.json")).json());
  $("#demo").hidden = !temas.some(t => t.correo.endsWith("@example.com"));
  onhashchange = mostrar;
  mostrar();
}
iniciar();
