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

async function generarModelos() {
  try {
    const respuesta = await axios.get(apiUrl);
    const modelos = respuesta.data?.data;

    if (!modelos || typeof modelos !== 'object' || Array.isArray(modelos)) {
      throw new Error('La API no devolvió un objeto válido de modelos.');
    }

    const entradas = Object.entries(modelos);
    if (entradas.length === 0) {
      throw new Error('La API devolvió la lista de modelos vacía.');
    }

    for (const [nombre, codigo] of entradas) {
      if (!/^[A-Za-z_$][\w$]*$/.test(nombre)) {
        throw new Error(`Nombre de modelo no válido recibido desde la API: ${nombre}`);
      }
      if (typeof codigo !== 'string' || !codigo.includes(`export interface ${nombre} {`)) {
        throw new Error(`La definición recibida para ${nombre} no es una interfaz TypeScript válida.`);
      }
    }

    asegurarDirectorio(modelsDirectory);

    entradas.forEach(([nombre, contenido]) => {
      const rutaArchivo = path.join(modelsDirectory, `${nombre}.ts`);
      fs.writeFileSync(rutaArchivo, contenido, 'utf8');
    });

  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

generarModelos();
