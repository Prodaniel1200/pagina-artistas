/* ==========================================================================
   DATOS DE DEMOSTRACIÓN AMPLIADOS (solo para probar el panel del operador)
   --------------------------------------------------------------------------
   Con 4 inscripciones de prueba los gráficos del panel casi no se ven. Este archivo
   agrega 40 inscripciones FICTICIAS más (nombres, documentos y fechas inventados).

   Para quitarlas: en js/config.js ponga DEMO_AMPLIADA: false (o borre este archivo y su
   <script> en index.html). Para que el navegador las cargue, pulse
   «Restaurar datos de prueba» al pie de la página.

   Cada fila compacta se lee así (campos separados por "|"):
     elementos | categoría | género | edad | barrio | UPZ | localidad | enfoque | discapacidad |
     integrantes | año de inicio | estado | día (0 = 26 oct 2026) | documentos cargados
   La verificación de residencia, el certificado y las direcciones se generan por regla (ver abajo).
   Códigos:
     elementos: R rap · B break dance · D DJ · G graffiti · F freestyle · K conocimiento ·
                X beat box · M beatmaking · P productor · E emprendimiento · C medio de comunicación
     categoría: e emergentes · m mediana · l larga · y leyendas
     género:    F femenino · M masculino · N no binario · - prefiero no decirlo
     enfoque:   0 ninguno · N negro · I indígena · Z raizal
     discapacidad: 0 ninguna · F física · A auditiva · V visual
     estado:    i inscrito · h habilitado · x inhabilitado · g ganador
     documentos: i identidad · r residencia · h hoja de vida · s stage plot
   ========================================================================== */
window.HHK = window.HHK || {};

