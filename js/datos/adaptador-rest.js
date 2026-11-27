/* ==========================================================================
   ADAPTADOR REST · PLANTILLA para conectar la página a una base de datos real.
   Aún NO está probado contra un servidor: cada función indica la ruta que espera.
   El grupo de base de datos solo debe ofrecer estas rutas (o ajustar las de aquí);
   las pantallas no se tocan. Detalle en docs/CONEXION_BASE_DE_DATOS.md.
   ========================================================================== */
window.HHK = window.HHK || {};

HHK.adaptadorRest = (function () {
  var token = null; // lo devuelve el servidor al ingresar

  function pedir(metodo, ruta, cuerpo, esArchivo) {
    var cab = {};
    if (token) cab["Authorization"] = "Bearer " + token;
    if (cuerpo && !esArchivo) cab["Content-Type"] = "application/json";
    return fetch(HHK.config.API_URL + ruta, {
      method: metodo, headers: cab,
      body: cuerpo ? (esArchivo ? cuerpo : JSON.stringify(cuerpo)) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (json) {
        if (!r.ok) throw new Error(json.mensaje || "No se pudo completar la operación (" + r.status + ").");
        return json;
      });
    });
  }

  return {
    sesion: function () { return token ? pedir("GET", "/sesion") : Promise.resolve(null); },
    ingresar: function (correo, clave, rol) {
      return pedir("POST", "/ingresar", { correo: correo, clave: clave, rol: rol }).then(function (r) { token = r.token; return r.usuario; });
    },
    crearCuenta: function (nombre, correo, clave) {
      return pedir("POST", "/cuentas", { nombre: nombre, correo: correo, clave: clave }).then(function (r) { token = r.token; return r.usuario; });
    },
    salir: function () { token = null; return Promise.resolve(true); },

    catalogos: function () { return pedir("GET", "/catalogos"); },
    videos: function () { return pedir("GET", "/videos"); },

    verificarDocumento: function (documento, usuarioId) { return pedir("GET", "/documentos/" + encodeURIComponent(documento) + "/verificar"); },

    miInscripcion: function (usuarioId) { return pedir("GET", "/inscripciones/mia"); },
    guardarBorrador: function (usuarioId, datos) { return pedir("PUT", "/inscripciones/mia", { datos: datos }); },
    subirDocumento: function (usuarioId, tipo, archivo) {
      var f = new FormData(); f.append("tipo", tipo); f.append("archivo", archivo);
      return pedir("POST", "/inscripciones/mia/documentos", f, true);
    },
    enviarInscripcion: function (usuarioId) { return pedir("POST", "/inscripciones/mia/enviar"); },

    listarInscripciones: function () { return pedir("GET", "/inscripciones"); },
    cambiarEstado: function (id, estado, motivo) { return pedir("PATCH", "/inscripciones/" + id + "/estado", { estado: estado, motivo: motivo }); },
    verificarResidencia: function (id, estado, nota) { return pedir("PATCH", "/inscripciones/" + id + "/residencia", { estado: estado, nota: nota }); },
    historico: function () { return pedir("GET", "/estadisticas/historico"); },

    reiniciar: function () { return Promise.resolve(true); }
  };
})();
