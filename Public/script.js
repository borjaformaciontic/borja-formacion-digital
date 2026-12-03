/* 1. Elementos de la página y estado */

const buscador = document.querySelector("#buscar-formacion");
const selectorCategoria = document.querySelector("#filtrar-categoria");
const catalogo = document.querySelector("#catalogo-formaciones");
const estadoCatalogo = document.querySelector("#estado-catalogo");

const modal = document.querySelector("#modal-formacion");
const tituloModal = document.querySelector("#titulo-modal");
const contenidoModal = document.querySelector("#contenido-modal");
const botonCerrarModal = modal.querySelector(".modal-formacion__cerrar");

const formulario = document.querySelector("#formulario-contacto");
const selectorFormacion = document.querySelector("#formacion-interes");
const botonSimular = formulario.querySelector('button[type="submit"]');
const estadoFormulario = document.querySelector("#estado-formulario");

let formaciones = [];
let catalogoCargado = false;
let solicitudEnCurso = false;
let botonQueAbrioModal = null;
let peticionDetalle = null;


/* 2. Peticiones a la API */

async function pedirJSON(ruta, opciones) {
  const respuesta = await fetch(ruta, opciones);

  if (!respuesta.ok) {
    // La API incluye un mensaje en sus respuestas de error en JSON.
    const error = await respuesta.json().catch(() => null);
    throw new Error(error?.mensaje || `El servidor respondió con HTTP ${respuesta.status}.`);
  }

  return await respuesta.json();
}


/* 3. Creación de tarjetas y opciones del formulario */

// Los trazados de los iconos pertenecen a la interfaz.
// Los títulos, las descripciones y las categorías llegan desde la API.
const trazadosIconos = {
  1: "m8 6-6 6 6 6m8-12 6 6-6 6m-2-14-4 16",
  2: "M3 3v18h18M8 17v-4m5 4V9m5 8V5",
  3: "M4 4h16v16H4zM8 16v-3m4 3V8m4 8v-5",
  4: "M3 4h18v16H3zM3 9h18M3 14h18M10 9v11m6-11v11",
  5: "M4 5a8 3 0 1 0 16 0 8 3 0 1 0-16 0Zm0 0v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0",
  6: "M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4M5 16v-4h14v4",
  7: "M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6ZM5 5l5 5m4 0 5-5M5 19l5-5m4 0 5 5",
  8: "M3 4h18v13H8l-5 4zM7 9h10m-10 4h7",
  9: "M2 3h20v14H2zM12 17v4m-5 0h10"
};

function crearIcono(id) {
  const espacioSVG = "http://www.w3.org/2000/svg";
  const icono = document.createElementNS(espacioSVG, "svg");
  const trazado = document.createElementNS(espacioSVG, "path");

  icono.setAttribute("width", "32");
  icono.setAttribute("height", "32");
  icono.setAttribute("viewBox", "0 0 24 24");
  icono.setAttribute("fill", "none");
  icono.setAttribute("stroke", "currentColor");
  icono.setAttribute("stroke-width", "1.75");
  icono.setAttribute("stroke-linecap", "round");
  icono.setAttribute("stroke-linejoin", "round");
  icono.setAttribute("aria-hidden", "true");

  trazado.setAttribute("d", trazadosIconos[id] ?? "M4 4h16v16H4zM8 9h8m-8 4h8");
  icono.append(trazado);

  return icono;
}

function crearTarjeta(formacion) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "tarjeta-formacion";
  tarjeta.dataset.categoria = formacion.categoria;

  const cabecera = document.createElement("div");
  cabecera.className = "tarjeta-formacion__cabecera";

  const titulo = document.createElement("h3");
  titulo.textContent = formacion.titulo;
  cabecera.append(crearIcono(formacion.id), titulo);

  const descripcion = document.createElement("p");
  descripcion.textContent = formacion.descripcion;

  const boton = document.createElement("button");
  boton.className = "boton-detalles";
  boton.type = "button";
  boton.dataset.formacion = String(formacion.id);
  boton.setAttribute("aria-label", `Ver detalles de ${formacion.titulo}`);
  boton.textContent = "Ver detalles ";

  const flecha = document.createElement("span");
  flecha.setAttribute("aria-hidden", "true");
  flecha.textContent = "→";
  boton.append(flecha);

  tarjeta.append(cabecera, descripcion, boton);
  return tarjeta;
}

function cargarOpcionesFormulario() {
  selectorFormacion.replaceChildren(new Option("Selecciona una formación", ""));

  for (const formacion of formaciones) {
    selectorFormacion.add(new Option(formacion.titulo, String(formacion.id)));
  }

  const catalogoVacio = formaciones.length === 0;
  selectorFormacion.disabled = catalogoVacio;
  botonSimular.disabled = catalogoVacio;
}

async function cargarFormaciones() {
  estadoCatalogo.textContent = "Cargando formaciones…";

  try {
    const datos = await pedirJSON("/api/formaciones");

    if (!Array.isArray(datos)) {
      throw new Error("La API no devolvió una lista de formaciones.");
    }

    formaciones = datos;
    catalogoCargado = true;
    cargarOpcionesFormulario();
    filtrarFormaciones();

    if (formaciones.length === 0) {
      estadoFormulario.textContent = "No hay formaciones disponibles para simular una solicitud.";
    }
  } catch (error) {
    estadoCatalogo.textContent = `No se pudieron cargar las formaciones. ${error.message}`;
    estadoFormulario.textContent =
      "La simulación estará disponible cuando se carguen las formaciones.";
  }
}


