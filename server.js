const express = require("express");
const path = require("path");
const formaciones = require("./data/formaciones.json");

const app = express();
const puerto = process.env.PORT || 3000;

// Archivos públicos de la web: HTML, CSS, JavaScript e imágenes.
const carpetaPublica = path.join(__dirname, "public");
app.use(express.static(carpetaPublica));

// GET: devolver el catálogo completo.
app.get("/api/formaciones", (req, res) => {
  res.status(200).json(formaciones);
});

// GET: buscar una formación por el ID incluido en la URL.
app.get("/api/formaciones/:id", (req, res) => {
  const id = Number(req.params.id);
  const formacion = formaciones.find((curso) => curso.id === id);

  if (!formacion) {
    return res.status(404).json({
      mensaje: "No existe una formación con el identificador indicado."
    });
  }

  res.status(200).json(formacion);
});

// POST: leer el cuerpo JSON y validar la solicitud de demostración.
app.post("/api/solicitudes", express.json(), (req, res) => {
  const { name, email, training, message } = req.body ?? {};

  const camposDeTexto = [name, email, message];
  const textosValidos = camposDeTexto.every(
    (campo) => typeof campo === "string" && campo.trim() !== ""
  );

  if (!textosValidos || !Number.isInteger(training)) {
    return res.status(400).json({
      mensaje: "Completa el nombre, el correo y el mensaje, e indica el ID numérico de una formación."
    });
  }

  const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!formatoCorreo.test(email.trim())) {
    return res.status(400).json({
      mensaje: "Introduce un correo ficticio con un formato válido."
    });
  }

  const formacionExiste = formaciones.some((curso) => curso.id === training);

  if (!formacionExiste) {
    return res.status(400).json({
      mensaje: "La formación seleccionada no existe."
    });
  }

  // La simulación termina aquí, sin guardar datos ni enviar correos.
  res.status(200).json({
    mensaje: "Solicitud de demostración simulada correctamente. No se han guardado datos ni enviado correos."
  });
});

// Express llama a esta función si hay un error al interpretar el JSON.
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      mensaje: "El cuerpo de la petición debe contener JSON válido."
    });
  }

  next(error);
});

app.listen(puerto, () => {
  console.log(`Servidor en funcionamiento en el puerto ${puerto}.`);
});