(function () {
  if (!HHK.config || HHK.config.DEMO_AMPLIADA === false || !HHK.semilla) return;

  var ELEM = { R: "Rap", B: "Break dance", D: "DJ", G: "Graffiti", F: "Freestyle", K: "Conocimiento", X: "Beat box",
               M: "Beatmaking", P: "Productor musical", E: "Emprendimiento", C: "Medio de comunicación" };
  var CAT = { e: "Emergentes", m: "Mediana trayectoria", l: "Larga trayectoria", y: "Leyendas locales" };
  var GEN = { F: "Femenino", M: "Masculino", N: "No binario", "-": "Prefiero no decirlo" };
  var ENF = { "0": "Ninguno", N: "Negro", I: "Indígena", Z: "Raizal" };
  var DIS = { "0": "Ninguna", F: "Física", A: "Auditiva", V: "Visual" };
  var EST = { i: "inscrito", h: "habilitado", x: "inhabilitado", g: "ganador" };
  var DOC = { i: "identidad", r: "residencia", h: "hoja_vida", s: "stage_plot" };
  var PREFIJO = { R: "MC", B: "B-Boy", D: "DJ", G: "Writer", F: "Free", K: "Voz", X: "Beat", M: "Beat", P: "Prod", E: "Crew", C: "Radio" };
  var MOTIVOS = [
    "Reside fuera de la localidad de Kennedy.",
    "No adjuntó el certificado de residencia.",
    "Documento de identidad ilegible.",
    "Reside fuera de la localidad de Kennedy."
  ];

  var FILAS = [
    "R|e|M|17|Patio Bonito|Patio Bonito|Kennedy|0|0|1|2024|h|0|irh",
    "R|e|F|22|Castilla|Castilla|Kennedy|0|0|1|2023|h|0|irh",
    "B|e|M|15|Timiza|Timiza|Kennedy|0|0|5|2024|h|1|irh",
    "R|m|M|29|Carvajal|Carvajal|Kennedy|N|0|1|2016|h|1|irh",
    "D|m|M|34|Kennedy Central|Kennedy Central|Kennedy|0|0|1|2012|g|2|irhs",
    "F|e|M|19|Britalia|Gran Britalia|Kennedy|0|0|1|2022|h|2|irh",
    "G|e|F|24|Bavaria|Bavaria|Kennedy|0|0|3|2021|i|3|irh",
    "R|l|M|41|Patio Bonito|Patio Bonito|Kennedy|0|0|4|2005|h|3|irhs",
    "R|e|F|20|Corabastos|Corabastos|Kennedy|0|0|1|2023|i|4|ih",
    "B|m|F|27|Castilla|Castilla|Kennedy|0|0|6|2015|h|4|irh",
    "X|e|M|18|Timiza|Timiza|Kennedy|0|0|1|2024|h|5|irh",
    "R|y|M|46|Carvajal|Carvajal|Kennedy|N|F|3|1998|g|5|irhs",
    "K|m|N|31|Patio Bonito|Patio Bonito|Kennedy|0|0|1|2014|h|6|irh",
    "R|e|M|16|Tintal|Tintal Norte|Kennedy|0|0|2|2025|i|6|irh",
    "M|e|M|23|Castilla|Castilla|Kennedy|0|0|1|2022|h|7|irh",
    "R|m|F|26|Bosa Centro||Bosa|0|0|1|2018|x|7|irh",
    "D|e|M|21|Timiza|Timiza|Kennedy|0|0|1|2022|i|8|i",
    "F|m|M|30|Britalia|Gran Britalia|Kennedy|I|0|1|2015|h|8|irh",
    "R|e|F|19|Patio Bonito|Patio Bonito|Kennedy|0|0|2|2023|h|9|irh",
    "G|m|M|35|Kennedy Central|Kennedy Central|Kennedy|0|0|5|2010|i|9|irh",
    "B|e|M|14|Bavaria|Bavaria|Kennedy|0|0|4|2025|i|10|irh",
    "R|l|M|39|Corabastos|Corabastos|Kennedy|0|A|1|2006|h|10|irh",
    "P|m|M|28|Castilla|Castilla|Kennedy|0|0|1|2016|h|11|irh",
    "R|e|N|22|Américas|Américas|Kennedy|0|0|1|2023|h|12|irh",
    "E|e|F|25|Timiza|Timiza|Kennedy|0|0|2|2022|i|12|ir",
    "R|e|M|20|Fontibón Centro||Fontibón|0|0|1|2023|x|13|irh",
    "B|m|F|32|Carvajal|Carvajal|Kennedy|Z|0|8|2013|h|13|irh",
    "R|e|M|18|Patio Bonito|Patio Bonito|Kennedy|0|0|1|2024|x|14|ih",
    "C|e|F|27|Castilla|Castilla|Kennedy|0|0|2|2020|h|14|irh",
    "D|l|M|44|Britalia|Gran Britalia|Kennedy|0|0|1|2002|h|15|irh",
    "R|e|-|21|Timiza|Timiza|Kennedy|0|0|1|2023|i|18|irh",
    "F|e|M|17|Patio Bonito|Patio Bonito|Kennedy|0|0|1|2025|i|19|irh",
    "R|m|M|33|Puente Aranda||Puente Aranda|0|0|1|2014|x|21|irh",
    "B|e|F|19|Kennedy Central|Kennedy Central|Kennedy|0|0|3|2023|i|20|irh",
    "R|e|M|24|Ciudad Bolívar||Ciudad Bolívar|0|0|1|2021|h|22|irh",
    "G|e|M|26|Timiza|Timiza|Kennedy|0|0|2|2022|i|24|irh",
    "RF|e|F|23|Patio Bonito|Patio Bonito|Kennedy|0|0|1|2022|h|23|irh",
    "RB|m|M|36|Castilla|Castilla|Kennedy|0|0|7|2009|i|24|irh",
    "R|e|M|27|Castilla||Kennedy|0|0|1|2022|i|22|irh",
    "F|e|F|21|Timiza||Kennedy|0|0|1|2023|h|23|irh"
  ];

  // Dos inscripciones comparten dirección (indicio «misma dirección con varios documentos»).
  var DIR_COMPARTIDA = { 12: "Carrera 78 # 38-20 Sur", 13: "Carrera 78 # 38-20 Sur" };
  var base = Date.UTC(2026, 9, 26);
  function fecha(d) { return new Date(base + d * 864e5).toISOString().slice(0, 10); }
  function pad(n, k) { n = String(n); while (n.length < k) n = "0" + n; return n; }

  var motivo = 0;
  FILAS.forEach(function (fila, n) {
    var c = fila.split("|"), k = n + 5;
    var edad = Number(c[3]), est = EST[c[11]], docs = {}, motivoActual = "";
    c[13].split("").forEach(function (l) { docs[DOC[l]] = { nombre: DOC[l] + "-demo.pdf", tamano: 150000, fecha: fecha(Number(c[12])) }; });
    HHK.semilla.inscripciones.push({
      id: "i-demo-" + k, usuarioId: "demo-" + k, estado: est,
      motivo: est === "inhabilitado" ? (motivoActual = MOTIVOS[motivo++ % MOTIVOS.length]) : "",
      // Verificación de residencia: la mayoría de las aprobadas ya está verificada; algunas quedan pendientes.
      verificacion: est === "inhabilitado"
        ? { estado: /resid/i.test(motivoActual) ? "no_verificada" : "pendiente", fecha: fecha(Number(c[12]) + 1), por: "Operador de prueba", nota: "" }
        : (est === "habilitado" || est === "ganador") && k % 5 !== 0
          ? { estado: "verificada", fecha: fecha(Number(c[12]) + 1), por: "Operador de prueba", nota: "" }
          : { estado: "pendiente", fecha: "", por: "", nota: "" },
      fecha: fecha(Number(c[12])), localidad: "Kennedy",
      datos: {
        nombres: "Persona", apellidos: "Ejemplo " + k,
        nombreArtistico: PREFIJO[c[0].charAt(0)] + " Ejemplo " + k,
        tipoId: edad < 18 ? "Tarjeta de identidad" : "Cédula de ciudadanía",
        documento: "10020" + pad(k, 3), edad: edad, nacionalidad: "Colombiana",
        discapacidad: DIS[c[8]], genero: GEN[c[2]], enfoque: ENF[c[7]],
        direccion: DIR_COMPARTIDA[k] || "Calle " + (k + 10) + " # 5-" + k + " (ejemplo)", barrio: c[4], upz: c[5], localidad: c[6],
        certEmisor: k % 3 === 0 ? "Declaración juramentada" : "Junta de Acción Comunal",
        certFecha: fecha(Number(c[12]) - (k % 7 === 0 ? 400 : 20 + k)),
        alcance: (k * 137) % 5000, autorizacionRepresentante: edad < 18,
        elementos: c[0].split("").map(function (l) { return ELEM[l]; }),
        categoria: CAT[c[1]], integrantes: Number(c[9]),
        redes: k % 3 !== 0 ? "https://redes.ejemplo/" + k : "",
        showEnVivo: k % 6 !== 0 ? "https://video.ejemplo/show-" + k : "",
        anioInicio: Number(c[10]),
        trayectoria: k % 2 === 0 ? "Resumen de trayectoria de ejemplo." : "",
        soporte: k % 4 === 0 ? "https://soporte.ejemplo/" + k : "",
        consentimiento: true
      },
      documentos: docs
    });
  });
})();
