/* ==========================================================================
   CONFIGURACIÓN · este es el único archivo que hay que tocar para conectar
   la página a una base de datos real.

   FUENTE_DATOS:
     "local"  → datos de prueba guardados en el navegador (modo actual).
     "rest"   → la página llama a una API propia (ver docs/CONEXION_BASE_DE_DATOS.md).
   ========================================================================== */
window.HHK = window.HHK || {};

HHK.config = {
  FUENTE_DATOS: "local",

  // Solo se usa cuando FUENTE_DATOS es "rest". Ejemplo: "https://mi-servidor.com/api"
  API_URL: "",

  // true = agrega 40 inscripciones FICTICIAS (js/datos/semilla-demo.js) para ver el tablero del operador
  // con datos. Póngalo en false para la versión real. Tras cambiarlo, pulse «Restaurar datos de prueba».
  DEMO_AMPLIADA: true,

  // Reglas de carga de documentos (se validan antes de subir).
  DOC_TAMANO_MAX_MB: 5,
  DOC_TIPOS: ["application/pdf", "image/jpeg", "image/png"],

  // Texto del aviso superior. Déjelo vacío para ocultarlo cuando sea la versión oficial.
  AVISO: "Prototipo académico · no es la plataforma oficial · use solo datos de prueba"
};