/* 4. Búsqueda y filtro */

function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function filtrarFormaciones() {
  // Conservamos el mensaje de carga o error mientras no existan datos.
  if (!catalogoCargado) {
    return;
  }

  const busqueda = normalizarTexto(buscador.value);
  const categoriaSeleccionada = selectorCategoria.value;

  const resultados = formaciones.filter((formacion) => {
    const texto = normalizarTexto(`${formacion.titulo} ${formacion.descripcion}`);
    const coincideCategoria =
      categoriaSeleccionada === "" ||
      formacion.categoria === categoriaSeleccionada;

    return texto.includes(busqueda) && coincideCategoria;
  });

  catalogo.replaceChildren(...resultados.map(crearTarjeta));

  estadoCatalogo.textContent = resultados.length === 0
    ? "No hay formaciones que coincidan con la búsqueda y la categoría seleccionadas."
    : "";
}


/* 5. Modal de detalles */

function mostrarEstadoModal(mensaje) {
  const estado = document.createElement("p");
  estado.setAttribute("role", "status");
  estado.textContent = mensaje;
  contenidoModal.replaceChildren(estado);
}

function mostrarFicha(formacion) {
  tituloModal.textContent = formacion.titulo;

  const categoria = document.createElement("p");
  categoria.textContent = `Categoría: ${formacion.categoriaNombre}`;

  const descripcion = document.createElement("p");
  descripcion.textContent = formacion.descripcionCompleta;

  const duracion = document.createElement("p");
  duracion.textContent = `Duración orientativa: ${formacion.duracion}`;

  const nivel = document.createElement("p");
  nivel.textContent = `Nivel orientativo: ${formacion.nivel}`;

  const tituloContenidos = document.createElement("h3");
  tituloContenidos.textContent = "Contenidos";

  const lista = document.createElement("ul");

  for (const contenido of formacion.contenidos) {
    const elemento = document.createElement("li");
    elemento.textContent = contenido;
    lista.append(elemento);
  }

  contenidoModal.replaceChildren(
    categoria, descripcion, duracion, nivel, tituloContenidos, lista
  );
}

async function abrirDetalles(evento) {
  const boton = evento.target.closest(".boton-detalles");

  if (!boton || modal.open) {
    return;
  }

  botonQueAbrioModal = boton;
  tituloModal.textContent = "Detalles de la formación";
  mostrarEstadoModal("Cargando detalles…");
  modal.showModal();
  botonCerrarModal.focus();

  // La consulta se cancela si se cierra el modal antes de recibir los datos.
  const consulta = new AbortController();
  peticionDetalle = consulta;

  try {
    const id = boton.dataset.formacion;
    const formacion = await pedirJSON(`/api/formaciones/${id}`, {
      signal: consulta.signal
    });

    if (modal.open && peticionDetalle === consulta) {
      mostrarFicha(formacion);
    }
  } catch (error) {
    if (modal.open && peticionDetalle === consulta && !consulta.signal.aborted) {
      mostrarEstadoModal(`No se pudieron cargar los detalles. ${error.message}`);
    }
  }
}

function cerrarDetalles() {
  peticionDetalle?.abort();
  peticionDetalle = null;

  if (botonQueAbrioModal?.isConnected) {
    botonQueAbrioModal.focus();
  } else {
    buscador.focus();
  }

  botonQueAbrioModal = null;
}


/* 6. Formulario de demostración */

async function simularSolicitud(evento) {
  evento.preventDefault();

  if (solicitudEnCurso || botonSimular.disabled || !formulario.reportValidity()) {
    return;
  }

  const campoNombre = formulario.elements.namedItem("nombre");
  const campoCorreo = formulario.elements.namedItem("correo");
  const campoMensaje = formulario.elements.namedItem("mensaje");

  const solicitud = {
    name: campoNombre.value.trim(),
    email: campoCorreo.value.trim(),
    training: Number(selectorFormacion.value),
    message: campoMensaje.value.trim()
  };

  if (solicitud.name === "") {
    estadoFormulario.textContent = "Escribe un nombre ficticio.";
    campoNombre.focus();
    return;
  }

  if (solicitud.message === "") {
    estadoFormulario.textContent = "Escribe un mensaje ficticio.";
    campoMensaje.focus();
    return;
  }

  if (!formaciones.some((formacion) => formacion.id === solicitud.training)) {
    estadoFormulario.textContent = "Selecciona una formación del catálogo.";
    selectorFormacion.focus();
    return;
  }

  solicitudEnCurso = true;
  botonSimular.disabled = true;
  estadoFormulario.textContent = "Simulando solicitud…";

  try {
    const respuesta = await pedirJSON("/api/solicitudes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(solicitud)
    });

    formulario.reset();
    estadoFormulario.textContent = respuesta.mensaje;
  } catch (error) {
    estadoFormulario.textContent = `No se pudo completar la simulación. ${error.message}`;
  } finally {
    solicitudEnCurso = false;
    botonSimular.disabled = false;
  }
}


/* 7. Eventos e inicio */

buscador.addEventListener("input", filtrarFormaciones);
selectorCategoria.addEventListener("change", filtrarFormaciones);

// El evento está en el contenedor y sigue funcionando al regenerar las tarjetas.
catalogo.addEventListener("click", abrirDetalles);
modal.addEventListener("close", cerrarDetalles);

formulario.addEventListener("submit", simularSolicitud);
formulario.addEventListener("input", () => {
  if (!solicitudEnCurso && catalogoCargado && formaciones.length > 0) {
    estadoFormulario.textContent = "";
  }
});

cargarFormaciones();