const fs = require('fs');
const path = require('path');
const axios = require('axios');

const apiUrl = 'https://qualityassurance-prosystem-api-production.up.railway.app/api/generar-modelos';
const modelsDirectory = path.join(__dirname, 'src', 'app', 'Modelos');

function asegurarDirectorio(ruta) {
  if (!fs.existsSync(ruta)) {
    fs.mkdirSync(ruta, { recursive: true });
  }
}

function normalizarSuperAdmin(contenido) {
  return contenido.replace(/SuperAdmin(\??): any;/g, 'SuperAdmin$1: number | boolean;');
}

function normalizarEstatus(contenido) {
  return contenido.replace(/Estatus(\??): any;/g, 'Estatus$1: number | boolean;');
}

function convertirPropiedadesOpcionales(contenido) {
  return contenido.replace(/(\s+)(\w+):/g, '$1$2?:');
}

async function generarModelos() {
  try {
    const respuesta = await axios.get(apiUrl);
    const modelos = respuesta.data?.data;

    if (!modelos || Object.keys(modelos).length === 0) {
      return;
    }

    asegurarDirectorio(modelsDirectory);

    Object.entries(modelos).forEach(([nombre, codigo]) => {
      let contenido = convertirPropiedadesOpcionales(codigo);
      contenido = normalizarSuperAdmin(contenido);
      contenido = normalizarEstatus(contenido);

      const rutaArchivo = path.join(modelsDirectory, `${nombre}.ts`);
      fs.writeFileSync(rutaArchivo, contenido, 'utf8');
    });

  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

generarModelos();
