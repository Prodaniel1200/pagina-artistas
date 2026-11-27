/* ==========================================================================
   LISTA DE VERIFICACIÓN DE REQUISITOS
   --------------------------------------------------------------------------
   Define los requisitos que el operador revisa en cada inscripción y calcula el
   resultado final: «Cumple», «No cumple» o «Revisión incompleta».

   Prerrequisito: un requisito ligado a un documento (o al enlace del show) no se
   puede marcar «Cumple» ni «No cumple» hasta que el operador abra ese documento.
   Los requisitos automáticos los calcula el sistema.

   Lo usan app.js (ventana de revisión) y excel-inscripciones.js (columna de resultado).
   ========================================================================== */
window.HHK = window.HHK || {};

HHK.requisitos = (function () {
  // doc: tipo de documento que hay que abrir antes de marcar ("show" = enlace del show en vivo).
  var LISTA = [
    { clave: "identidad", doc: "identidad", texto: "Documento de identidad legible; el nombre y el número coinciden con los del formulario." },
    { clave: "edad", doc: "identidad", texto: "La edad coincide con el documento. Si es menor de edad, marcó la autorización de su representante." },
    { clave: "residencia", doc: "residencia", texto: "Soporte de residencia a nombre del artista, de un barrio de Kennedy, expedido por la JAC o declaración juramentada y con fecha reciente." },
    { clave: "hoja_vida", doc: "hoja_vida", texto: "La hoja de vida artística muestra una trayectoria acorde con la categoría a la que se postula." },
    { clave: "stage_plot", doc: "stage_plot", opcional: true, texto: "Stage plot claro, si la propuesta lo necesita." },
    { clave: "show", doc: "show", texto: "El enlace del show en vivo abre y muestra una presentación del artista." },
    { clave: "duplicidad", auto: true, texto: "No tiene otra inscripción activa en otra localidad." },
    { clave: "datos", auto: true, texto: "Aceptó el tratamiento de sus datos personales." }
  ];
  var NOMBRE = { cumple: "Cumple", no_cumple: "No cumple", incompleta: "Revisión incompleta", sin_revisar: "Sin revisar" };

  function valorAuto(clave, insc) {
    var d = insc.datos || {}, rev = insc.revision || {};
    if (clave === "datos") return d.consentimiento ? "cumple" : "no_cumple";
    if (clave === "duplicidad") return (rev.items && rev.items.duplicidad && rev.items.duplicidad.valor) || "";
    return "";
  }
  function valor(req, insc, borrador) {
    if (req.auto) return (borrador && borrador.items[req.clave] && borrador.items[req.clave].valor) || valorAuto(req.clave, insc);
    var r = borrador || insc.revision || {};
    var v = (r.items && r.items[req.clave] && r.items[req.clave].valor) || "";
    // Si el documento opcional no se cargó, el requisito no aplica.
    if (!v && req.opcional && !disponible(req, insc)) v = "no_aplica";
    return v;
  }
  // ¿El operador ya abrió el documento del que depende el requisito?
  function abierto(req, insc, borrador) {
    if (!req.doc) return true;
    var r = borrador || insc.revision || {};
    return (r.abiertos || []).indexOf(req.doc) >= 0;
  }
  // ¿Existe el documento o el enlace?
  function disponible(req, insc) {
    if (!req.doc) return true;
    if (req.doc === "show") return !!(insc.datos && insc.datos.showEnVivo);
    return !!(insc.documentos && insc.documentos[req.doc]);
  }

  // Resultado de la revisión.
  function evaluar(insc, borrador) {
    var r = borrador || insc.revision;
    var vals = LISTA.map(function (req) { return { req: req, v: valor(req, insc, borrador) }; });
    var revisados = vals.filter(function (x) { return x.v; }).length;
    var fallan = vals.filter(function (x) { return x.v === "no_cumple"; });
    var faltan = vals.filter(function (x) { return !x.v; });
    var resultado = fallan.length ? "no_cumple" : faltan.length ? (r && Object.keys(r.items || {}).length ? "incompleta" : "sin_revisar") : "cumple";
    return {
      resultado: resultado, nombre: NOMBRE[resultado], revisados: revisados, total: LISTA.length,
      fallan: fallan.map(function (x) { return x.req; })
    };
  }
  // Motivo sugerido para la inhabilitación: los requisitos que no se cumplen.
  function motivo(insc, borrador) {
    var r = borrador || insc.revision || {};
    return evaluar(insc, borrador).fallan.map(function (req) {
      var nota = r.items && r.items[req.clave] && r.items[req.clave].nota;
      return "No cumple: " + req.texto.replace(/\.$/, "") + (nota ? " (" + nota + ")" : "") + ".";
    }).join(" ");
  }

  return { lista: LISTA, nombre: NOMBRE, valor: valor, abierto: abierto, disponible: disponible, evaluar: evaluar, motivo: motivo };
})();
