/* ==========================================================================
   EXCEL DE INSCRIPCIONES · módulo independiente (solo para el operador)
   --------------------------------------------------------------------------
   Qué hace:
     1. Lee las inscripciones que registra la página (HHK.api.listarInscripciones).
     2. Las muestra en una tabla, que se actualiza sola cuando llega una nueva
        inscripción o cambia un estado.
     3. Permite descargarlas como Excel (.xlsx) o CSV, una hoja con todo el registro.

   No modifica app.js ni el adaptador: solo LEE por HHK.api, igual que el panel.
   Funciona con el modo local y con el modo REST sin cambios.
   Es un solo archivo: no depende de ningún otro módulo. Para generar el .xlsx usa la librería
   SheetJS, que se carga sola (primero js/vendor/xlsx.full.min.js y, si no está, desde internet).
   ========================================================================== */
window.HHK = window.HHK || {};

HHK.excelInscripciones = (function () {
  var COLUMNAS = [
    ["Fecha", function (i) { return i.fecha; }],
    ["Estado", function (i) { return i.estado; }],
    ["Motivo", function (i) { return i.motivo; }],
    ["Nombre artístico", function (i, d) { return d.nombreArtistico; }],
    ["Nombres", function (i, d) { return d.nombres; }],
    ["Apellidos", function (i, d) { return d.apellidos; }],
    ["Tipo de identificación", function (i, d) { return d.tipoId; }],
    ["Documento", function (i, d) { return d.documento; }],
    ["Edad", function (i, d) { return d.edad === "" || d.edad == null ? "" : Number(d.edad); }],
    ["Género", function (i, d) { return d.genero; }],
    ["Enfoque diferencial", function (i, d) { return d.enfoque; }],
    ["Discapacidad", function (i, d) { return d.discapacidad; }],
    ["Localidad", function (i, d) { return d.localidad || i.localidad; }],
    ["Barrio", function (i, d) { return d.barrio; }],
    ["UPZ", function (i, d) { return d.upz; }],
    ["Verificación de residencia", function (i) { return { pendiente: "Pendiente", verificada: "Verificada", no_verificada: "No verificada" }[(i.verificacion && i.verificacion.estado) || "pendiente"]; }],
    ["Soporte de residencia: quién lo expide", function (i, d) { return d.certEmisor; }],
    ["Soporte de residencia: fecha", function (i, d) { return d.certFecha; }],
    ["Elementos", function (i, d) { return (d.elementos || []).join(" / "); }],
    ["Categoría", function (i, d) { return d.categoria; }],
    ["Integrantes", function (i, d) { return d.integrantes; }],
    ["Año de inicio", function (i, d) { return d.anioInicio; }],
    ["Alcance digital (seguidores)", function (i, d) { return d.alcance; }],
    ["Enlace del show en vivo", function (i, d) { return d.showEnVivo; }],
    ["Lista de verificación", function (i) { return HHK.requisitos ? HHK.requisitos.evaluar(i).nombre : ""; }],
    ["Revisada por", function (i) { return i.revision ? i.revision.por + " (" + i.revision.fecha + ")" : ""; }],
    ["Documentos cargados", function (i) { return Object.keys(i.documentos || {}).join(", "); }]
  ];

  var raiz = null, filas = [], firma = "", mensaje = "", busqueda = "";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Convierte las inscripciones en una matriz: primera fila = encabezados.
  function aMatriz(lista) {
    var m = [COLUMNAS.map(function (c) { return c[0]; })];
    lista.forEach(function (i) {
      var d = i.datos || {};
      m.push(COLUMNAS.map(function (c) { var v = c[1](i, d); return v == null ? "" : v; }));
    });
    return m;
  }
  function nombreArchivo(ext) { return "inscripciones-hip-hop-kennedy-" + new Date().toISOString().slice(0, 10) + "." + ext; }
  function descargar(blob, nombre) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  // ---------- carga de la librería SheetJS (solo cuando se pide el .xlsx) ----------
  var RUTA_LOCAL = "js/vendor/xlsx.full.min.js";
  var RUTA_CDN = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
  function cargarScript(src) {
    return new Promise(function (ok, no) {
      var t = document.createElement("script");
      t.src = src; t.onload = ok; t.onerror = function () { no(new Error("x")); };
      document.head.appendChild(t);
    });
  }
  function cargarLibreria() {
    if (window.XLSX) return Promise.resolve();
    return cargarScript(RUTA_LOCAL).catch(function () { return cargarScript(RUTA_CDN); }).then(function () {
      if (!window.XLSX) throw new Error("x");
    }).catch(function () {
      throw new Error("No se pudo cargar la librería de Excel (revise su conexión). Use «Descargar CSV», que se abre igual en Excel.");
    });
  }

  function descargarXlsx() {
    return cargarLibreria().then(function () {
      var ws = XLSX.utils.aoa_to_sheet(aMatriz(filas)); // los textos quedan como texto (no se pierden ceros del documento)
      ws["!cols"] = COLUMNAS.map(function (c) { return { wch: Math.max(12, c[0].length + 2) }; });
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Inscripciones");
      var bin = XLSX.write(wb, { bookType: "xlsx", type: "array" });
      descargar(new Blob([bin], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), nombreArchivo("xlsx"));
    });
  }
  // Versión para compartir o para Power BI: sin nombres, documento, dirección, barrio, enfoque ni discapacidad.
  function descargarAnonimo() {
    return descargarCsv(HHK.analitica.matrizAnonima(filas), "inscripciones-anonimas-hip-hop-kennedy-" + new Date().toISOString().slice(0, 10) + ".csv");
  }
  function descargarCsv(matriz, nombre) {
    var texto = (matriz && matriz.map ? matriz : aMatriz(filas)).map(function (f) {
      return f.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(";");
    }).join("\r\n");
    // BOM + separador ";" para que Excel en español abra bien tildes y columnas.
    descargar(new Blob(["﻿" + texto], { type: "text/csv;charset=utf-8" }), nombre || nombreArchivo("csv"));
    return Promise.resolve();
  }

  function visibles() {
    var q = busqueda.trim().toLowerCase();
    var m = aMatriz(filas), cab = m[0], datos = m.slice(1);
    if (q) datos = datos.filter(function (f) { return f.some(function (c) { return String(c).toLowerCase().indexOf(q) >= 0; }); });
    return { cab: cab, datos: datos };
  }

  function pintar() {
    if (!raiz) return;
    var foco = document.activeElement && document.activeElement.id === "xi-buscar";
    var v = visibles();
    raiz.innerHTML = '<div class="card" style="margin-top:22px"><p class="ceja">Registro en Excel</p>' +
      '<div class="fila"><h2 class="sec" style="font-size:24px">Inscripciones registradas (' + filas.length + ")</h2>" +
      '<div class="acc"><button type="button" class="btn mini" data-xi="xlsx"' + (filas.length ? "" : " disabled") + '>Descargar Excel (.xlsx)</button>' +
      '<button type="button" class="btn sec mini" data-xi="csv"' + (filas.length ? "" : " disabled") + '>Descargar CSV</button>' +
      '<button type="button" class="btn sec mini" data-xi="anonimo"' + (filas.length ? "" : " disabled") + ' title="Sin nombres, documentos ni direcciones">Descargar anónimo (CSV)</button></div></div>' +
      '<p class="sub" style="margin-top:6px">Cada inscripción nueva aparece aquí al instante. El archivo completo trae datos personales: úsalo solo en el Consejo. Para compartir o para Power BI, descarga la versión anónima.</p>' +
      (mensaje ? '<div class="alerta" role="alert"><b>!</b><div>' + esc(mensaje) + "</div></div>" : "") +
      (filas.length
        ? '<div class="campo" style="margin-top:14px;max-width:360px"><label for="xi-buscar">Buscar</label><input class="in" id="xi-buscar" type="search" value="' + esc(busqueda) + '" autocomplete="off"></div>' +
          '<details style="margin-top:12px"><summary style="cursor:pointer;color:var(--celeste)">Ver vista previa de la tabla completa</summary><div class="tabla-x"><table class="t" style="min-width:1400px"><thead><tr>' + v.cab.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
          v.datos.map(function (f) { return "<tr>" + f.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div></details>"
        : '<p class="vacio">Todavía no hay inscripciones enviadas.</p>') + "</div>";
    if (foco) { var b = document.getElementById("xi-buscar"); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } }
  }

  // Revisa quién ingresó y qué inscripciones hay; solo repinta si algo cambió.
  function actualizar() {
    HHK.api.sesion().then(function (u) {
      // Solo el operador, y solo dentro de su panel.
      if (!u || u.rol !== "operador" || location.hash !== "#panel") { filas = []; firma = ""; if (raiz) raiz.innerHTML = ""; return; }
      return HHK.api.listarInscripciones().then(function (lista) {
        var f = JSON.stringify(lista);
        if (f === firma && raiz.innerHTML) return;
        firma = f; filas = lista; pintar();
      });
    }).catch(function () { /* si falla la consulta, no se interrumpe la página */ });
  }

  function montar() {
    raiz = document.getElementById("excel-inscripciones");
    if (!raiz) {
      raiz = document.createElement("section");
      raiz.id = "excel-inscripciones"; raiz.className = "wrap"; raiz.style.paddingBlock = "0 24px";
      var pie = document.querySelector("footer");
      if (pie && pie.parentNode) pie.parentNode.insertBefore(raiz, pie); else document.body.appendChild(raiz);
    }
    raiz.addEventListener("input", function (ev) { if (ev.target.id === "xi-buscar") { busqueda = ev.target.value; pintar(); } });
    raiz.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-xi]"); if (!b) return;
      mensaje = "";
      ({ xlsx: descargarXlsx, anonimo: descargarAnonimo }[b.getAttribute("data-xi")] || descargarCsv)().catch(function (err) { mensaje = err.message; pintar(); });
    });
    // Se revisa al navegar, tras cualquier clic/envío en la página y cada 3 s (por si otro usuario registra algo).
    window.addEventListener("hashchange", function () { setTimeout(actualizar, 150); });
    document.addEventListener("click", function () { setTimeout(actualizar, 400); });
    document.addEventListener("submit", function () { setTimeout(actualizar, 600); });
    setInterval(actualizar, 3000);
    actualizar();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();

  return { actualizar: actualizar };
})();
