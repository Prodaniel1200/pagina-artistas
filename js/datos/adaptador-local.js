/* ==========================================================================
   ADAPTADOR LOCAL · guarda todo en el navegador (localStorage).
   Sirve para probar la página sin servidor. Cada navegador tiene sus propios datos.
   Implementa exactamente las mismas funciones que adaptador-rest.js.
   ========================================================================== */
window.HHK = window.HHK || {};

HHK.adaptadorLocal = (function () {
  var CLAVE = "hhk-datos-v1";
  var memoria = null; // respaldo si el navegador bloquea localStorage

  function leer() {
    if (memoria) return memoria;
    try {
      var crudo = window.localStorage.getItem(CLAVE);
      if (crudo) { memoria = JSON.parse(crudo); return memoria; }
    } catch (e) { /* sin almacenamiento: se trabaja en memoria */ }
    memoria = {
      usuarios: JSON.parse(JSON.stringify(HHK.semilla.usuarios)),
      inscripciones: JSON.parse(JSON.stringify(HHK.semilla.inscripciones)),
      sesion: null
    };
    return memoria;
  }
  function guardar() {
    try { window.localStorage.setItem(CLAVE, JSON.stringify(memoria)); } catch (e) { /* se conserva en memoria */ }
  }
  function ok(valor) { return Promise.resolve(valor); }
  function fallo(mensaje) { return Promise.reject(new Error(mensaje)); }
  function publico(u) { return u ? { id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol } : null; }
  function hoy() { return new Date().toISOString().slice(0, 10); }

  return {
    // ---------- Sesión ----------
    sesion: function () {
      var d = leer();
      return ok(publico(d.usuarios.filter(function (u) { return u.id === d.sesion; })[0]));
    },
    ingresar: function (correo, clave, rol) {
      var d = leer();
      var u = d.usuarios.filter(function (x) { return x.correo.toLowerCase() === String(correo).trim().toLowerCase(); })[0];
      if (!u || u.clave !== clave) return fallo("El correo o la contraseña no coinciden.");
      if (rol && u.rol !== rol) return fallo("Esta cuenta no es de tipo " + rol + ". Elija el tipo de usuario correcto.");
      d.sesion = u.id; guardar();
      return ok(publico(u));
    },
    crearCuenta: function (nombre, correo, clave) {
      var d = leer();
      correo = String(correo).trim().toLowerCase();
      if (d.usuarios.some(function (x) { return x.correo.toLowerCase() === correo; })) return fallo("Ya existe una cuenta con ese correo. Ingrese con ella.");
      var u = { id: "u-" + Date.now(), nombre: nombre.trim(), correo: correo, clave: clave, rol: "artista" };
      d.usuarios.push(u); d.sesion = u.id; guardar();
      return ok(publico(u));
    },
    salir: function () { var d = leer(); d.sesion = null; guardar(); return ok(true); },

    // ---------- Catálogos y contenidos ----------
    catalogos: function () { return ok(HHK.semilla.catalogos); },
    videos: function () { return ok(HHK.semilla.videos); },

    // ---------- Regla de duplicidad ----------
    // Devuelve { duplicado, localidad } si el documento ya tiene una inscripción activa en otra localidad.
    verificarDocumento: function (documento, usuarioId) {
      var d = leer(); documento = String(documento).replace(/\D/g, "");
      var otra = HHK.semilla.otrasLocalidades.filter(function (o) { return o.documento === documento; })[0];
      if (otra) return ok({ duplicado: true, localidad: otra.localidad });
      var misma = d.inscripciones.filter(function (i) {
        return i.datos.documento === documento && i.usuarioId !== usuarioId && i.estado !== "borrador" && i.estado !== "inhabilitado";
      })[0];
      if (misma) return ok({ duplicado: true, localidad: misma.localidad, mismaConvocatoria: true });
      return ok({ duplicado: false });
    },

    // ---------- Inscripción del artista ----------
    miInscripcion: function (usuarioId) {
      var d = leer();
      return ok(d.inscripciones.filter(function (i) { return i.usuarioId === usuarioId; })[0] || null);
    },
    guardarBorrador: function (usuarioId, datos) {
      var d = leer();
      var i = d.inscripciones.filter(function (x) { return x.usuarioId === usuarioId; })[0];
      if (!i) {
        i = { id: "i-" + Date.now(), usuarioId: usuarioId, estado: "borrador", motivo: "", fecha: hoy(), localidad: "Kennedy", datos: {}, documentos: {} };
        d.inscripciones.push(i);
      }
      i.datos = datos; guardar();
      return ok(i);
    },
    // En modo local solo se guarda el nombre y el tamaño del archivo (no el archivo).
    subirDocumento: function (usuarioId, tipo, archivo) {
      var d = leer();
      var i = d.inscripciones.filter(function (x) { return x.usuarioId === usuarioId; })[0];
      if (!i) return fallo("Guarde primero sus datos personales.");
      i.documentos[tipo] = { nombre: archivo.name, tamano: archivo.size, fecha: hoy() };
      guardar();
      return ok(i.documentos[tipo]);
    },
    enviarInscripcion: function (usuarioId) {
      var d = leer();
      var i = d.inscripciones.filter(function (x) { return x.usuarioId === usuarioId; })[0];
      if (!i) return fallo("No hay una inscripción para enviar.");
      i.estado = "inscrito"; i.motivo = ""; i.fecha = hoy(); guardar();
      return ok(i);
    },

    // ---------- Operador y juradx ----------
    listarInscripciones: function () {
      return ok(leer().inscripciones.filter(function (i) { return i.estado !== "borrador"; }));
    },
    cambiarEstado: function (id, estado, motivo) {
      var d = leer();
      var i = d.inscripciones.filter(function (x) { return x.id === id; })[0];
      if (!i) return fallo("No se encontró la inscripción.");
      if (estado === "inhabilitado" && !String(motivo || "").trim()) return fallo("Escriba el motivo de la inhabilitación.");
      i.estado = estado; i.motivo = estado === "inhabilitado" ? motivo.trim() : ""; guardar();
      return ok(i);
    },
    // Verificación de residencia (la hace el operador): "pendiente" | "verificada" | "no_verificada".
    // «No verificada» es un indicio para que lo revise la entidad competente, no una acusación.
    verificarResidencia: function (id, estado, nota) {
      var d = leer();
      var i = d.inscripciones.filter(function (x) { return x.id === id; })[0];
      if (!i) return fallo("No se encontró la inscripción.");
      if (["pendiente", "verificada", "no_verificada"].indexOf(estado) < 0) return fallo("Estado de verificación no válido.");
      var u = d.usuarios.filter(function (x) { return x.id === d.sesion; })[0];
      i.verificacion = { estado: estado, fecha: hoy(), por: u ? u.nombre : "", nota: String(nota || "").trim() };
      guardar();
      return ok(i);
    },
    historico: function () { return ok(HHK.semilla.historico); },

    // Borra los datos de prueba de este navegador y vuelve a la semilla.
    reiniciar: function () {
      memoria = null;
      try { window.localStorage.removeItem(CLAVE); } catch (e) { /* nada que borrar */ }
      return ok(true);
    }
  };
})();
