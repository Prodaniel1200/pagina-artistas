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

  // ---------- archivos: se guardan en IndexedDB (localStorage no alcanza para PDF de hasta 5 MB) ----------
  var BD = "hhk-archivos", ALMACEN = "documentos";
  function abrirBd() {
    return new Promise(function (ok, no) {
      if (!window.indexedDB) return no(new Error("Este navegador no permite guardar archivos."));
      var req = indexedDB.open(BD, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(ALMACEN); };
      req.onsuccess = function () { ok(req.result); };
      req.onerror = function () { no(new Error("No se pudo abrir el almacenamiento de archivos del navegador.")); };
    });
  }
  function bd(modo, fn) {
    return abrirBd().then(function (db) {
      return new Promise(function (ok, no) {
        var tx = db.transaction(ALMACEN, modo), r = fn(tx.objectStore(ALMACEN));
        tx.oncomplete = function () { ok(r && r.result); db.close(); };
        tx.onerror = function () { no(new Error("No se pudo guardar o leer el archivo.")); db.close(); };
      });
    });
  }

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
    // El archivo se guarda en IndexedDB de este navegador; la inscripción guarda nombre, tamaño y tipo.
    subirDocumento: function (usuarioId, tipo, archivo) {
      var d = leer();
      var i = d.inscripciones.filter(function (x) { return x.usuarioId === usuarioId; })[0];
      if (!i) return fallo("Guarde primero sus datos personales.");
      return bd("readwrite", function (st) { return st.put(archivo, i.id + ":" + tipo); }).then(function () {
        i.documentos[tipo] = { nombre: archivo.name, tamano: archivo.size, mime: archivo.type, fecha: hoy() };
        guardar();
        return i.documentos[tipo];
      });
    },
    // Devuelve { nombre, mime, blob } del documento, o blob: null si es una inscripción de prueba sin archivo real.
    abrirDocumento: function (inscripcionId, tipo) {
      var i = leer().inscripciones.filter(function (x) { return x.id === inscripcionId; })[0];
      if (!i || !i.documentos || !i.documentos[tipo]) return fallo("Este documento no se cargó.");
      var meta = i.documentos[tipo];
      return bd("readonly", function (st) { return st.get(inscripcionId + ":" + tipo); })
        .catch(function () { return null; })
        .then(function (blob) { return { nombre: meta.nombre, mime: (blob && blob.type) || meta.mime || "", blob: blob || null }; });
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
    // Revisión de requisitos (lista de verificación) que hace el operador.
    guardarRevision: function (id, revision) {
      var d = leer();
      var i = d.inscripciones.filter(function (x) { return x.id === id; })[0];
      if (!i) return fallo("No se encontró la inscripción.");
      var u = d.usuarios.filter(function (x) { return x.id === d.sesion; })[0];
      if (!u || u.rol !== "operador") return fallo("Solo el operador puede guardar la revisión.");
      i.revision = { items: revision.items || {}, abiertos: revision.abiertos || [], fecha: hoy(), por: u.nombre };
      guardar();
      return ok(i);
    },
    historico: function () { return ok(HHK.semilla.historico); },
    publicaciones: function () { return ok(HHK.semilla.publicaciones || []); },

    // Borra los datos de prueba de este navegador y vuelve a la semilla.
    reiniciar: function () {
      memoria = null;
      try { window.localStorage.removeItem(CLAVE); } catch (e) { /* nada que borrar */ }
      return bd("readwrite", function (st) { return st.clear(); }).catch(function () { return null; }).then(function () { return true; });
    }
  };
})();
