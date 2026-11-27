/* ==========================================================================
   APP · pantallas y navegación.
   Vistas: inicio · quienes · registro · audiovisual · panel
   Todo lo que lee o guarda pasa por HHK.api (ver js/api.js).
   ========================================================================== */
(function () {
  var api = HHK.api;
  var VISTAS = ["inicio", "quienes", "registro", "audiovisual", "panel"];
  var PASOS = ["Datos personales", "Residencia", "Perfil artístico", "Trayectoria", "Documentos y envío"];

  var st = {
    usuario: null, cat: null, vista: "inicio", aviso: null,
    login: { rol: "artista", modo: "ingresar", error: "" },
    reg: { paso: 0, datos: {}, insc: null, errores: {}, duplicado: null, editar: false },
    filtro: "Todos", videos: [], lista: [], historico: null, motivoDe: null, errorPanel: "", csv: ""
  };

  // ---------- utilidades ----------
  function e(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel) { return document.querySelector(sel); }
  function opciones(lista, actual, vacio) {
    return (vacio ? '<option value="">' + e(vacio) + "</option>" : "") + lista.map(function (o) {
      return '<option' + (o === actual ? " selected" : "") + ">" + e(o) + "</option>";
    }).join("");
  }
  function campo(id, etiqueta, valor, extra) {
    extra = extra || {};
    var err = st.reg.errores[id];
    return '<div class="campo ' + (extra.clase || "") + '"><label for="f-' + id + '">' + e(etiqueta) + (extra.opcional ? " (opcional)" : "") + "</label>" +
      '<input class="in' + (err ? " err" : "") + '" id="f-' + id + '" data-campo="' + id + '" type="' + (extra.tipo || "text") + '" value="' + e(valor) + '"' +
      (extra.attrs || "") + ' autocomplete="off">' + (extra.ayuda ? '<span class="ayuda">' + e(extra.ayuda) + "</span>" : "") +
      (err ? '<span class="error">' + e(err) + "</span>" : "") + "</div>";
  }
  function selector(id, etiqueta, lista, valor, extra) {
    extra = extra || {};
    var err = st.reg.errores[id];
    return '<div class="campo ' + (extra.clase || "") + '"><label for="f-' + id + '">' + e(etiqueta) + "</label>" +
      '<select class="in' + (err ? " err" : "") + '" id="f-' + id + '" data-campo="' + id + '">' + opciones(lista, valor, "Seleccione") + "</select>" +
      (err ? '<span class="error">' + e(err) + "</span>" : "") + "</div>";
  }
  function chips(id, etiqueta, lista, valor, multi, clase) {
    var sel = multi ? (valor || []) : [valor];
    var err = st.reg.errores[id];
    return '<div class="campo ' + (clase || "") + '"><label>' + e(etiqueta) + '</label><div class="chips" role="group" aria-label="' + e(etiqueta) + '">' +
      lista.map(function (o) {
        var on = sel.indexOf(o) >= 0;
        return '<button type="button" class="chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-accion="chip" data-campo="' + id + '" data-valor="' + e(o) + '"' + (multi ? ' data-multi="1"' : "") + ">" + e(o) + "</button>";
      }).join("") + "</div>" + (err ? '<span class="error">' + e(err) + "</span>" : "") + "</div>";
  }
  function barras(pares, clase) {
    var max = Math.max.apply(null, pares.map(function (p) { return p[1]; }).concat([1]));
    return '<div class="barras">' + pares.map(function (p) {
      return '<div class="f"><span>' + e(p[0]) + '</span><div class="pista"><div class="rel ' + (clase || "") + '" style="width:' + (p[1] / max * 100).toFixed(1) + '%"></div></div><span class="num">' + p[1] + "</span></div>";
    }).join("") + "</div>";
  }
  function contar(lista, fn, orden) {
    var m = {};
    lista.forEach(function (x) { [].concat(fn(x)).forEach(function (k) { if (k) m[k] = (m[k] || 0) + 1; }); });
    var pares = Object.keys(m).map(function (k) { return [k, m[k]]; });
    if (orden) pares.sort(function (a, b) { return orden.indexOf(a[0]) - orden.indexOf(b[0]); });
    else pares.sort(function (a, b) { return b[1] - a[1]; });
    return pares;
  }
  var RANGOS = ["6 a 11 años", "12 a 17 años", "18 a 28 años", "29 años o más"];
  function rangoEdad(n) { n = Number(n); return n <= 11 ? RANGOS[0] : n <= 17 ? RANGOS[1] : n <= 28 ? RANGOS[2] : RANGOS[3]; }
  function peso(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }

  // ---------- navegación ----------
  function ir(v) { if (location.hash.slice(1) === v) pintar(); else location.hash = v; }
  function leerHash() {
    var v = location.hash.slice(1);
    st.vista = VISTAS.indexOf(v) >= 0 ? v : "inicio";
  }
  function cargarVista() {
    leerHash(); st.motivoDe = null; st.errorPanel = ""; st.csv = "";
    var p = Promise.resolve();
    if (st.vista === "registro" && st.usuario && st.usuario.rol === "artista") {
      p = api.miInscripcion(st.usuario.id).then(function (i) {
        st.reg.insc = i; if (i && !Object.keys(st.reg.datos).length) st.reg.datos = JSON.parse(JSON.stringify(i.datos));
      });
    } else if (st.vista === "panel" && st.usuario && st.usuario.rol !== "artista") {
      p = Promise.all([api.listarInscripciones(), api.historico()]).then(function (r) { st.lista = r[0]; st.historico = r[1]; });
    } else if (st.vista === "audiovisual") {
      p = api.videos().then(function (v) { st.videos = v; });
    } else if (st.vista === "quienes") {
      p = api.historico().then(function (h) { st.historico = h; });
    }
    return p.then(pintar).catch(function (err) { st.aviso = { tipo: "error", texto: err.message }; pintar(); });
  }

  // ---------- cabecera ----------
  function cabecera() {
    var items = [["inicio", "Inicio"], ["quienes", "Quiénes somos"], ["registro", "Registro"], ["audiovisual", "Audiovisual"]];
    if (st.usuario && st.usuario.rol !== "artista") items.push(["panel", "Panel"]);
    $("#nav").innerHTML = items.map(function (i) {
      return '<a href="#' + i[0] + '"' + (st.vista === i[0] ? ' class="act" aria-current="page"' : "") + ">" + i[1] + "</a>";
    }).join("");
    $("#usuario").innerHTML = st.usuario
      ? "<span><b>" + e(st.usuario.nombre) + "</b> · " + e(st.usuario.rol) + '</span><button class="btn sec mini" data-accion="salir">Salir</button>'
      : "";
  }
  function avisoHtml() {
    if (!st.aviso) return "";
    return st.aviso.tipo === "ok" ? '<div class="ok-msg" role="status" style="margin-bottom:20px">' + e(st.aviso.texto) + "</div>"
      : '<div class="alerta" role="alert" style="margin:0 0 20px"><b>!</b><div>' + e(st.aviso.texto) + "</div></div>";
  }

  // ---------- vista: inicio ----------
  function vInicio() {
    var L = st.login, tarjeta;
    if (st.usuario) {
      var destino = st.usuario.rol === "artista" ? ["registro", "IR A MI REGISTRO"] : ["panel", "IR AL PANEL"];
      tarjeta = '<div class="card"><p class="ceja">Sesión iniciada</p><h2 class="sec" style="font-size:26px;margin:8px 0 6px">Hola, ' + e(st.usuario.nombre) + "</h2>" +
        '<p class="sub">Ingresó como ' + e(st.usuario.rol) + '.</p><div class="fila" style="margin-top:22px"><a class="btn" href="#' + destino[0] + '">' + destino[1] + "</a></div></div>";
    } else if (L.modo === "crear") {
      tarjeta = '<form class="card" data-form="crear" novalidate><p class="ceja">Crear cuenta de artista</p><div style="height:14px"></div>' +
        '<div class="campo"><label for="c-nombre">Nombre completo</label><input class="in" id="c-nombre" required></div>' +
        '<div class="campo"><label for="c-correo">Correo electrónico</label><input class="in" id="c-correo" type="email" required></div>' +
        '<div class="campo"><label for="c-clave">Contraseña</label><input class="in" id="c-clave" type="password" required><span class="ayuda">Mínimo 8 caracteres.</span></div>' +
        (L.error ? '<span class="error" role="alert">' + e(L.error) + "</span>" : "") +
        '<div class="fila" style="margin-top:18px"><button class="btn" type="submit">CREAR CUENTA</button><button type="button" class="btn sec mini" data-accion="modo" data-valor="ingresar">Ya tengo cuenta</button></div></form>';
    } else {
      tarjeta = '<form class="card" data-form="ingresar" novalidate><p class="ceja">Ingresa a la plataforma</p>' +
        '<div class="seg" role="group" aria-label="Tipo de usuario">' + [["artista", "Artista"], ["juradx", "Juradx"], ["operador", "Institución / Operador"]].map(function (r) {
          return '<button type="button" data-accion="rol" data-valor="' + r[0] + '" class="' + (L.rol === r[0] ? "on" : "") + '" aria-pressed="' + (L.rol === r[0]) + '">' + r[1] + "</button>";
        }).join("") + "</div>" +
        '<div class="campo"><label for="l-correo">Correo electrónico</label><input class="in" id="l-correo" type="email" required></div>' +
        '<div class="campo"><label for="l-clave">Contraseña</label><input class="in" id="l-clave" type="password" required></div>' +
        (L.error ? '<span class="error" role="alert">' + e(L.error) + "</span>" : "") +
        '<div class="fila" style="margin-top:18px"><button class="btn" type="submit">INGRESAR</button>' +
        (L.rol === "artista" ? '<button type="button" class="btn sec mini" data-accion="modo" data-valor="crear">Crear cuenta de artista</button>' : "") + "</div>" +
        '<div class="demo">Cuentas de prueba (contraseña <b>demo1234</b>):<div class="chips">' +
        [["artista", "Artista"], ["juradx", "Juradx"], ["operador", "Operador"]].map(function (r) {
          return '<button type="button" class="chip" data-accion="demo" data-valor="' + r[0] + '">Entrar como ' + r[1].toLowerCase() + "</button>";
        }).join("") + "</div></div></form>";
    }
    return '<div class="hero"><div><span class="graf g1">FESTIVALES</span><br><span class="graf g2">HIP HOP</span><br><span class="mano">localidad Kennedy</span>' +
      '<p class="lead">Inscríbete a los festivales de hip hop de la localidad 8, consulta las reglas de cada convocatoria y sigue el estado de tu postulación en un solo lugar.</p></div>' + tarjeta + "</div>" +
      '<div class="tres">' +
      '<div class="card"><div class="ico">1</div><div><h3>Una inscripción por convocatoria</h3><p>El sistema verifica tu documento para que no quedes inscrito en dos localidades al tiempo.</p></div></div>' +
      '<div class="card"><div class="ico">✓</div><div><h3>Reglas claras</h3><p>Cada inscripción muestra su estado y, si queda inhabilitada, el motivo por escrito.</p></div></div>' +
      '<div class="card"><div class="ico">§</div><div><h3>Tus datos, protegidos</h3><p>Tu información se usa solo para la convocatoria y las estadísticas, según la Ley 1581 de 2012.</p></div></div></div>';
  }

  // ---------- vista: quiénes somos ----------
  function vQuienes() {
    var h = st.historico || { total: "–", ganadores: "–", porElemento: [], porEdicion: [] };
    return '<p class="ceja">Sección A</p><span class="graf">QUIÉNES SOMOS</span>' +
      '<div class="qgrid"><div class="video"><div class="play" aria-hidden="true"></div><span class="pie">Video institucional · lo entrega el colectivo</span></div>' +
      '<div class="qtexto"><h2 class="sec">La cultura hip hop de Kennedy, en un solo lugar</h2>' +
      "<p>Este espacio reúne a los artistas, jurados y operadores de los festivales de hip hop de la localidad. Aquí conoces cómo funcionan las convocatorias, te inscribes y sigues tu proceso.</p>" +
      "<p>Rap, break dance, DJ, freestyle, graffiti y más: cada elemento tiene su lugar y sus categorías.</p>" +
      '<p><span class="ejemplo">Texto de ejemplo · el colectivo entregará la descripción oficial</span></p></div></div>' +
      '<div class="cifras">' +
      '<div class="cifra"><div class="n">' + h.total + '</div><div class="l">participaciones registradas desde 2017' + (h.unicos ? ", de " + h.unicos + " participantes distintos" : "") + "</div></div>" +
      '<div class="cifra"><div class="n">' + h.ganadores + '</div><div class="l">artistas y agrupaciones ganadoras</div></div>' +
      '<div class="cifra"><div class="n">' + h.porElemento.length + '</div><div class="l">elementos y disciplinas con participación</div></div>' +
      '<div class="cifra"><div class="n">' + h.porEdicion.length + '</div><div class="l">ediciones con registro: ' + e(h.porEdicion.map(function (x) { return x[0]; }).join(", ")) + "</div></div></div>" +
      HHK.analitica.publico(st.historico) + '<p class="ceja" style="margin-top:38px">Antes de inscribirte</p><div class="guias">' +
      '<div class="card"><span class="tag">Guía</span><h3>¿Cómo funciona una convocatoria pública?</h3><p>Qué es un operador, quién decide y en qué fechas.</p></div>' +
      '<div class="card"><span class="tag">Reglas</span><h3>Categorías y requisitos</h3><p>Emergentes, mediana y larga trayectoria, leyendas: qué pide cada una.</p></div>' +
      '<div class="card"><span class="tag">Memoria</span><h3>Afiches históricos</h3><p>La circulación del hip hop en Kennedy, edición por edición.</p></div></div>';
  }

  // ---------- vista: registro ----------
  function resumenInsc(i) {
    var d = i.datos, docs = st.cat.documentos.filter(function (x) { return i.documentos[x.tipo]; });
    return '<div class="resumen">' +
      "<div>Nombre artístico<b>" + e(d.nombreArtistico) + "</b></div><div>Convocatoria<b>" + e(st.cat.convocatoria.nombre) + "</b></div>" +
      "<div>Elemento<b>" + e((d.elementos || []).join(", ")) + "</b></div><div>Categoría<b>" + e(d.categoria) + "</b></div>" +
      "<div>Fecha de envío<b>" + e(i.fecha) + "</b></div><div>Verificación de residencia<b>" + e({ pendiente: "En revisión", verificada: "Verificada", no_verificada: "El Consejo necesita revisar su soporte" }[(i.verificacion && i.verificacion.estado) || "pendiente"]) + "</b></div><div>Documentos cargados<b>" + (docs.length ? e(docs.map(function (x) { return x.nombre; }).join(", ")) : "Ninguno") + "</b></div></div>";
  }
  function vRegistro() {
    var cab = '<p class="ceja">Sección B</p><span class="graf">REGISTRO</span>';
    if (!st.usuario) return cab + '<div class="card" style="margin-top:24px;max-width:640px"><h2 class="sec" style="font-size:24px">Ingresa para registrarte</h2><p class="sub" style="margin:8px 0 18px">Necesitas una cuenta de artista para inscribirte a la convocatoria.</p><a class="btn" href="#inicio">IR A INGRESAR</a></div>';
    if (st.usuario.rol !== "artista") return cab + '<div class="card" style="margin-top:24px;max-width:640px"><p>El registro es para cuentas de artista. Con su cuenta puede revisar las inscripciones en el panel.</p><div style="height:14px"></div><a class="btn" href="#panel">IR AL PANEL</a></div>';
    var R = st.reg, i = R.insc, d = R.datos;

    // Inscripción ya enviada: se muestra el estado.
    if (i && i.estado !== "borrador" && !R.editar) {
      var textos = { inscrito: "Recibimos tu inscripción. El operador la está revisando.", habilitado: "Tu inscripción cumple los requisitos y pasa a evaluación.", inhabilitado: "Tu inscripción no cumple los requisitos de la convocatoria.", ganador: "¡Felicitaciones! Tu propuesta fue seleccionada." };
      return cab + '<div class="card" style="margin-top:24px"><div class="fila"><h2 class="sec" style="font-size:26px">Mi inscripción</h2><span class="estado ' + i.estado + '">' + e(i.estado) + "</span></div>" +
        '<p class="sub" style="margin-top:8px">' + textos[i.estado] + "</p>" +
        (i.estado === "inhabilitado" ? '<div class="alerta"><b>Motivo</b><div>' + e(i.motivo) + "</div></div>" : "") + resumenInsc(i) +
        (i.estado === "inhabilitado" ? '<div class="acciones"><span></span><button class="btn" data-accion="corregir">CORREGIR Y REENVIAR</button></div>' : "") + "</div>";
    }

    var pasos = '<div class="pasos">' + PASOS.map(function (p, n) {
      return '<button type="button" data-accion="paso" data-valor="' + n + '" class="' + (n === R.paso ? "on" : n < R.paso ? "hecho" : "") + '"' + (n === R.paso ? ' aria-current="step"' : "") + "><b>" + (n + 1) + "</b>" + p + "</button>";
    }).join("") + "</div>";

    var cuerpo = "";
    if (R.paso === 0) {
      cuerpo = '<div class="fgrid">' + campo("nombres", "Nombres", d.nombres) + campo("apellidos", "Apellidos", d.apellidos) + campo("nombreArtistico", "Nombre artístico", d.nombreArtistico) +
        selector("tipoId", "Tipo de identificación", st.cat.tiposId, d.tipoId) +
        '<div class="c2">' + campo("documento", "Número de documento", d.documento, { attrs: ' inputmode="numeric"', ayuda: "Para probar la alerta de duplicidad use 1000000001." }) +
        (R.duplicado ? '<div class="alerta" role="alert"><b>!</b><div><b>Este documento ya tiene una inscripción activa en ' + e(R.duplicado.localidad) + ".</b> Un artista no puede estar inscrito en dos localidades al mismo tiempo. Si cree que es un error, escriba al operador.</div></div>" : "") + "</div>" +
        campo("edad", "Edad", d.edad, { tipo: "number", attrs: ' min="6" max="99"' }) + campo("nacionalidad", "Nacionalidad", d.nacionalidad || "Colombiana") +
        selector("discapacidad", "Discapacidad", st.cat.discapacidades, d.discapacidad || "Ninguna") +
        chips("genero", "Identidad de género", st.cat.generos, d.genero, false, "c3") +
        chips("enfoque", "Enfoque diferencial (opcional)", st.cat.enfoques, d.enfoque || "Ninguno", false, "c3") + "</div>";
    } else if (R.paso === 1) {
      var enK = (d.localidad || "Kennedy") === "Kennedy";
      cuerpo = '<div class="fgrid">' + campo("direccion", "Dirección de residencia", d.direccion, { clase: "c2" }) + campo("barrio", "Barrio", d.barrio) +
        selector("localidad", "Localidad", st.cat.localidades, d.localidad || "Kennedy") +
        (enK ? selector("upz", "UPZ de Kennedy", st.cat.upzKennedy, d.upz) : campo("upz", "UPZ", d.upz, { opcional: true })) +
        '<div class="c3"><p class="ceja" style="margin-top:6px">Soporte de residencia</p></div>' +
        selector("certEmisor", "Quién expide el soporte", st.cat.emisoresResidencia, d.certEmisor) +
        campo("certFecha", "Fecha de expedición", d.certFecha, { tipo: "date", attrs: ' max="' + new Date().toISOString().slice(0, 10) + '"' }) + "</div>" +
        '<p class="ayuda" style="margin-top:14px">El Consejo usa la UPZ y el soporte para verificar que vive en la localidad. El archivo del certificado o de la declaración lo cargas en el paso 5.</p>';
    } else if (R.paso === 2) {
      cuerpo = '<div class="fgrid">' + chips("elementos", "Elemento hip hop (puedes marcar varios)", st.cat.elementos, d.elementos, true, "c3") +
        selector("categoria", "Categoría a la que te postulas", st.cat.categorias, d.categoria) +
        campo("integrantes", "Integrantes del equipo", d.integrantes || 1, { tipo: "number", attrs: ' min="1" max="50"' }) +
        campo("redes", "Enlace a redes o plataforma", d.redes, { opcional: true }) + "</div>";
    } else if (R.paso === 3) {
      var anios = d.anioInicio ? new Date().getFullYear() - Number(d.anioInicio) : null;
      cuerpo = '<div class="fgrid">' + campo("anioInicio", "Año en que empezó a presentarse", d.anioInicio, { tipo: "number", attrs: ' min="1970" max="' + new Date().getFullYear() + '"', ayuda: anios != null && anios >= 0 ? "Trayectoria: " + anios + " años." : "" }) +
        campo("soporte", "Enlace de soporte de trayectoria", d.soporte, { opcional: true, clase: "c2" }) +
        campo("alcance", "Alcance digital: seguidores en su red principal", d.alcance, { tipo: "number", opcional: true, attrs: ' min="0"' }) +
        '<div class="campo c3"><label for="f-trayectoria">Resumen de trayectoria (opcional)</label><textarea class="in" id="f-trayectoria" data-campo="trayectoria">' + e(d.trayectoria) + "</textarea></div></div>";
    } else {
      var docs = (i && i.documentos) || {};
      cuerpo = '<div class="docs">' + st.cat.documentos.map(function (x) {
        var c = docs[x.tipo];
        return '<div class="doc"><div><h3 style="font-size:16px">' + e(x.nombre) + (x.obligatorio ? "" : ' <span class="sub">(opcional)</span>') + "</h3>" +
          (c ? '<span class="hecho">Cargado: ' + e(c.nombre) + " · " + peso(c.tamano) + "</span>" : '<span class="ayuda">PDF, JPG o PNG. Máximo ' + HHK.config.DOC_TAMANO_MAX_MB + " MB.</span>") +
          (R.errores["doc-" + x.tipo] ? '<span class="error">' + e(R.errores["doc-" + x.tipo]) + "</span>" : "") + "</div>" +
          '<input type="file" id="doc-' + x.tipo + '" data-doc="' + x.tipo + '" accept=".pdf,.jpg,.jpeg,.png" aria-label="Cargar ' + e(x.nombre) + '"></div>';
      }).join("") + "</div>" +
        (Number(d.edad) < 18 ? '<label class="check" for="f-autorizacionRepresentante"><input type="checkbox" id="f-autorizacionRepresentante" data-campo="autorizacionRepresentante"' + (d.autorizacionRepresentante ? " checked" : "") + "><span>Soy menor de 18 años y cuento con la autorización de mi madre, padre o representante legal para inscribirme y para el tratamiento de mis datos.</span></label>" +
          (R.errores.autorizacionRepresentante ? '<span class="error">' + e(R.errores.autorizacionRepresentante) + "</span>" : "") : "") +
        '<label class="check" for="f-consentimiento"><input type="checkbox" id="f-consentimiento" data-campo="consentimiento"' + (d.consentimiento ? " checked" : "") + "><span>Autorizo el tratamiento de mis datos personales para esta convocatoria y para estadísticas anónimas, conforme a la Ley 1581 de 2012.</span></label>" +
        (R.errores.consentimiento ? '<span class="error">' + e(R.errores.consentimiento) + "</span>" : "");
    }

    var lado = '<div class="lado"><div class="card"><h3>¿Por qué pedimos estos datos?</h3><p style="margin-top:8px">Con ellos el colectivo sabe quién participa y puede priorizar a grupos con menos acceso.</p>' +
      "<ul><li>El documento evita inscripciones duplicadas.</li><li>Edad, género y enfoque diferencial alimentan las estadísticas, sin mostrar tu nombre.</li><li>La UPZ y el soporte de residencia permiten al Consejo verificar que vives en la localidad.</li><li>Puedes corregir tu información antes de enviarla.</li></ul></div>" +
      '<div class="card"><h3>Convocatoria</h3><p style="margin-top:8px;color:var(--blanco)">' + e(st.cat.convocatoria.nombre) + '</p><p>Tu avance se guarda al pasar de un paso a otro.</p></div></div>';

    return cab + pasos + '<div class="rgrid"><form class="card" data-form="registro" novalidate>' + cuerpo +
      '<div class="acciones">' + (R.paso > 0 ? '<button type="button" class="btn sec" data-accion="atras">VOLVER</button>' : "<span></span>") +
      '<button class="btn" type="submit">' + (R.paso === PASOS.length - 1 ? "ENVIAR INSCRIPCIÓN" : "GUARDAR Y CONTINUAR") + "</button></div></form>" + lado + "</div>";
  }

  function recoger() {
    document.querySelectorAll("[data-form=registro] [data-campo]").forEach(function (el) {
      if (el.tagName === "BUTTON") return;
      st.reg.datos[el.getAttribute("data-campo")] = el.type === "checkbox" ? el.checked : el.value.trim();
    });
  }
  function validarPaso(n) {
    var d = st.reg.datos, er = {};
    function req(k, msg) { if (!d[k] || (Array.isArray(d[k]) && !d[k].length)) er[k] = msg || "Complete este campo."; }
    if (n === 0) {
      req("nombres"); req("apellidos"); req("nombreArtistico"); req("tipoId", "Seleccione una opción."); req("genero", "Seleccione una opción.");
      d.documento = String(d.documento || "").replace(/\D/g, "");
      if (!/^\d{5,12}$/.test(d.documento)) er.documento = "Escriba solo números (entre 5 y 12 dígitos).";
      if (!(Number(d.edad) >= 6 && Number(d.edad) <= 99)) er.edad = "Escriba una edad entre 6 y 99.";
    } else if (n === 1) {
      req("direccion"); req("barrio"); req("localidad", "Seleccione una opción.");
      if ((d.localidad || "Kennedy") === "Kennedy") req("upz", "Seleccione la UPZ de Kennedy.");
      req("certEmisor", "Seleccione una opción."); req("certFecha", "Escriba la fecha de expedición.");
      if (d.certFecha && d.certFecha > new Date().toISOString().slice(0, 10)) er.certFecha = "La fecha no puede ser futura.";
    } else if (n === 2) { req("elementos", "Marque al menos un elemento."); req("categoria", "Seleccione una opción.");
    } else if (n === 3) {
      var a = Number(d.anioInicio); if (!(a >= 1970 && a <= new Date().getFullYear())) er.anioInicio = "Escriba un año entre 1970 y " + new Date().getFullYear() + ".";
      if (d.alcance !== "" && d.alcance != null && !(Number(d.alcance) >= 0)) er.alcance = "Escriba un número igual o mayor que 0.";
    } else {
      var docs = (st.reg.insc && st.reg.insc.documentos) || {};
      st.cat.documentos.forEach(function (x) { if (x.obligatorio && !docs[x.tipo]) er["doc-" + x.tipo] = "Cargue este documento."; });
      if (Number(d.edad) < 18 && !d.autorizacionRepresentante) er.autorizacionRepresentante = "Una persona menor de edad necesita la autorización de su representante legal.";
      if (!d.consentimiento) er.consentimiento = "Debe autorizar el tratamiento de datos para enviar la inscripción.";
    }
    st.reg.errores = er;
    return !Object.keys(er).length;
  }
  function enviarPaso() {
    var R = st.reg; recoger(); R.duplicado = null;
    if (!validarPaso(R.paso)) return pintar(true);
    var p = Promise.resolve();
    if (R.paso === 0) p = api.verificarDocumento(R.datos.documento, st.usuario.id).then(function (r) { if (r.duplicado) { R.duplicado = r; throw new Error("duplicado"); } });
    p.then(function () { return api.guardarBorrador(st.usuario.id, R.datos); })
      .then(function (i) {
        R.insc = i;
        if (R.paso < PASOS.length - 1) { R.paso++; return pintar(); }
        // Último paso: se valida todo y se envía.
        for (var n = 0; n < PASOS.length; n++) if (!validarPaso(n)) { R.paso = n; return pintar(true); }
        return api.enviarInscripcion(st.usuario.id).then(function (x) {
          R.insc = x; R.editar = false; R.paso = 0;
          st.aviso = { tipo: "ok", texto: "Inscripción enviada. Aquí puedes seguir su estado." }; pintar();
        });
      })
      .catch(function (err) { if (err.message !== "duplicado") st.aviso = { tipo: "error", texto: err.message }; pintar(true); });
  }
  function cargarDoc(input) {
    var f = input.files[0], tipo = input.getAttribute("data-doc"), R = st.reg; if (!f) return;
    recoger(); delete R.errores["doc-" + tipo];
    if (HHK.config.DOC_TIPOS.indexOf(f.type) < 0) R.errores["doc-" + tipo] = "El archivo debe ser PDF, JPG o PNG.";
    else if (f.size > HHK.config.DOC_TAMANO_MAX_MB * 1048576) R.errores["doc-" + tipo] = "El archivo pesa " + peso(f.size) + ". El máximo es " + HHK.config.DOC_TAMANO_MAX_MB + " MB.";
    if (R.errores["doc-" + tipo]) return pintar();
    api.guardarBorrador(st.usuario.id, R.datos).then(function () { return api.subirDocumento(st.usuario.id, tipo, f); })
      .then(function () { return api.miInscripcion(st.usuario.id); })
      .then(function (i) { R.insc = i; pintar(); })
      .catch(function (err) { R.errores["doc-" + tipo] = err.message; pintar(); });
  }

  // ---------- vista: audiovisual ----------
  function vAudiovisual() {
    var filtros = ["Todos"].concat(st.videos.map(function (v) { return v.elemento; }).filter(function (x, n, a) { return a.indexOf(x) === n; }));
    var lista = st.videos.filter(function (v) { return st.filtro === "Todos" || v.elemento === st.filtro; });
    return '<p class="ceja">Sección C</p><span class="graf">AUDIOVISUAL</span>' +
      '<div class="chips" style="margin-top:26px" role="group" aria-label="Filtrar por elemento">' + filtros.map(function (f) {
        return '<button class="chip' + (st.filtro === f ? " on" : "") + '" aria-pressed="' + (st.filtro === f) + '" data-accion="filtro" data-valor="' + e(f) + '">' + e(f) + "</button>";
      }).join("") + "</div>" +
      '<div class="vgrid">' + lista.map(function (v) {
        return '<div class="vcard"><div class="mini-v" style="background:' + v.color + '"><div class="play" aria-hidden="true"></div><span class="dur">' + e(v.dur) + '</span></div><div class="vcuerpo"><span class="tag">' + e(v.elemento) + "</span><h3>" + e(v.titulo) + "</h3><p>" + e(v.detalle) + "</p></div></div>";
      }).join("") + "</div>" +
      '<p style="margin-top:22px"><span class="ejemplo">Videos de ejemplo · el colectivo entregará el material audiovisual</span></p>';
  }

  // ---------- vista: panel ----------
  function vPanel() {
    if (!st.usuario || st.usuario.rol === "artista") return '<div class="card" style="max-width:640px"><p>El panel es para cuentas de juradx y de institución u operador.</p><div style="height:14px"></div><a class="btn" href="#inicio">IR A INGRESAR</a></div>';
    var esOp = st.usuario.rol === "operador";
    // Operador: la tabla muestra lo mismo que los gráficos (filtros de js/analitica.js).
    var L = esOp ? HHK.analitica.filtrar(st.lista) : st.lista.filter(function (i) { return i.estado === "habilitado" || i.estado === "ganador"; });

    var LV = esOp && !st.verTodas ? L.slice(0, 15) : L;
    var filas = LV.map(function (i) {
      var d = i.datos, acc = "", ver = (i.verificacion && i.verificacion.estado) || "pendiente";
      if (esOp) {
        if (st.motivoDe === i.id) {
          acc = '<div class="motivo"><label for="motivo-' + i.id + '">Motivo de la inhabilitación</label><textarea class="in" id="motivo-' + i.id + '" style="min-height:70px"></textarea>' +
            (st.errorPanel ? '<span class="error" role="alert">' + e(st.errorPanel) + "</span>" : "") +
            '<div class="acc"><button class="btn mini" data-accion="confirmar-inh" data-id="' + i.id + '">Guardar motivo</button><button class="btn sec mini" data-accion="cancelar-inh">Cancelar</button></div></div>';
        } else {
          acc = '<div class="acc">' + (i.estado !== "habilitado" ? '<button class="btn sec mini" data-accion="estado" data-id="' + i.id + '" data-valor="habilitado">Habilitar</button>' : "") +
            (i.estado !== "inhabilitado" ? '<button class="btn sec mini" data-accion="abrir-inh" data-id="' + i.id + '">Inhabilitar</button>' : "") +
            (i.estado === "habilitado" ? '<button class="btn mini" data-accion="estado" data-id="' + i.id + '" data-valor="ganador">Marcar ganador</button>' : "") + "</div>" +
            '<div class="res-acc">' + ["verificada", "no_verificada", "pendiente"].filter(function (r) { return r !== ver; }).map(function (r) {
              return '<button class="btn sec mini" data-accion="residencia" data-id="' + i.id + '" data-valor="' + r + '">' + { verificada: "Residencia verificada", no_verificada: "No verificada", pendiente: "Volver a pendiente" }[r] + "</button>";
            }).join("") + "</div>";
        }
      }
      var nDocs = Object.keys(i.documentos || {}).length;
      return "<tr><td><b>" + e(d.nombreArtistico) + "</b>" + (esOp ? '<br><span class="sub">' + e(d.nombres + " " + d.apellidos) + "</span>" : "") + "</td>" +
        (esOp ? "<td>" + e(d.documento) + "</td>" : "") +
        "<td>" + e((d.elementos || []).join(", ")) + "</td><td>" + e(d.categoria) + "</td>" +
        '<td><span class="estado ' + i.estado + '">' + e(i.estado) + "</span>" + (i.motivo ? '<br><span class="sub">' + e(i.motivo) + "</span>" : "") + "</td>" +
        (esOp ? '<td><span class="estado res-' + ver + '">' + { pendiente: "Pendiente", verificada: "Verificada", no_verificada: "No verificada" }[ver] + '</span><br><span class="sub">' + e(d.localidad || "Sin dato") + (d.upz ? " · " + e(d.upz) : "") + "</span></td><td>" + nDocs + " de " + st.cat.documentos.length + "</td><td>" + acc + "</td>" : "") + "</tr>";
    }).join("");

    var html = esOp ? '<div class="an-cab"><span class="graf">TABLERO</span><span class="mano an-mano">del operador</span></div><p class="ceja">' + e(st.cat.convocatoria.nombre) + "</p>"
      : '<p class="ceja">Panel de juradx</p><h2 class="sec">' + e(st.cat.convocatoria.nombre) + "</h2>";
    if (esOp) html += HHK.analitica.panel(st.lista, st.historico, st.cat);
    if (!esOp || HHK.analitica.pestana() === "revision") {
      html += '<div class="card" style="margin-top:22px"><div class="fila"><h3>' + (esOp ? "Inscripciones (" + L.length + " de " + st.lista.length + ")" : "Propuestas habilitadas") + "</h3>" +
        (esOp ? '<button class="btn sec mini" data-accion="csv">Copiar tabla en CSV</button>' : "") + "</div>" +
        (st.csv ? '<label for="csv" style="margin-top:12px">Datos en CSV (seleccione y copie)</label><textarea class="in" id="csv" readonly style="min-height:110px;font-size:12px">' + e(st.csv) + "</textarea>" : "") +
        (L.length ? '<div class="tabla-x"><table class="t"><thead><tr><th>Artista</th>' + (esOp ? "<th>Documento</th>" : "") + "<th>Elemento</th><th>Categoría</th><th>Estado</th>" + (esOp ? "<th>Residencia</th><th>Documentos</th><th>Acciones</th>" : "") + "</tr></thead><tbody>" + filas + "</tbody></table></div>" + (esOp && L.length > 15 ? '<p style="margin-top:12px"><button class="btn sec mini" data-accion="vertodas">' + (st.verTodas ? "Mostrar solo las primeras 15" : "Mostrar las " + L.length) + "</button></p>" : "")
          : '<p class="vacio">Todavía no hay inscripciones para mostrar.</p>') + "</div>";
    }
    return html;
  }
  function hacerCsv() {
    var filas = [["nombre_artistico", "documento", "edad", "genero", "elementos", "categoria", "localidad", "estado", "motivo", "fecha"]];
    HHK.analitica.filtrar(st.lista).forEach(function (i) { var d = i.datos; filas.push([d.nombreArtistico, d.documento, d.edad, d.genero, (d.elementos || []).join(" / "), d.categoria, d.localidad, i.estado, i.motivo, i.fecha]); });
    return filas.map(function (f) { return f.map(function (c) { return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
  }

  // ---------- pintar ----------
  function pintar(mantenerAviso) {
    cabecera();
    var v = { inicio: vInicio, quienes: vQuienes, registro: vRegistro, audiovisual: vAudiovisual, panel: vPanel }[st.vista]();
    $("#vista").innerHTML = avisoHtml() + v;
    if (mantenerAviso !== true) st.aviso = null;
    var primerError = document.querySelector("#vista .in.err");
    if (primerError) primerError.focus();
  }

  // ---------- eventos ----------
  HHK.analitica.enlazar(function () { pintar(true); });
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-accion]"); if (!b) return;
    var a = b.getAttribute("data-accion"), val = b.getAttribute("data-valor"), id = b.getAttribute("data-id");
    if (a === "rol") { st.login.rol = val; st.login.error = ""; pintar(); }
    else if (a === "modo") { st.login.modo = val; st.login.error = ""; pintar(); }
    else if (a === "demo") { entrar(val === "operador" ? "operador@demo.co" : val + "@demo.co", "demo1234", val); }
    else if (a === "salir") { api.salir().then(function () { st.usuario = null; st.reg = { paso: 0, datos: {}, insc: null, errores: {}, duplicado: null, editar: false }; ir("inicio"); }); }
    else if (a === "chip") {
      recoger(); var k = b.getAttribute("data-campo");
      if (b.getAttribute("data-multi")) { var arr = st.reg.datos[k] || []; var p = arr.indexOf(val); if (p >= 0) arr.splice(p, 1); else arr.push(val); st.reg.datos[k] = arr; }
      else st.reg.datos[k] = val;
      delete st.reg.errores[k]; pintar();
    }
    else if (a === "paso") { recoger(); var n = Number(val); if (n < st.reg.paso) { st.reg.paso = n; st.reg.errores = {}; pintar(); } }
    else if (a === "atras") { recoger(); st.reg.paso--; st.reg.errores = {}; pintar(); }
    else if (a === "corregir") { st.reg.editar = true; st.reg.paso = 0; pintar(); }
    else if (a === "filtro") { st.filtro = val; pintar(); }
    else if (a === "abrir-inh") { st.motivoDe = id; st.errorPanel = ""; pintar(); var t = $("#motivo-" + id); if (t) t.focus(); }
    else if (a === "cancelar-inh") { st.motivoDe = null; pintar(); }
    else if (a === "confirmar-inh") { cambiar(id, "inhabilitado", $("#motivo-" + id).value); }
    else if (a === "vertodas") { st.verTodas = !st.verTodas; var y = window.scrollY; pintar(); window.scrollTo(0, y); }
    else if (a === "estado") { cambiar(id, val, ""); }
    else if (a === "residencia") {
      api.verificarResidencia(id, val, "").then(function () { return api.listarInscripciones(); })
        .then(function (l) { st.lista = l; pintar(); }).catch(function (err) { st.errorPanel = err.message; pintar(); });
    }
    else if (a === "csv") {
      st.csv = hacerCsv(); pintar();
      try { navigator.clipboard.writeText(st.csv).then(function () { st.aviso = { tipo: "ok", texto: "Tabla copiada al portapapeles." }; pintar(); }, function () { var t = $("#csv"); if (t) t.select(); }); } catch (x) { var t2 = $("#csv"); if (t2) t2.select(); }
    }
    else if (a === "reiniciar") { HHK.analitica.reiniciar(); api.reiniciar().then(function () { st.usuario = null; st.reg = { paso: 0, datos: {}, insc: null, errores: {}, duplicado: null, editar: false }; st.aviso = { tipo: "ok", texto: "Se restauraron los datos de prueba." }; ir("inicio"); }); }
  });
  function cambiar(id, estado, motivo) {
    api.cambiarEstado(id, estado, motivo).then(function () { return api.listarInscripciones(); })
      .then(function (l) { st.lista = l; st.motivoDe = null; st.errorPanel = ""; pintar(); })
      .catch(function (err) { st.errorPanel = err.message; pintar(); var t = $("#motivo-" + id); if (t) t.focus(); });
  }
  function entrar(correo, clave, rol) {
    api.ingresar(correo, clave, rol).then(function (u) {
      st.usuario = u; st.login.error = "";
      ir(u.rol === "artista" ? "registro" : "panel");
    }).catch(function (err) { st.login.error = err.message; pintar(); });
  }
  document.addEventListener("submit", function (ev) {
    var f = ev.target.getAttribute("data-form"); if (!f) return;
    ev.preventDefault();
    if (f === "ingresar") {
      var c = $("#l-correo").value, k = $("#l-clave").value;
      if (!c || !k) { st.login.error = "Escriba su correo y su contraseña."; return pintar(); }
      entrar(c, k, st.login.rol);
    } else if (f === "crear") {
      var nom = $("#c-nombre").value.trim(), co = $("#c-correo").value.trim(), cl = $("#c-clave").value;
      if (!nom || !/^\S+@\S+\.\S+$/.test(co)) { st.login.error = "Escriba su nombre y un correo válido."; return pintar(); }
      if (cl.length < 8) { st.login.error = "La contraseña debe tener al menos 8 caracteres."; return pintar(); }
      api.crearCuenta(nom, co, cl).then(function (u) { st.usuario = u; st.login = { rol: "artista", modo: "ingresar", error: "" }; ir("registro"); })
        .catch(function (err) { st.login.error = err.message; pintar(); });
    } else if (f === "registro") enviarPaso();
  });
  document.addEventListener("change", function (ev) {
    if (ev.target.matches("[data-doc]")) cargarDoc(ev.target);
    else if (ev.target.id === "f-localidad") { recoger(); st.reg.datos.upz = ""; pintar(); } // la UPZ cambia de lista cerrada a texto
    else if (ev.target.id === "f-consentimiento" && st.reg.errores.consentimiento) { recoger(); delete st.reg.errores.consentimiento; pintar(); }
  });
  window.addEventListener("hashchange", cargarVista);

  // ---------- arranque ----------
  var av = $("#aviso");
  if (HHK.config.AVISO) av.textContent = HHK.config.AVISO; else av.hidden = true;
  Promise.all([api.catalogos(), api.sesion()]).then(function (r) { st.cat = r[0]; st.usuario = r[1]; return cargarVista(); })
    .catch(function (err) { $("#vista").innerHTML = '<div class="alerta" role="alert"><b>!</b><div>No se pudieron cargar los datos: ' + e(err.message) + "</div></div>"; });
})();
