/* ==========================================================================
   ANALÍTICA DEL OPERADOR · tablero gráfico del panel del operador (y gráficos agregados de «Quiénes somos»)
   --------------------------------------------------------------------------
   Para qué sirve (objetivos del proyecto de analítica):
     OE2  Caracterizar a los participantes (pestañas Perfil, Territorio e Histórico).
     OE3  Verificar la residencia en Kennedy (pestaña Revisión: indicios, casos y listado anonimizado).
     OE1  Calidad de los datos (pestaña Calidad de datos).
     OE4  Tablero para el Consejo Local de Cultura (todo el panel; las cifras públicas salen de publico()).

   Cómo se conecta: app.js llama a HHK.analitica.panel(...), filtrar(...), pestana() y publico(...).
   Solo LEE los datos: el único cambio que se hace desde el panel (verificar residencia, habilitar…)
   lo sigue haciendo app.js por HHK.api. No depende de librerías: gráficos SVG/HTML, abre con doble clic.

   Privacidad: los «indicios» de residencia NO son acusaciones; sirven para que la entidad competente verifique.
   Los listados descargables desde aquí van anonimizados (código P001… sin nombre, documento ni dirección).
   ========================================================================== */
window.HHK = window.HHK || {};

HHK.analitica = (function () {
  // ---------- configuración ----------
  var DIAS_ALERTA = 3;          // una inscripción «Por revisar» más de estos días genera aviso
  var VIGENCIA_CERT_DIAS = 180; // soporte de residencia más viejo que esto se marca para revisar (valor de ejemplo: acordar con el Consejo)
  var MIN_GRUPO = 5;            // en cifras públicas, los grupos con menos de esto se agrupan (privacidad)
  var RANGOS = ["6 a 11 años", "12 a 17 años", "18 a 28 años", "29 años o más"];
  var TRAYECTORIA = ["Menos de 2 años", "2 a 4 años", "5 a 9 años", "10 a 19 años", "20 años o más"];
  var ALCANCE = ["Sin dato", "Menos de 1.000", "1.000 a 4.999", "5.000 o más"];
  var MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  // Orden de apilado de los estados (también es el orden validado de los colores).
  var ESTADOS = ["inscrito", "inhabilitado", "habilitado", "ganador"];
  var NOMBRE_EST = { inscrito: "Por revisar", habilitado: "Habilitada", inhabilitado: "Inhabilitada", ganador: "Ganadora" };
  var NOMBRE_VER = { pendiente: "Pendiente", verificada: "Verificada", no_verificada: "No verificada" };
  var INDICIOS = {
    fuera: "Dice vivir fuera de Kennedy",
    upz: "Vive en Kennedy pero la UPZ falta o no es de Kennedy",
    cert: "No cargó el soporte de residencia",
    fecha: "Soporte sin fecha o con fecha antigua",
    dir: "Misma dirección que otra inscripción con otro documento"
  };
  // Colores sobre las tarjetas (#26282D). Estado y género salen de la paleta categórica validada para fondo
  // oscuro (ver docs/CAMBIOS.md). El celeste de marca se usa en series de un solo color.
  var C = {
    tinta: "#F2F1EE", tinta2: "#A9ABB0", rejilla: "#3A3C42", sup: "#26282D",
    celeste: "#C4F1F9", contexto: "#80838A",
    est: { inscrito: "#3987e5", inhabilitado: "#d95926", habilitado: "#199e70", ganador: "#c98500" },
    ver: { pendiente: "#3987e5", verificada: "#199e70", no_verificada: "#d95926" },
    gen: { "Femenino": "#3987e5", "Masculino": "#d95926", "No binario": "#199e70" },
    otro: "#80838A"
  };
  var TXT_SOBRE = { ganador: "#0b0b0b" }; // texto dentro de un bloque amarillo: casi negro; en los demás, blanco

  var S = { estado: "todos", elemento: "", categoria: "", residencia: "todas", verificacion: "todas", periodo: "todo", tab: "resumen", tablas: {} };
  var repintar = function () {};
  var casosCsv = null; // listado anonimizado que se muestra ahora (para el botón de descarga)

  // ---------- utilidades ----------
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function div(a, b) { return b ? a / b : 0; }
  function pct(x, dec) { return (x * 100).toFixed(dec || 0).replace(".", ",") + " %"; }
  function plural(n, s, p) { return n === 1 ? s : p; }
  function pad3(n) { n = String(n); while (n.length < 3) n = "0" + n; return n; }
  function d(i) { return i.datos || {}; }
  function loc(i) { return d(i).localidad || i.localidad || ""; }
  function elems(i) { return d(i).elementos || []; }
  function estadoVer(i) { return (i.verificacion && i.verificacion.estado) || "pendiente"; }
  function aprobada(i) { return i.estado === "habilitado" || i.estado === "ganador"; }
  function hoy() { return new Date().toISOString().slice(0, 10); }
  function dias(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
  function fechaCorta(f) { var p = String(f).split("-"); return Number(p[2]) + " " + MES[Number(p[1]) - 1]; }
  function mediana(v) { if (!v.length) return 0; v = v.slice().sort(function (a, b) { return a - b; }); var m = Math.floor(v.length / 2); return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; }
  function rangoEdad(n) { n = Number(n); return n <= 11 ? RANGOS[0] : n <= 17 ? RANGOS[1] : n <= 28 ? RANGOS[2] : RANGOS[3]; }
  function bandaTrayectoria(a) { return a < 2 ? TRAYECTORIA[0] : a < 5 ? TRAYECTORIA[1] : a < 10 ? TRAYECTORIA[2] : a < 20 ? TRAYECTORIA[3] : TRAYECTORIA[4]; }
  function bandaAlcance(v) { if (v === "" || v == null || isNaN(Number(v))) return ALCANCE[0]; v = Number(v); return v < 1000 ? ALCANCE[1] : v < 5000 ? ALCANCE[2] : ALCANCE[3]; }
  function aniosTray(i) { var a = Number(d(i).anioInicio); return a >= 1970 ? new Date().getFullYear() - a : null; }
  function docsOk(i, cat) { return cat.documentos.every(function (x) { return !x.obligatorio || (i.documentos && i.documentos[x.tipo]); }); }
  function normDir(s) { return String(s || "").toLowerCase().replace(/\s+/g, " ").trim(); }
  // Cuenta valores (un valor vacío cuenta como «Sin dato»). orden: lista con el orden deseado.
  function contar(lista, fn, orden) {
    var m = {};
    lista.forEach(function (x) { [].concat(fn(x)).forEach(function (k) { k = k || "Sin dato"; m[k] = (m[k] || 0) + 1; }); });
    var pares = Object.keys(m).map(function (k) { return [k, m[k]]; });
    if (orden) {
      pares.sort(function (a, b) { var ia = orden.indexOf(a[0]), ib = orden.indexOf(b[0]); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    } else pares.sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); });
    return pares;
  }
  function conOrden(pares, orden) { var m = {}; pares.forEach(function (p) { m[p[0]] = p[1]; }); return orden.map(function (k) { return [k, m[k] || 0]; }); }
  // Privacidad en cifras públicas: los grupos con menos de MIN_GRUPO se unen en una sola fila.
  function agruparPequenos(pares) {
    var grandes = pares.filter(function (p) { return p[1] >= MIN_GRUPO; });
    var chicos = pares.filter(function (p) { return p[1] < MIN_GRUPO; });
    var suma = chicos.reduce(function (s, p) { return s + p[1]; }, 0);
    return suma ? grandes.concat([["Otras (menos de " + MIN_GRUPO + " cada una)", suma]]) : grandes;
  }

  // ---------- códigos anónimos e indicios de residencia ----------
  // El código depende del orden de la lista completa (no de los filtros): P001, P002…
  function codigos(todas) { var m = {}; todas.forEach(function (i, k) { m[i.id] = "P" + pad3(k + 1); }); return m; }
  function direcciones(todas) {
    var m = {};
    todas.forEach(function (i) { var k = normDir(d(i).direccion), doc = d(i).documento; if (!k) return; m[k] = m[k] || {}; if (doc) m[k][doc] = 1; });
    var n = {}; Object.keys(m).forEach(function (k) { n[k] = Object.keys(m[k]).length; });
    return n;
  }
  // Indicios que conviene revisar. NO prueban que alguien no viva en Kennedy: solo piden verificación.
  function indicios(i, ctx) {
    var v = d(i), r = [], upzs = (ctx.cat && ctx.cat.upzKennedy) || [];
    if (loc(i) && loc(i) !== "Kennedy") r.push("fuera");
    if (loc(i) === "Kennedy" && (!v.upz || (upzs.length && upzs.indexOf(v.upz) < 0))) r.push("upz");
    if (!(i.documentos && i.documentos.residencia)) r.push("cert");
    else if (!v.certFecha || dias(v.certFecha, hoy()) > VIGENCIA_CERT_DIAS) r.push("fecha");
    var k = normDir(v.direccion); if (k && ctx.dirs && ctx.dirs[k] >= 2) r.push("dir");
    return r;
  }
  function casosParaVerificar(lista, ctx) {
    return lista.map(function (i) { return { i: i, ind: indicios(i, ctx) }; }).filter(function (c) { return c.ind.length && estadoVer(c.i) !== "verificada"; });
  }

  // ---------- filtros ----------
  function filtrar(lista) {
    var hoyS = hoy();
    return lista.filter(function (i) {
      if (S.estado === "aprobadas") { if (!aprobada(i)) return false; }
      else if (S.estado !== "todos" && i.estado !== S.estado) return false;
      if (S.elemento && elems(i).indexOf(S.elemento) < 0) return false;
      if (S.categoria && d(i).categoria !== S.categoria) return false;
      if (S.residencia === "kennedy" && loc(i) !== "Kennedy") return false;
      if (S.residencia === "otras" && loc(i) === "Kennedy") return false;
      if (S.verificacion !== "todas") { var v = estadoVer(i); if (S.verificacion === "sin" ? v === "verificada" : v !== S.verificacion) return false; }
      if (S.periodo !== "todo" && !(dias(i.fecha, hoyS) <= Number(S.periodo))) return false;
      return true;
    });
  }
  function hayFiltros() { return S.estado !== "todos" || S.elemento || S.categoria || S.residencia !== "todas" || S.verificacion !== "todas" || S.periodo !== "todo"; }
  function limpiar() { S.estado = "todos"; S.elemento = ""; S.categoria = ""; S.residencia = "todas"; S.verificacion = "todas"; S.periodo = "todo"; }

  // ---------- piezas de interfaz ----------
  // Atributos para el cuadro flotante: título + filas [color, etiqueta, valor].
  function tip(titulo, filas) { return ' tabindex="0" data-tip="' + esc(JSON.stringify([titulo].concat(filas || []))) + '"'; }
  function tablaHtml(t) {
    return '<div class="tabla-x"><table class="t an-t"><thead><tr>' + t.cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      t.rows.map(function (r) { return "<tr>" + r.map(function (c, n) { return (n ? '<td class="an-tn">' : "<td>") + esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  function leyenda(items) { return '<ul class="an-leg">' + items.map(function (x) { return '<li><i style="background:' + x[0] + '"></i>' + esc(x[1]) + "</li>"; }).join("") + "</ul>"; }
  // Tarjeta de un gráfico: etiqueta (kicker), título, subtítulo, botón «Ver cifras» y el gráfico (o su tabla).
  function tarjeta(id, titulo, sub, v, clase, kicker) {
    var t = !!S.tablas[id];
    return '<section class="card an-card ' + (clase || "") + '"><div class="an-ch"><div>' + (kicker ? '<span class="an-k">' + esc(kicker) + "</span>" : "") + "<h3>" + esc(titulo) + "</h3>" + (sub ? '<p class="an-sub">' + esc(sub) + "</p>" : "") + "</div>" +
      (v && v.tabla ? '<button type="button" class="an-vt" data-an="tabla" data-id="' + id + '" aria-pressed="' + t + '">' + (t ? "Ver gráfico" : "Ver cifras") + "</button>" : "") + "</div>" +
      (!v ? '<p class="vacio">Sin datos con los filtros actuales.</p>' : t && v.tabla ? tablaHtml(v.tabla) : (v.leyenda || "") + v.html) + "</section>";
  }
  function tile(etiqueta, valor, sub) {
    return '<div class="card an-tile"><div class="an-tl">' + esc(etiqueta) + '</div><div class="an-tv">' + valor + "</div>" + (sub ? '<div class="an-ts">' + esc(sub) + "</div>" : "") + "</div>";
  }
  function intro(texto) { return '<p class="an-intro">' + esc(texto) + "</p>"; }

  // ---------- gráficos ----------
  // Barras horizontales ordenadas (una sola serie). o: {color, colorFn, unidad, total, cabecera}
  function barras(pares, o) {
    o = o || {};
    if (!pares || !pares.length) return null;
    var max = Math.max.apply(null, pares.map(function (p) { return p[1]; }).concat([1]));
    var tot = o.total != null ? o.total : pares.reduce(function (s, p) { return s + p[1]; }, 0);
    return {
      html: '<div class="an-bars">' + pares.map(function (p) {
        var col = o.colorFn ? o.colorFn(p[0]) : (o.color || C.celeste);
        return '<div class="an-r"' + tip(p[0], [[col, o.unidad || "Inscripciones", String(p[1])], ["", "Del total", pct(div(p[1], tot))]]) + '><span class="an-l">' + esc(p[0]) +
          '</span><span class="an-p"><i style="width:' + (p[1] / max * 100).toFixed(1) + "%;background:" + col + '"></i></span><span class="an-n">' + p[1] + "</span></div>";
      }).join("") + "</div>",
      tabla: { cols: [o.cabecera || "Categoría", o.unidad || "Inscripciones", "% del total"], rows: pares.map(function (p) { return [p[0], p[1], pct(div(p[1], tot), 1)]; }) }
    };
  }
  // Columnas para categorías con orden natural (rangos de edad, años de trayectoria, ediciones).
  function columnas(pares, o) {
    o = o || {};
    var max = Math.max.apply(null, pares.map(function (p) { return p[1]; }).concat([1]));
    var tot = pares.reduce(function (s, p) { return s + p[1]; }, 0);
    return {
      html: '<div class="an-cols" style="--n:' + pares.length + '">' + pares.map(function (p) {
        var col = o.colorFn ? o.colorFn(p[0]) : C.celeste;
        return '<div class="an-c"' + tip(p[0], [[col, o.unidad || "Inscripciones", String(p[1])], o.sinPct ? null : ["", "Del total", pct(div(p[1], tot))]].filter(Boolean)) + '><span class="an-cv">' + p[1] +
          '</span><span class="an-cb"><i style="height:' + (p[1] / max * 100).toFixed(1) + "%;background:" + col + '"></i></span><span class="an-cl">' + esc(p[0]) + "</span></div>";
      }).join("") + "</div>",
      tabla: { cols: [o.cabecera || "Rango", o.unidad || "Inscripciones"].concat(o.sinPct ? [] : ["% del total"]), rows: pares.map(function (p) { return [p[0], p[1]].concat(o.sinPct ? [] : [pct(div(p[1], tot), 1)]); }) }
    };
  }
  // Un todo dividido en pocas partes (≤ 6): barra alta con el % dentro de cada bloque.
  function segmentada(items) {
    var segs = items.filter(function (x) { return x.n > 0; });
    var tot = segs.reduce(function (s, x) { return s + x.n; }, 0);
    if (!tot) return null;
    return {
      html: '<div class="an-seg" role="img" aria-label="' + esc(segs.map(function (x) { return x.nombre + " " + x.n; }).join(", ")) + '">' + segs.map(function (x) {
        return '<div class="an-sg"' + tip(x.nombre, [[x.color, "Inscripciones", String(x.n)], ["", "Del total", pct(div(x.n, tot))]]) + ' style="flex:' + x.n + " 1 0;background:" + x.color + ";color:" + (x.txt || "#fff") + '"><span class="an-sl">' + pct(div(x.n, tot)) + "</span></div>";
      }).join("") + "</div>" +
        '<ul class="an-leg an-leg-pie">' + segs.map(function (x) { return '<li><i style="background:' + x.color + '"></i>' + esc(x.nombre) + " · " + x.n + "</li>"; }).join("") + "</ul>",
      tabla: { cols: ["Categoría", "Inscripciones", "% del total"], rows: segs.map(function (x) { return [x.nombre, x.n, pct(div(x.n, tot), 1)]; }) }
    };
  }
  // Filas apiladas: cada fila reparte su total en partes de color. modo "pct" = todas al 100 %.
  function apiladas(filas, modo) {
    filas = filas.filter(function (f) { return f.total > 0; });
    if (!filas.length) return null;
    var max = Math.max.apply(null, filas.map(function (f) { return f.total; }));
    var nombres = filas[0].segs.map(function (s) { return s.nombre; });
    return {
      html: '<div class="an-stack">' + filas.map(function (f) {
        var ancho = modo === "pct" ? 100 : f.total / max * 100;
        return '<div class="an-sr"><span class="an-l">' + esc(f.label) + '</span><span class="an-sb"><span class="an-sbi" style="width:' + ancho.toFixed(1) + '%">' +
          f.segs.filter(function (s) { return s.n > 0; }).map(function (s) {
            return '<span class="an-ss"' + tip(f.label, [[s.color, s.nombre, String(s.n)], ["", "De la fila", pct(div(s.n, f.total))]]) + ' style="flex:' + s.n + " 1 0;background:" + s.color + '"></span>';
          }).join("") + '</span></span><span class="an-n">' + f.total + "</span></div>";
      }).join("") + "</div>",
      tabla: { cols: ["Grupo"].concat(nombres).concat(["Total"]), rows: filas.map(function (f) { return [f.label].concat(f.segs.map(function (s) { return s.n; })).concat([f.total]); }) }
    };
  }
  function segsEstado(lista) { return ESTADOS.map(function (e) { return { nombre: NOMBRE_EST[e], color: C.est[e], n: lista.filter(function (i) { return i.estado === e; }).length }; }); }
  function leyEstados() { return leyenda(ESTADOS.map(function (e) { return [C.est[e], NOMBRE_EST[e]]; })); }

  // Línea de acumulado con cursor vertical (la regla de hover está en CSS: .an-hit:hover).
  function serieTiempo(lista) {
    var fs = lista.map(function (i) { return i.fecha; }).filter(function (f) { return /^\d{4}-\d\d-\d\d$/.test(f || ""); }).sort();
    if (!fs.length) return null;
    var ini = Date.parse(fs[0]), fin = Math.max(Date.parse(fs[fs.length - 1]), Date.parse(hoy()));
    var n = Math.round((fin - ini) / 864e5) + 1, cuenta = {}, pts = [], acum = 0, k;
    fs.forEach(function (f) { cuenta[f] = (cuenta[f] || 0) + 1; });
    for (k = 0; k < n; k++) {
      var f = new Date(ini + k * 864e5).toISOString().slice(0, 10), c = cuenta[f] || 0;
      acum += c; pts.push({ f: f, n: c, acum: acum, semana: false });
    }
    if (n > 45) { // muchos días: se agrupa por semanas
      var sem = [];
      for (k = 0; k < pts.length; k += 7) { var b = pts.slice(k, k + 7); sem.push({ f: b[0].f, n: b.reduce(function (s, p) { return s + p.n; }, 0), acum: b[b.length - 1].acum, semana: true }); }
      pts = sem;
    }
    return pts;
  }
  function paso(max) { var crudo = max / 4, mag = Math.pow(10, Math.floor(Math.log(crudo) / Math.LN10)); return [1, 2, 5, 10].map(function (m) { return m * mag; }).filter(function (v) { return v >= crudo; })[0]; }
  function lineas(pts) {
    if (!pts) return null;
    var W = 640, H = 230, pl = 34, pr = 18, pt = 16, pb = 28, n = pts.length, max = pts[n - 1].acum || 1;
    var st = Math.max(1, paso(max)), ymax = Math.ceil(max / st) * st;
    function x(i) { return n === 1 ? pl + (W - pl - pr) / 2 : pl + i * (W - pl - pr) / (n - 1); }
    function y(v) { return pt + (H - pt - pb) * (1 - v / ymax); }
    var g = "", v;
    for (v = 0; v <= ymax; v += st) {
      g += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="' + (v === 0 ? "#4A4D54" : C.rejilla) + '" stroke-width="1"/>' +
        '<text x="' + (pl - 8) + '" y="' + (y(v) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="' + C.tinta2 + '">' + v + "</text>";
    }
    var marcas = n <= 5 ? pts.map(function (p, k) { return k; }) : [0, Math.round((n - 1) / 4), Math.round((n - 1) / 2), Math.round(3 * (n - 1) / 4), n - 1];
    marcas.filter(function (k, p, a) { return a.indexOf(k) === p; }).forEach(function (k) {
      g += '<text x="' + x(k).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + (k === 0 ? "start" : k === n - 1 ? "end" : "middle") + '" font-size="11" fill="' + C.tinta2 + '">' + esc(fechaCorta(pts[k].f)) + "</text>";
    });
    var linea = pts.map(function (p, k) { return (k ? "L" : "M") + x(k).toFixed(1) + " " + y(p.acum).toFixed(1); }).join(" ");
    var area = linea + " L" + x(n - 1).toFixed(1) + " " + y(0).toFixed(1) + " L" + x(0).toFixed(1) + " " + y(0).toFixed(1) + " Z";
    var anchoHit = n === 1 ? W - pl - pr : (W - pl - pr) / (n - 1);
    var hits = pts.map(function (p, k) {
      var titulo = p.semana ? "Semana del " + fechaCorta(p.f) : fechaCorta(p.f) + " " + p.f.slice(0, 4);
      return '<g class="an-hit"' + tip(titulo, [[C.celeste, "Nuevas", String(p.n)], [C.celeste, "Acumuladas", String(p.acum)]]) + ">" +
        '<rect x="' + Math.max(pl, x(k) - anchoHit / 2).toFixed(1) + '" y="' + pt + '" width="' + anchoHit.toFixed(1) + '" height="' + (H - pt - pb) + '" fill="transparent"/>' +
        '<line class="an-cross" x1="' + x(k).toFixed(1) + '" x2="' + x(k).toFixed(1) + '" y1="' + pt + '" y2="' + y(0).toFixed(1) + '" stroke="' + C.tinta2 + '" stroke-width="1"/>' +
        '<circle class="an-dot" cx="' + x(k).toFixed(1) + '" cy="' + y(p.acum).toFixed(1) + '" r="4" fill="' + C.celeste + '" stroke="' + C.sup + '" stroke-width="2"/></g>';
    }).join("");
    return {
      html: '<svg class="an-svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Inscripciones acumuladas: ' + max + ' en total">' + g +
        '<path d="' + area + '" fill="' + C.celeste + '" fill-opacity=".10"/>' +
        '<path d="' + linea + '" fill="none" stroke="' + C.celeste + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<circle cx="' + x(n - 1).toFixed(1) + '" cy="' + y(max).toFixed(1) + '" r="4" fill="' + C.celeste + '" stroke="' + C.sup + '" stroke-width="2"/>' +
        '<text x="' + (x(n - 1) - 8).toFixed(1) + '" y="' + (y(max) - 9).toFixed(1) + '" text-anchor="end" font-size="12" font-weight="700" fill="' + C.tinta + '">' + max + "</text>" + hits + "</svg>",
      tabla: { cols: [pts[0].semana ? "Semana desde" : "Fecha", "Nuevas", "Acumuladas"], rows: pts.map(function (p) { return [p.f, p.n, p.acum]; }) }
    };
  }
  function chispa(pts) {
    if (!pts || pts.length < 2) return "";
    var W = 220, H = 44, n = pts.length, max = pts[n - 1].acum || 1;
    var xy = pts.map(function (p, k) { return [(k * (W - 10) / (n - 1) + 5), H - 7 - p.acum / max * (H - 14)]; });
    return '<svg class="an-spark" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true"><polyline points="' + xy.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ") +
      '" fill="none" stroke="' + C.contexto + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + xy[n - 1][0].toFixed(1) + '" cy="' + xy[n - 1][1].toFixed(1) + '" r="4" fill="' + C.celeste + '" stroke="' + C.sup + '" stroke-width="2"/></svg>';
  }
  // Mapa de calor: elemento × rango de edad.
  function calor(lista) {
    var filas = contar(lista, elems).filter(function (p) { return p[0] !== "Sin dato"; }).slice(0, 8).map(function (p) { return p[0]; });
    if (!filas.length) return null;
    var m = {}, max = 1;
    filas.forEach(function (e) { m[e] = {}; RANGOS.forEach(function (r) { m[e][r] = 0; }); });
    lista.forEach(function (i) { elems(i).forEach(function (e) { if (m[e]) { var r = rangoEdad(d(i).edad); m[e][r]++; if (m[e][r] > max) max = m[e][r]; } }); });
    var h = '<div class="an-heat" style="grid-template-columns:minmax(96px,150px) repeat(' + RANGOS.length + ',minmax(0,1fr))"><span></span>' + RANGOS.map(function (r) { return '<span class="an-hh">' + esc(r) + "</span>"; }).join("");
    filas.forEach(function (e) {
      h += '<span class="an-l">' + esc(e) + "</span>";
      RANGOS.forEach(function (r) {
        var n = m[e][r], a = n ? 0.14 + 0.86 * n / max : 0;
        h += '<span class="an-hc' + (n ? "" : " cero") + '"' + tip(e + " · " + r, [[C.celeste, "Inscripciones", String(n)]]) + (n ? ' style="background:rgba(196,241,249,' + a.toFixed(2) + ");color:" + (a > 0.5 ? "#1D1E22" : C.tinta) + '"' : "") + ">" + (n || "") + "</span>";
      });
    });
    h += '</div><div class="an-esc" aria-hidden="true"><span>0</span><i></i><span>' + max + "</span></div>";
    return { html: h, tabla: { cols: ["Elemento"].concat(RANGOS), rows: filas.map(function (e) { return [e].concat(RANGOS.map(function (r) { return m[e][r]; })); }) } };
  }
  // Lista de medidores: cada fila es un porcentaje respecto de su total. f: {nombre, ok, total, opc}
  function medidores(filas) {
    return {
      html: '<div class="an-meters">' + filas.map(function (f) {
        var p = div(f.ok, f.total), bajo = !f.opc && p < 1;
        return '<div class="an-m"' + tip(f.nombre, [["", "Completos", f.ok + " de " + f.total], ["", "Porcentaje", pct(p, 1)]]) + '><span class="an-l">' + esc(f.nombre) + (f.opc ? ' <small>(opcional)</small>' : "") +
          '</span><span class="an-mt"><i style="width:' + (p * 100).toFixed(1) + '%"></i></span><span class="an-n">' + pct(p) + "</span>" + (bajo ? '<span class="an-flag">Revisar</span>' : '<span class="an-flag vacio"></span>') + "</div>";
      }).join("") + "</div>",
      tabla: { cols: ["Campo", "Completos", "Total", "%"], rows: filas.map(function (f) { return [f.nombre + (f.opc ? " (opcional)" : ""), f.ok, f.total, pct(div(f.ok, f.total), 1)]; }) }
    };
  }

  // ---------- avisos y lecturas automáticas ----------
  function avisos(lista, ctx) {
    var hoyS = hoy(), cat = ctx.cat;
    var pend = lista.filter(function (i) { return i.estado === "inscrito" && dias(i.fecha, hoyS) > DIAS_ALERTA; }).length;
    var aprob = lista.filter(aprobada);
    var sinDocs = aprob.filter(function (i) { return !docsOk(i, cat); }).length;
    var sinVer = aprob.filter(function (i) { return estadoVer(i) !== "verificada"; }).length;
    var fuera = aprob.filter(function (i) { return loc(i) && loc(i) !== "Kennedy"; }).length;
    var porDoc = {}; lista.forEach(function (i) { var k = d(i).documento; if (k) porDoc[k] = (porDoc[k] || 0) + 1; });
    var dup = Object.keys(porDoc).filter(function (k) { return porDoc[k] > 1; }).length;
    var menores = lista.filter(function (i) { return d(i).edad !== "" && d(i).edad != null && Number(d(i).edad) < 18; });
    var sinAut = menores.filter(function (i) { return !d(i).autorizacionRepresentante; }).length;
    return {
      pend: pend, sinDocs: sinDocs, sinVer: sinVer, fuera: fuera, dup: dup, menores: menores.length, sinAut: sinAut,
      lista: [
        pend ? { t: "warn", n: pend, x: plural(pend, "inscripción lleva", "inscripciones llevan") + " más de " + DIAS_ALERTA + " días por revisar." } : { t: "ok", n: 0, x: "Ninguna inscripción lleva más de " + DIAS_ALERTA + " días por revisar." },
        sinVer ? { t: "warn", n: sinVer, x: plural(sinVer, "habilitada o ganadora sigue", "habilitadas o ganadoras siguen") + " sin residencia verificada." } : { t: "ok", n: 0, x: "Todas las habilitadas tienen la residencia verificada." },
        fuera ? { t: "warn", n: fuera, x: plural(fuera, "habilitada o ganadora declara", "habilitadas o ganadoras declaran") + " vivir fuera de Kennedy: caso para verificar." } : { t: "ok", n: 0, x: "Ninguna habilitada declara vivir fuera de Kennedy." },
        sinDocs ? { t: "warn", n: sinDocs, x: plural(sinDocs, "habilitada o ganadora no tiene", "habilitadas o ganadoras no tienen") + " todos los documentos obligatorios." } : { t: "ok", n: 0, x: "Todas las habilitadas tienen sus documentos obligatorios." },
        dup ? { t: "warn", n: dup, x: plural(dup, "documento aparece", "documentos aparecen") + " en más de una inscripción." } : { t: "ok", n: 0, x: "No hay documentos repetidos." },
        sinAut ? { t: "warn", n: sinAut, x: plural(sinAut, "menor de 18 años no tiene", "menores de 18 años no tienen") + " registrada la autorización de su representante legal (Ley 1581 de 2012)." }
          : menores.length ? { t: "info", n: menores.length, x: plural(menores.length, "inscripción es de una persona menor", "inscripciones son de personas menores") + " de 18 años, todas con autorización registrada." } : { t: "ok", n: 0, x: "No hay inscripciones de menores de 18 años." }
      ]
    };
  }
  function avisosHtml(al) {
    var iconos = { warn: "!", ok: "✓", info: "i" }, rotulo = { warn: "Atención", ok: "En orden", info: "Informativo" };
    return '<ul class="an-al">' + al.map(function (a) {
      return '<li class="' + a.t + '"><span class="an-ai" aria-hidden="true">' + iconos[a.t] + '</span><span class="an-sr-only">' + rotulo[a.t] + ": </span>" + (a.n ? "<b>" + a.n + "</b> " : "") + "<span>" + esc(a.x) + "</span></li>";
    }).join("") + "</ul>";
  }
  function lecturas(lista, ctx) {
    var n = lista.length, o = [];
    var el = contar(lista, elems).filter(function (p) { return p[0] !== "Sin dato"; });
    if (el.length) { var q = lista.filter(function (i) { return elems(i).indexOf(el[0][0]) >= 0; }).length; o.push("El elemento con más inscripciones es <b>" + esc(el[0][0]) + "</b>: " + q + " de " + n + " (" + pct(div(q, n)) + ")."); }
    var gen = contar(lista, function (i) { return d(i).genero; }).filter(function (p) { return p[0] !== "Sin dato"; });
    if (gen.length) o.push("Por género: " + gen.map(function (p) { return pct(div(p[1], n)) + " " + esc(p[0].toLowerCase()); }).join(", ") + ".");
    var edades = lista.map(function (i) { return Number(d(i).edad); }).filter(function (v) { return v > 0; });
    if (edades.length) { var men = edades.filter(function (v) { return v < 18; }).length; o.push("La mediana de edad es <b>" + mediana(edades) + " años</b>; " + pct(div(men, edades.length)) + " son menores de 18."); }
    var kn = lista.filter(function (i) { return loc(i) === "Kennedy"; }).length;
    var barrio = contar(lista.filter(function (i) { return loc(i) === "Kennedy"; }), function (i) { return d(i).barrio; }).filter(function (p) { return p[0] !== "Sin dato"; })[0];
    o.push("<b>" + pct(div(kn, n)) + "</b> declara vivir en Kennedy" + (barrio ? "; el barrio con más inscripciones es " + esc(barrio[0]) + " (" + barrio[1] + ")" : "") + ".");
    var ver = lista.filter(function (i) { return estadoVer(i) === "verificada"; }).length;
    o.push("<b>" + pct(div(ver, n)) + "</b> tiene la residencia verificada por el operador (" + ver + " de " + n + ").");
    return '<ul class="an-lect">' + o.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
  }

  // ---------- pestañas ----------
  function tResumen(lista, ctx) {
    var n = lista.length, hist = ctx.hist, pts = serieTiempo(lista), hoyS = hoy();
    var cuenta = function (e) { return lista.filter(function (i) { return i.estado === e; }).length; };
    var rev = n - cuenta("inscrito");
    var u7 = lista.filter(function (i) { return dias(i.fecha, hoyS) < 7; }).length;
    var av = avisos(lista, ctx), casos = casosParaVerificar(lista, ctx);
    var verif = lista.filter(function (i) { return estadoVer(i) === "verificada"; }).length;
    var docs = lista.filter(function (i) { return docsOk(i, ctx.cat); }).length;
    function conHist(valor) { return hist && hist.total ? " · histórico " + pct(div(valor, hist.total)) : ""; }

    var kpis = '<div class="an-kpis">' +
      '<div class="card an-hero"><div class="an-tl">Inscripciones recibidas</div><div class="an-hv">' + n + '</div><div class="an-ts">' + (u7 ? "+" + u7 + " en los últimos 7 días" : "Sin inscripciones nuevas en 7 días") + "</div>" + chispa(pts) + "</div>" +
      '<div class="an-tiles">' +
      tile("Por revisar", cuenta("inscrito"), av.pend ? av.pend + " con más de " + DIAS_ALERTA + " días" : "Al día") +
      tile("Habilitadas", cuenta("habilitado"), rev ? pct(div(cuenta("habilitado"), rev)) + " de las revisadas" + conHist(hist ? hist.habilitados : 0) : "Aún sin revisar") +
      tile("Ganadoras", cuenta("ganador"), rev ? pct(div(cuenta("ganador"), rev)) + " de las revisadas" + conHist(hist ? hist.ganadores : 0) : "Aún sin revisar") +
      tile("Inhabilitadas", cuenta("inhabilitado"), rev ? pct(div(cuenta("inhabilitado"), rev)) + " de las revisadas" + conHist(hist ? hist.inhabilitados : 0) : "Aún sin revisar") +
      tile("Residencia verificada", pct(div(verif, n)), verif + " de " + n + " · meta 100 %") +
      tile("Documentos completos", pct(div(docs, n)), docs + " de " + n + " con los obligatorios") + "</div></div>";

    // ¿Qué hacer ahora? Cada fila lleva a la pestaña donde se resuelve.
    var cosas = [];
    if (cuenta("inscrito")) cosas.push([cuenta("inscrito"), plural(cuenta("inscrito"), "inscripción espera", "inscripciones esperan") + " revisión" + (av.pend ? " (" + av.pend + " hace más de " + DIAS_ALERTA + " días)" : "") + ".", "Revisar", 'data-tab="revision" data-estado="inscrito"']);
    if (av.sinVer) cosas.push([av.sinVer, plural(av.sinVer, "habilitada o ganadora", "habilitadas o ganadoras") + " sin residencia verificada.", "Verificar", 'data-tab="revision" data-estado="aprobadas" data-ver="sin"']);
    if (casos.length) cosas.push([casos.length, plural(casos.length, "caso", "casos") + " con indicios de residencia por verificar.", "Ver casos", 'data-tab="revision"']);
    if (av.sinDocs || lista.length - docs) cosas.push([lista.length - docs, plural(lista.length - docs, "inscripción", "inscripciones") + " sin todos los documentos obligatorios.", "Ver calidad", 'data-tab="calidad"']);
    if (av.sinAut) cosas.push([av.sinAut, plural(av.sinAut, "menor de edad sin", "menores de edad sin") + " autorización del representante legal.", "Ver calidad", 'data-tab="calidad"']);
    var hacer = '<section class="card an-card an-hacer"><div class="an-ch"><div><span class="an-k">Pendientes</span><h3>¿Qué hacer ahora?</h3><p class="an-sub">Cada fila te lleva a donde se resuelve</p></div></div>' +
      (cosas.length ? '<ul class="an-hl">' + cosas.map(function (c) {
        return '<li><span class="an-hn">' + c[0] + "</span><span class=\"an-ht\">" + esc(c[1]) + '</span><button type="button" class="btn sec mini" data-an="ir" ' + c[3] + ">" + esc(c[2]) + "</button></li>";
      }).join("") + "</ul>" : '<p class="an-ok"><span class="an-ai ok" aria-hidden="true">✓</span> Todo al día con los filtros actuales.</p>') + "</section>";

    var estado = segmentada(segsEstado(lista).map(function (x, k) { x.txt = TXT_SOBRE[ESTADOS[k]]; return x; }));
    return intro("Un vistazo a cómo va la convocatoria. Los números cambian con los filtros de arriba.") + kpis +
      '<div class="an-g2">' + hacer +
      '<section class="card an-card"><div class="an-ch"><div><span class="an-k">Lecturas</span><h3>Lo que dicen los datos</h3><p class="an-sub">Frases generadas con los filtros activos</p></div></div>' + lecturas(lista, ctx) + "</section>" +
      tarjeta("estado", "¿Cómo va la revisión?", "Inscripciones por estado", estado, "", "Estado") +
      tarjeta("tiempo", "¿Cuándo se inscribe la gente?", "Acumulado desde la primera inscripción" + (pts && pts[0].semana ? " (por semanas)" : ""), lineas(pts), "", "Tiempo") + "</div>";
  }

  function tRevision(lista, ctx) {
    var n = lista.length, casos = casosParaVerificar(lista, ctx);
    var ver = ["verificada", "pendiente", "no_verificada"].map(function (k) {
      return { nombre: NOMBRE_VER[k], color: C.ver[k], n: lista.filter(function (i) { return estadoVer(i) === k; }).length };
    });
    var verV = segmentada(ver);
    var nVer = ver[0].n;
    var porIndicio = barras(Object.keys(INDICIOS).map(function (k) {
      return [INDICIOS[k], casos.filter(function (c) { return c.ind.indexOf(k) >= 0; }).length];
    }).filter(function (p) { return p[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }), { total: casos.length || 1, unidad: "Casos", cabecera: "Indicio" });

    // Listado anonimizado (también es lo que se descarga).
    var filasCsv = [["Código", "Fecha", "Estado", "Verificación de residencia", "Elementos", "Categoría", "Localidad declarada", "UPZ", "Indicios"]];
    casos.forEach(function (c) {
      var v = d(c.i);
      filasCsv.push([ctx.cod[c.i.id], c.i.fecha, NOMBRE_EST[c.i.estado], NOMBRE_VER[estadoVer(c.i)], elems(c.i).join(" / "), v.categoria || "Sin dato", loc(c.i) || "Sin dato", v.upz || "Sin dato", c.ind.map(function (k) { return INDICIOS[k]; }).join("; ")]);
    });
    casosCsv = filasCsv;
    var MAX = 12, vistos = casos.slice(0, MAX);
    var lista2 = casos.length ? '<div class="tabla-x"><table class="t an-t"><thead><tr><th>Código</th><th>Elementos</th><th>Vive en (declarado)</th><th>Indicios</th><th>Verificación</th></tr></thead><tbody>' +
      vistos.map(function (c) {
        return "<tr><td><b>" + esc(ctx.cod[c.i.id]) + "</b></td><td>" + esc(elems(c.i).join(", ")) + "</td><td>" + esc(loc(c.i) || "Sin dato") + (d(c.i).upz ? "<br><span class=\"sub\">UPZ " + esc(d(c.i).upz) + "</span>" : "") + "</td><td>" +
          c.ind.map(function (k) { return '<span class="an-ind">' + esc(INDICIOS[k]) + "</span>"; }).join("") + '</td><td><span class="estado res-' + estadoVer(c.i) + '">' + NOMBRE_VER[estadoVer(c.i)] + "</span></td></tr>";
      }).join("") + "</tbody></table></div>" + (casos.length > MAX ? '<p class="an-sub" style="margin-top:8px">Se muestran ' + MAX + " de " + casos.length + ". El CSV trae todos.</p>" : "")
      : '<p class="an-ok"><span class="an-ai ok" aria-hidden="true">✓</span> Ninguna inscripción tiene indicios pendientes de verificar.</p>';
    var tarjetaCasos = '<section class="card an-card"><div class="an-ch"><div><span class="an-k">Residencia</span><h3>Casos para verificar</h3><p class="an-sub">Sin nombre, documento ni dirección. Un indicio no prueba nada: solo pide verificación.</p></div>' +
      (casos.length ? '<button type="button" class="btn sec mini" data-an="csv-casos">Descargar listado anónimo (CSV)</button>' : "") + "</div>" + lista2 + "</section>";

    return intro("Aquí trabajas: verifica la residencia y habilita o inhabilita. Los casos con indicios salen sin nombres; la tabla de abajo sí los trae porque es para uso del Consejo.") +
      '<div class="an-g2">' +
      tarjeta("verif", "¿Cuántas residencias están verificadas?", nVer + " de " + n + " · meta del proyecto: 100 %", verV, "", "Meta OE3") +
      tarjeta("indicios", "¿Qué indicios se repiten?", casos.length + " " + plural(casos.length, "caso", "casos") + " sin verificar con al menos un indicio", porIndicio, "", "Indicios") + "</div>" +
      '<div class="an-g1">' + tarjetaCasos + "</div>" +
      '<p class="an-nota">Cómo se calculan los indicios: declara vivir fuera de Kennedy · vive en Kennedy sin UPZ o con una UPZ que no es de Kennedy · sin soporte de residencia · soporte sin fecha o expedido hace más de ' + VIGENCIA_CERT_DIAS +
      " días (valor de ejemplo, ajustable con el Consejo) · misma dirección con documentos distintos (una agrupación puede compartirla). Al marcar «Verificada» el caso sale de esta lista.</p>" +
      '<h3 class="an-sep">Inscripciones y acciones</h3>';
  }

  function tPerfil(lista, ctx) {
    var cat = ctx.cat, n = lista.length;
    var gen = segmentada(contar(lista, function (i) { return d(i).genero; }, cat.generos).map(function (p) { return { nombre: p[0], n: p[1], color: C.gen[p[0]] || C.otro }; }));
    var edad = columnas(conOrden(contar(lista, function (i) { return rangoEdad(d(i).edad); }), RANGOS), { cabecera: "Rango de edad" });
    var tray = lista.map(aniosTray).filter(function (v) { return v != null; });
    var trayV = tray.length ? columnas(conOrden(contar(tray.map(function (a) { return { a: a }; }), function (x) { return bandaTrayectoria(x.a); }), TRAYECTORIA), { cabecera: "Años de trayectoria" }) : null;
    var alc = columnas(conOrden(contar(lista, function (i) { return bandaAlcance(d(i).alcance); }), ALCANCE), { cabecera: "Seguidores" });
    var elem = barras(contar(lista, elems), { total: n, cabecera: "Elemento" });
    var catg = barras(contar(lista, function (i) { return d(i).categoria; }, cat.categorias), { total: n, cabecera: "Categoría" });
    var enf = barras(contar(lista, function (i) { return d(i).enfoque; }, cat.enfoques.concat(["Sin dato"])), { total: n, cabecera: "Enfoque diferencial" });
    var dis = barras(contar(lista, function (i) { return d(i).discapacidad; }, cat.discapacidades.concat(["Sin dato"])), { total: n, cabecera: "Discapacidad" });
    var porCat = apiladas(cat.categorias.map(function (c) { var sub = lista.filter(function (i) { return d(i).categoria === c; }); return { label: c, total: sub.length, segs: segsEstado(sub) }; }), "abs");
    if (porCat) porCat.leyenda = leyEstados();
    return intro("Quiénes se inscriben: género, edad, elementos, trayectoria y población diferencial. Los datos sensibles son solo para el operador.") +
      '<div class="an-g2">' +
      tarjeta("genero", "Identidad de género", "Cómo se reparten las inscripciones", gen, "", "Quiénes") +
      tarjeta("edad", "¿Qué edades tienen?", "Inscripciones por rango de edad", edad, "", "Quiénes") +
      tarjeta("elemento", "¿Qué elementos hacen?", "Una inscripción con varios elementos cuenta en cada uno", elem, "", "Elementos") +
      tarjeta("categoria", "¿A qué categoría se postulan?", "Categoría elegida en el formulario", catg, "", "Elementos") +
      tarjeta("catestado", "Estado por categoría", "Cómo quedó cada categoría tras la revisión", porCat, "", "Elementos") +
      tarjeta("calor", "Elemento por rango de edad", "Más claro = más inscripciones", calor(lista), "", "Elementos") +
      tarjeta("tray", "Trayectoria", "Años desde que empezó a presentarse" + (tray.length < n ? " (" + (n - tray.length) + " sin año)" : ""), trayV, "", "Trayectoria") +
      tarjeta("alcance", "Alcance digital", "Seguidores en su red principal (dato nuevo del formulario)", alc, "", "Trayectoria") +
      tarjeta("enfoque", "Enfoque diferencial", "Pertenencia étnica declarada", enf, "", "Población") +
      tarjeta("discapacidad", "Discapacidad", "Declarada en el formulario", dis, "", "Población") + "</div>";
  }

  function tTerritorio(lista, ctx) {
    var n = lista.length;
    var locs = barras(contar(lista, loc), { total: n, cabecera: "Localidad", colorFn: function (k) { return k === "Kennedy" ? C.celeste : C.contexto; } });
    var enK = lista.filter(function (i) { return loc(i) === "Kennedy"; });
    var barrios = barras(contar(enK, function (i) { return d(i).barrio; }).slice(0, 10), { total: enK.length, cabecera: "Barrio" });
    var upz = barras(contar(enK, function (i) { return d(i).upz; }).slice(0, 12), { total: enK.length, cabecera: "UPZ" });
    if (locs) locs.leyenda = leyenda([[C.celeste, "Kennedy"], [C.contexto, "Otras localidades"]]);
    return intro("Dónde dicen vivir quienes se inscriben. Es residencia declarada: la verificada está en la pestaña Revisión.") +
      '<div class="an-g2">' +
      tarjeta("localidad", "¿En qué localidad viven?", "Localidad declarada en el formulario", locs, "an-s2", "Localidad") +
      tarjeta("barrio", "Barrios de Kennedy", "Los 10 con más inscripciones (" + enK.length + " en Kennedy)", barrios, "", "Kennedy") +
      tarjeta("upz", "UPZ de Kennedy", "Las 12 UPZ; «Sin dato» = UPZ vacía", upz, "", "Kennedy") + "</div>" +
      '<p class="an-nota">Para dibujar estos datos sobre un mapa de Kennedy hace falta el archivo geográfico de las UPZ. Ver docs/CAMBIOS.md.</p>';
  }

  function tHistorico(lista, ctx) {
    var h = ctx.hist, n = lista.length;
    if (!h) return '<p class="vacio">No se pudo cargar el histórico.</p>';
    var tiles = '<div class="an-tiles an-tiles4">' +
      tile("Registros históricos", h.total, "2017, 2022, 2023 y 2026") +
      tile("Participantes únicos", h.unicos != null ? h.unicos : "–", h.repetidas != null ? h.repetidas + " participaciones repetidas" : "") +
      tile("Ganadores", h.ganadores, pct(div(h.ganadores, h.total), 1) + " de los registros") +
      tile("Inhabilitados", h.inhabilitados, pct(div(h.inhabilitados, h.total), 1) + " de los registros") + "</div>";
    // 1. Registros por edición y estado (el histórico + esta convocatoria).
    var filasEd = (h.porEdicionEstado || []).map(function (e) {
      return { label: e[0], total: e[1] + e[2] + e[3], segs: [{ nombre: NOMBRE_EST.inscrito, color: C.est.inscrito, n: 0 }, { nombre: NOMBRE_EST.inhabilitado, color: C.est.inhabilitado, n: e[3] }, { nombre: NOMBRE_EST.habilitado, color: C.est.habilitado, n: e[2] }, { nombre: NOMBRE_EST.ganador, color: C.est.ganador, n: e[1] }] };
    });
    filasEd.push({ label: "Web (en curso)", total: n, segs: segsEstado(lista) });
    var ed = apiladas(filasEd, "abs"); if (ed) ed.leyenda = leyEstados();
    // 2. Ganadores por elemento.
    var gan = h.ganadoresPorElemento ? barras(h.ganadoresPorElemento.filter(function (p) { return p[1] > 0; }), { total: h.ganadores, unidad: "Ganadores", cabecera: "Elemento", color: C.est.ganador }) : null;
    // 3. Peso de cada elemento: histórico vs esta convocatoria (solo los nombres que coinciden).
    var comunes = ["Rap", "Break dance", "Freestyle", "DJ", "Graffiti"];
    var hm = {}; (h.porElemento || []).forEach(function (p) { hm[p[0]] = p[1]; });
    var hOtros = h.total - comunes.reduce(function (s, k) { return s + (hm[k] || 0); }, 0);
    var menciones = lista.reduce(function (s, i) { return s + elems(i).length; }, 0);
    var am = {}; lista.forEach(function (i) { elems(i).forEach(function (e) { am[e] = (am[e] || 0) + 1; }); });
    var aOtros = menciones - comunes.reduce(function (s, k) { return s + (am[k] || 0); }, 0);
    var filas = comunes.map(function (k) { return { k: k, h: div(hm[k] || 0, h.total), a: div(am[k] || 0, menciones), hn: hm[k] || 0, an: am[k] || 0 }; })
      .concat([{ k: "Otros", h: div(hOtros, h.total), a: div(aOtros, menciones), hn: hOtros, an: aOtros }]);
    var maxP = Math.max.apply(null, filas.map(function (f) { return Math.max(f.h, f.a); }).concat([0.01]));
    var pares = {
      html: '<div class="an-pares">' + filas.map(function (f) {
        return '<div class="an-pr"' + tip(f.k, [[C.contexto, "Histórico", pct(f.h, 1) + " (" + f.hn + ")"], [C.celeste, "Esta convocatoria", pct(f.a, 1) + " (" + f.an + ")"]]) + '><span class="an-l">' + esc(f.k) + '</span><span class="an-p2">' +
          '<span class="an-p"><i style="width:' + (f.h / maxP * 84).toFixed(1) + "%;background:" + C.contexto + '"></i><b>' + pct(f.h) + "</b></span>" +
          '<span class="an-p"><i style="width:' + (f.a / maxP * 84).toFixed(1) + "%;background:" + C.celeste + '"></i><b>' + pct(f.a) + "</b></span></span></div>";
      }).join("") + "</div>",
      leyenda: leyenda([[C.contexto, "Histórico 2017–2026 (" + h.total + " registros)"], [C.celeste, "Esta convocatoria (" + menciones + " menciones)"]]),
      tabla: { cols: ["Elemento", "Histórico (%)", "Histórico (n)", "Esta convocatoria (%)", "Esta convocatoria (n)"], rows: filas.map(function (f) { return [f.k, pct(f.h, 1), f.hn, pct(f.a, 1), f.an]; }) }
    };
    // 4. Categorías del histórico (los grupos pequeños se agrupan) y 5. calidad de la base original.
    var cats = h.porCategoria ? barras(agruparPequenos(h.porCategoria), { total: h.total, unidad: "Registros", cabecera: "Categoría", colorFn: function (k) { return k === "Sin dato" ? C.est.inhabilitado : C.celeste; } }) : null;
    var cal = h.calidad ? medidores(h.calidad.vacios.map(function (v) { return { nombre: v[0] === "Contratos 2017 autogenerados" ? "Contratos 2017 con número real" : v[0].replace(" vacía", " diligenciada").replace(" vacíos", " diligenciados").replace(" vacío", " diligenciado"), ok: h.total - v[1], total: h.total }; })
      .concat(h.calidad.sinCobertura.map(function (c) { return { nombre: c, ok: 0, total: h.total }; }))) : null;
    return intro("Cifras reales del histórico que entregó el colectivo (2017–2026), ya depuradas. Solo agregados: sin nombres.") + tiles +
      '<div class="an-g2">' +
      tarjeta("hed", "Registros por edición", "Estado de cada edición; la última fila son las inscripciones de esta página", ed, "", "Histórico") +
      tarjeta("hgan", "¿En qué elementos ganan?", "Ganadores del histórico por elemento", gan, "", "Histórico") + "</div>" +
      '<div class="an-g1">' + tarjeta("hel", "Peso de cada elemento", "Porcentaje sobre el total de cada fuente", pares, "", "Comparación") + "</div>" +
      '<div class="an-g2">' +
      tarjeta("hcat", "Categorías del histórico", "Mezclan trayectoria con modalidad (B girls, DJ rap…). Grupos de menos de " + MIN_GRUPO + " se agrupan.", cats, "", "Histórico") +
      tarjeta("hcal", "Calidad de la base original", h.calidad ? h.calidad.porConfirmar + " de " + h.total + " registros quedaron por confirmar con el Consejo" : "", cal, "", "Calidad") + "</div>" +
      '<p class="an-nota">Cómo leerlo: el histórico asigna un solo elemento a cada registro y el formulario permite varios, por eso se compara el peso de cada elemento sobre su total. ' +
      "Audiovisual, Ilustración y Quinto elemento no existen en el formulario actual; junto con Beat box, Beatmaking, Conocimiento y los demás se agrupan en «Otros». El histórico no trae localidad, barrio, UPZ, género ni edad (0 %).</p>";
  }

  // Campos del formulario que se miden en «Calidad de datos». [nombre, valor, opcional, aplica a…]
  var CAMPOS = [
    ["Nombre artístico", function (i, v) { return v.nombreArtistico; }],
    ["Documento", function (i, v) { return v.documento; }],
    ["Edad", function (i, v) { return v.edad; }],
    ["Identidad de género", function (i, v) { return v.genero; }],
    ["Enfoque diferencial", function (i, v) { return v.enfoque; }, true],
    ["Discapacidad", function (i, v) { return v.discapacidad; }],
    ["Localidad de residencia", function (i, v) { return v.localidad || i.localidad; }],
    ["Barrio", function (i, v) { return v.barrio; }],
    ["UPZ (si vive en Kennedy)", function (i, v) { return v.upz; }, false, function (i) { return loc(i) === "Kennedy"; }],
    ["Quién expide el soporte de residencia", function (i, v) { return v.certEmisor; }],
    ["Fecha de expedición del soporte", function (i, v) { return v.certFecha; }],
    ["Elementos", function (i, v) { return (v.elementos || []).length ? "x" : ""; }],
    ["Categoría", function (i, v) { return v.categoria; }],
    ["Integrantes", function (i, v) { return v.integrantes; }],
    ["Año de inicio", function (i, v) { return v.anioInicio; }],
    ["Autorización del representante (si es menor)", function (i, v) { return v.autorizacionRepresentante ? "x" : ""; }, false, function (i) { return Number(d(i).edad) < 18; }],
    ["Alcance digital", function (i, v) { return v.alcance; }, true],
    ["Redes", function (i, v) { return v.redes; }, true],
    ["Soporte de trayectoria", function (i, v) { return v.soporte; }, true],
    ["Resumen de trayectoria", function (i, v) { return v.trayectoria; }, true]
  ];
  function tCalidad(lista, ctx) {
    var n = lista.length, cat = ctx.cat;
    var campos = medidores(CAMPOS.map(function (c) {
      var base = c[3] ? lista.filter(c[3]) : lista;
      return { nombre: c[0], opc: !!c[2], total: base.length, ok: base.filter(function (i) { var v = c[1](i, d(i)); return v !== "" && v != null; }).length };
    }).filter(function (f) { return f.total > 0; }));
    var docs = medidores(cat.documentos.map(function (x) {
      return { nombre: x.nombre, opc: !x.obligatorio, total: n, ok: lista.filter(function (i) { return i.documentos && i.documentos[x.tipo]; }).length };
    }));
    var av = avisos(lista, ctx);
    return intro("Qué tan completos llegan los datos y qué reglas se están cumpliendo. Lo que sale en «Revisar» conviene corregirlo antes de analizar.") +
      '<div class="an-g2">' +
      tarjeta("campos", "Campos del formulario", "Porcentaje de inscripciones con cada dato diligenciado", campos, "", "OE1") +
      '<div class="an-col">' + tarjeta("docs", "Documentos cargados", "Los obligatorios deberían estar al 100 %", docs, "", "OE1") +
      '<section class="card an-card"><div class="an-ch"><div><span class="an-k">Reglas</span><h3>Reglas de consistencia</h3><p class="an-sub">Controles que el sistema revisa sobre los datos</p></div></div>' + avisosHtml(av.lista) + "</section></div></div>" +
      '<p class="an-nota">Los campos opcionales no se marcan como pendientes. «Sin dato» en los gráficos significa que ese campo llegó vacío.</p>';
  }

  var TABS = [["resumen", "Resumen", tResumen], ["revision", "Revisión", tRevision], ["perfil", "Perfil", tPerfil], ["territorio", "Territorio", tTerritorio], ["historico", "Histórico", tHistorico], ["calidad", "Calidad de datos", tCalidad]];

  // ---------- panel completo ----------
  function selector(k, etiqueta, opciones) {
    return '<label class="an-f"><span>' + esc(etiqueta) + '</span><select class="in" data-an="f" data-k="' + k + '">' + opciones.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (String(S[k]) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("") + "</select></label>";
  }
  function filtros(total, visibles, cat) {
    return '<div class="an-filtros" role="group" aria-label="Filtros del panel">' +
      selector("estado", "Estado", [["todos", "Todos"], ["inscrito", "Por revisar"], ["aprobadas", "Habilitadas y ganadoras"], ["habilitado", "Solo habilitadas"], ["ganador", "Solo ganadoras"], ["inhabilitado", "Inhabilitadas"]]) +
      selector("elemento", "Elemento", [["", "Todos"]].concat(cat.elementos.map(function (x) { return [x, x]; }))) +
      selector("categoria", "Categoría", [["", "Todas"]].concat(cat.categorias.map(function (x) { return [x, x]; }))) +
      selector("residencia", "Dice vivir en", [["todas", "Cualquier lugar"], ["kennedy", "Kennedy"], ["otras", "Otras localidades"]]) +
      selector("verificacion", "Residencia", [["todas", "Todas"], ["verificada", "Verificada"], ["pendiente", "Pendiente"], ["no_verificada", "No verificada"], ["sin", "Sin verificar"]]) +
      selector("periodo", "Período", [["todo", "Todo"], ["7", "Últimos 7 días"], ["14", "Últimos 14 días"], ["30", "Últimos 30 días"]]) +
      '<div class="an-fr"><span class="an-cuenta" role="status">Mostrando <b>' + visibles + "</b> de " + total + " inscripciones</span>" +
      (hayFiltros() ? '<button type="button" class="btn sec mini" data-an="limpiar">Quitar filtros</button>' : "") + "</div></div>";
  }
  function pestanas() {
    return '<div class="an-tabs" role="tablist" aria-label="Secciones del tablero">' + TABS.map(function (t) {
      return '<button type="button" role="tab" data-an="tab" data-v="' + t[0] + '" aria-selected="' + (S.tab === t[0]) + '" class="' + (S.tab === t[0] ? "on" : "") + '">' + t[1] + "</button>";
    }).join("") + "</div>";
  }
  function panel(todas, hist, cat) {
    var lista = filtrar(todas), ctx = { cat: cat, hist: hist, todas: todas, cod: codigos(todas), dirs: direcciones(todas) };
    var tab = TABS.filter(function (t) { return t[0] === S.tab; })[0] || TABS[0];
    var cuerpo = !todas.length ? '<div class="card"><p class="vacio">Todavía no hay inscripciones enviadas: el tablero se llena cuando llegue la primera.</p></div>'
      : !lista.length ? '<div class="card"><p class="vacio">Ninguna inscripción coincide con los filtros.</p><button type="button" class="btn sec mini" data-an="limpiar">Quitar filtros</button></div>'
      : tab[2](lista, ctx);
    return filtros(todas.length, lista.length, cat) + pestanas() + '<div class="an-contenido" role="tabpanel">' + cuerpo + "</div>";
  }

  // ---------- cifras públicas agregadas (sección «Quiénes somos») ----------
  // Solo agregados del histórico; los grupos pequeños se agrupan. No hay nombres, documentos ni direcciones.
  function publico(h) {
    if (!h || !h.porEdicion) return "";
    var ed = columnas(h.porEdicion, { unidad: "Registros", cabecera: "Año", sinPct: true });
    var el = barras(h.porElemento, { total: h.total, unidad: "Registros", cabecera: "Elemento" });
    var est = segmentada([
      { nombre: "Habilitados", n: h.habilitados, color: C.est.habilitado },
      { nombre: "Ganadores", n: h.ganadores, color: C.est.ganador, txt: "#0b0b0b" },
      { nombre: "Inhabilitados", n: h.inhabilitados, color: C.est.inhabilitado }]);
    var gan = h.ganadoresPorElemento ? barras(h.ganadoresPorElemento.filter(function (p) { return p[1] > 0; }), { total: h.ganadores, unidad: "Ganadores", cabecera: "Elemento", color: C.est.ganador }) : null;
    return '<p class="ceja" style="margin-top:38px">El histórico en datos</p>' +
      '<p class="an-intro">Cifras reales de los festivales (2017, 2022, 2023 y 2026), depuradas por el equipo de analítica. Son agregados: no incluyen nombres.</p>' +
      '<div class="an-g2">' +
      tarjeta("pub-ed", "¿Cuántos registros hubo por año?", "Participaciones registradas en cada edición", ed, "", "Ediciones") +
      tarjeta("pub-est", "¿Cómo quedaron los registros?", "Habilitados, ganadores e inhabilitados", est, "", "Estado") +
      tarjeta("pub-el", "¿Qué elementos participan?", "Registros por elemento del Hip Hop", el, "", "Elementos") +
      tarjeta("pub-gan", "¿En qué elementos ganan?", "Ganadores por elemento", gan, "", "Elementos") + "</div>" +
      '<p class="an-nota">Lo que todavía no sabemos: el histórico no trae localidad, género ni edad, por eso hoy no se puede medir cuántas mujeres participan ni de qué barrios vienen. El formulario nuevo sí recoge esos datos. Fuente: base del Consejo Local de Cultura de Kennedy, depurada por el equipo.</p>';
  }

  // ---------- exportación anonimizada (para Power BI o para compartir) ----------
  // Sin nombre, documento, dirección, barrio, enfoque diferencial ni discapacidad. La edad va en rangos.
  function matrizAnonima(todas) {
    var cod = codigos(todas), m = [["Código", "Fecha", "Estado", "Verificación de residencia", "Elementos", "Categoría", "Rango de edad", "Género", "Localidad declarada", "UPZ", "Integrantes", "Años de trayectoria", "Alcance digital"]];
    todas.forEach(function (i) {
      var v = d(i), a = aniosTray(i);
      m.push([cod[i.id], i.fecha, NOMBRE_EST[i.estado] || i.estado, NOMBRE_VER[estadoVer(i)], elems(i).join(" / "), v.categoria || "Sin dato", v.edad ? rangoEdad(v.edad) : "Sin dato", v.genero || "Sin dato", loc(i) || "Sin dato", v.upz || "Sin dato", v.integrantes || 1, a == null ? "Sin dato" : bandaTrayectoria(a), bandaAlcance(v.alcance)]);
    });
    return m;
  }

  // ---------- cuadro flotante, ajuste de etiquetas y eventos ----------
  var tipEl = null;
  function tipNodo() {
    if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "an-tip"; tipEl.setAttribute("role", "tooltip"); tipEl.hidden = true; document.body.appendChild(tipEl); }
    return tipEl;
  }
  function ocultar() { if (tipEl) tipEl.hidden = true; }
  function mostrar(el, x, y) {
    var datos; try { datos = JSON.parse(el.getAttribute("data-tip")); } catch (err) { return; }
    var t = tipNodo(); t.textContent = "";
    var h = document.createElement("div"); h.className = "an-tt"; h.textContent = datos[0]; t.appendChild(h);
    datos.slice(1).forEach(function (r) {
      var f = document.createElement("div"); f.className = "an-tr";
      var k = document.createElement("i"); if (r[0]) k.style.background = r[0]; else k.className = "sin";
      var v = document.createElement("b"); v.textContent = r[2];
      var l = document.createElement("span"); l.textContent = r[1];
      f.appendChild(k); f.appendChild(v); f.appendChild(l); t.appendChild(f);
    });
    t.hidden = false;
    var w = t.offsetWidth, hh = t.offsetHeight;
    var px = Math.max(8, Math.min(x + 14, window.innerWidth - w - 8));
    var py = y + 18 + hh > window.innerHeight - 8 ? Math.max(8, y - hh - 12) : y + 18;
    t.style.left = px + "px"; t.style.top = py + "px";
  }
  // Oculta la etiqueta de un bloque cuando no cabe (no se recorta: se omite y queda en el cuadro y en la tabla).
  function ajustar() {
    document.querySelectorAll(".an-sg").forEach(function (sg) {
      var l = sg.querySelector(".an-sl"); if (!l) return;
      l.style.visibility = "visible";
      if (l.offsetWidth + 14 > sg.clientWidth) l.style.visibility = "hidden";
    });
  }
  function conservarPosicion(fn) { var y = window.scrollY; fn(); window.scrollTo(0, y); }
  function descargarCsv(filas, nombre) {
    var texto = filas.map(function (f) { return f.map(function (c) { return '"' + String(c == null ? "" : c).replace(/"/g, '""') + '"'; }).join(";"); }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + texto], { type: "text/csv;charset=utf-8" })); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  document.addEventListener("pointermove", function (ev) { var el = ev.target.closest ? ev.target.closest("[data-tip]") : null; if (el) mostrar(el, ev.clientX, ev.clientY); else ocultar(); });
  document.addEventListener("pointerdown", function (ev) { var el = ev.target.closest ? ev.target.closest("[data-tip]") : null; if (el) mostrar(el, ev.clientX, ev.clientY); });
  document.addEventListener("focusin", function (ev) { var el = ev.target.closest ? ev.target.closest("[data-tip]") : null; if (el) { var r = el.getBoundingClientRect(); mostrar(el, r.left + Math.min(r.width, 160) / 2, r.bottom - 6); } });
  document.addEventListener("focusout", ocultar);
  window.addEventListener("scroll", ocultar, { passive: true });
  window.addEventListener("resize", ajustar);
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") ocultar(); });
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest ? ev.target.closest("[data-an]") : null;
    if (!b || b.tagName === "SELECT") return;
    var a = b.getAttribute("data-an");
    if (a === "tab") { S.tab = b.getAttribute("data-v"); conservarPosicion(repintar); var t = document.querySelector('[data-an=tab][data-v="' + S.tab + '"]'); if (t) t.focus(); }
    else if (a === "ir") {
      S.tab = b.getAttribute("data-tab");
      if (b.getAttribute("data-estado")) S.estado = b.getAttribute("data-estado");
      if (b.getAttribute("data-ver")) S.verificacion = b.getAttribute("data-ver");
      repintar();
      var barra = document.querySelector(".an-filtros"); if (barra && barra.scrollIntoView) barra.scrollIntoView({ block: "start" });
    }
    else if (a === "tabla") { var id = b.getAttribute("data-id"); S.tablas[id] = !S.tablas[id]; conservarPosicion(repintar); var n = document.querySelector('[data-an=tabla][data-id="' + id + '"]'); if (n) n.focus(); }
    else if (a === "limpiar") { limpiar(); conservarPosicion(repintar); }
    else if (a === "csv-casos" && casosCsv) descargarCsv(casosCsv, "casos-para-verificar-anonimo-" + hoy() + ".csv");
  });
  document.addEventListener("change", function (ev) {
    var s = ev.target;
    if (s.matches && s.matches("[data-an=f]")) {
      var k = s.getAttribute("data-k"); S[k] = s.value; conservarPosicion(repintar);
      var n = document.querySelector('[data-an=f][data-k="' + k + '"]'); if (n) n.focus();
    }
  });
  function observar() {
    var v = document.getElementById("vista"); if (!v || !window.MutationObserver) return;
    new MutationObserver(function () { ocultar(); ajustar(); }).observe(v, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", observar); else observar();

  return {
    panel: panel,
    publico: publico,
    filtrar: filtrar,
    pestana: function () { return S.tab; },
    codigos: codigos,
    matrizAnonima: matrizAnonima,
    estadoVerificacion: estadoVer,
    enlazar: function (fn) { repintar = fn; },
    reiniciar: function () { limpiar(); S.tab = "resumen"; S.tablas = {}; }
  };
})();
