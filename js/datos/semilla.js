/* ==========================================================================
   DATOS DE PRUEBA (semilla)
   - Catálogos: salen del Excel de variables entregado por el colectivo.
   - Histórico: cifras agregadas reales del histórico 2017–2026 (sin nombres).
   - Usuarios e inscripciones: FICTICIOS, solo para probar el flujo.
   ========================================================================== */
window.HHK = window.HHK || {};

HHK.semilla = {
  catalogos: {
    convocatoria: { id: "conv-kennedy-demo", nombre: "Festival local de hip hop · Kennedy", localidad: "Kennedy", estado: "abierta" },
    categorias: ["Emergentes", "Mediana trayectoria", "Larga trayectoria", "Leyendas locales"],
    elementos: ["Rap", "Break dance", "DJ", "Graffiti", "Freestyle", "Conocimiento", "Beat box", "Beatmaking",
                "Productor musical", "Booker", "Manager", "Emprendimiento", "Medio de comunicación"],
    tiposId: ["Cédula de ciudadanía", "Cédula de extranjería", "Tarjeta de identidad", "Otro"],
    generos: ["Femenino", "Masculino", "No binario", "Prefiero no decirlo"],
    enfoques: ["Ninguno", "Negro", "Palenquero", "Raizal", "Indígena", "Población Rrom"],
    discapacidades: ["Ninguna", "Física", "Visual", "Auditiva", "Cognitiva", "Psicosocial", "Múltiple", "Prefiero no decirlo"],
    localidades: ["Usaquén", "Chapinero", "Santa Fe", "San Cristóbal", "Usme", "Tunjuelito", "Bosa", "Kennedy", "Fontibón",
                  "Engativá", "Suba", "Barrios Unidos", "Teusaquillo", "Los Mártires", "Antonio Nariño", "Puente Aranda",
                  "La Candelaria", "Rafael Uribe Uribe", "Ciudad Bolívar", "Sumapaz"],
    // UPZ de la localidad de Kennedy (lista cerrada: evita «patio bonito» / «Patio Bonito» como dos valores
    // y permite detectar a quien dice vivir en Kennedy con una UPZ de otra localidad).
    upzKennedy: ["Américas", "Bavaria", "Calandaima", "Carvajal", "Castilla", "Corabastos", "Gran Britalia",
                 "Kennedy Central", "Las Margaritas", "Patio Bonito", "Timiza", "Tintal Norte"],
    // Quién expide el soporte de residencia (Hoja1 del Consejo: certificado o declaración juramentada).
    emisoresResidencia: ["Junta de Acción Comunal", "Declaración juramentada", "Otro"],
    documentos: [
      { tipo: "identidad", nombre: "Documento de identidad", obligatorio: true },
      { tipo: "residencia", nombre: "Certificado de residencia", obligatorio: true },
      { tipo: "hoja_vida", nombre: "Hoja de vida artística o brochure", obligatorio: true },
      { tipo: "stage_plot", nombre: "Stage plot (si aplica)", obligatorio: false }
    ]
  },

  // Cifras reales del histórico entregado por el colectivo («variables SISTEMA DE FESTIVALES.xlsx», 216 registros),
  // ya depuradas por el equipo (tablas 6 a 9 del Segundo avance). Solo agregados: sin nombres.
  historico: {
    total: 216, unicos: 189, repetidas: 27,
    habilitados: 159, ganadores: 47, inhabilitados: 10,
    porEdicion: [["2017", 13], ["2022", 53], ["2023", 109], ["2026", 41]],
    // [año, ganadores, habilitados, inhabilitados]
    porEdicionEstado: [["2017", 13, 0, 0], ["2022", 21, 29, 3], ["2023", 0, 102, 7], ["2026", 13, 28, 0]],
    porElemento: [["Rap", 140], ["Audiovisual", 16], ["Break dance", 15], ["Freestyle", 13], ["DJ", 12],
                  ["Ilustración", 8], ["Quinto elemento", 7], ["Graffiti", 5]],
    ganadoresPorElemento: [["Rap", 29], ["Break dance", 8], ["Graffiti", 4], ["Freestyle", 3], ["DJ", 3],
                           ["Audiovisual", 0], ["Ilustración", 0], ["Quinto elemento", 0]],
    // En el histórico la «categoría» mezcla trayectoria con modalidad (B girls, DJ rap, Show de escuelas…).
    porCategoria: [["Larga trayectoria", 64], ["Emergentes", 58], ["Sin dato", 52], ["Mediana", 8], ["B girls", 7],
                   ["Leyendas distrital", 7], ["Show de escuelas", 5], ["Leyendas locales", 5], ["DJ rap", 4],
                   ["B boys", 2], ["DJ break dance", 2], ["DJ freestyle / Única propuesta", 2]],
    // Calidad de la base original (tabla 6): registros con el campo vacío o por confirmar.
    calidad: {
      porConfirmar: 88,
      vacios: [["Categoría vacía", 52], ["Contrato y operador vacíos", 94], ["Nombre artístico vacío", 41], ["Contratos 2017 autogenerados", 13]],
      sinCobertura: ["Localidad de residencia", "Barrio y UPZ", "Género", "Edad"]
    }
  },

  // Cuentas de demostración (contraseña: demo1234).
  usuarios: [
    { id: "u-artista", nombre: "Artista de prueba", correo: "artista@demo.co", clave: "demo1234", rol: "artista" },
    { id: "u-jurado", nombre: "Juradx de prueba", correo: "juradx@demo.co", clave: "demo1234", rol: "juradx" },
    { id: "u-operador", nombre: "Operador de prueba", correo: "operador@demo.co", clave: "demo1234", rol: "operador" }
  ],

  // Inscripciones ficticias para que el panel no abra vacío.
  inscripciones: [
    { id: "i-1", usuarioId: "x1", estado: "habilitado", motivo: "", fecha: "2026-11-02", localidad: "Kennedy",
      datos: { nombres: "Persona", apellidos: "Ejemplo Uno", nombreArtistico: "MC Ejemplo", documento: "1000000101", edad: 24,
               genero: "Femenino", elementos: ["Rap"], categoria: "Emergentes", localidad: "Kennedy" }, documentos: {} },
    { id: "i-2", usuarioId: "x2", estado: "inscrito", motivo: "", fecha: "2026-11-05", localidad: "Kennedy",
      datos: { nombres: "Persona", apellidos: "Ejemplo Dos", nombreArtistico: "B-Girl Ejemplo", documento: "1000000102", edad: 19,
               genero: "Femenino", elementos: ["Break dance"], categoria: "Emergentes", localidad: "Kennedy" }, documentos: {} },
    { id: "i-3", usuarioId: "x3", estado: "inhabilitado", motivo: "No adjuntó el certificado de residencia.", fecha: "2026-11-06", localidad: "Kennedy",
      datos: { nombres: "Persona", apellidos: "Ejemplo Tres", nombreArtistico: "DJ Ejemplo", documento: "1000000103", edad: 33,
               genero: "Masculino", elementos: ["DJ"], categoria: "Mediana trayectoria", localidad: "Kennedy" }, documentos: {} },
    { id: "i-4", usuarioId: "x4", estado: "inscrito", motivo: "", fecha: "2026-11-08", localidad: "Kennedy",
      datos: { nombres: "Persona", apellidos: "Ejemplo Cuatro", nombreArtistico: "Crew Ejemplo", documento: "1000000104", edad: 41,
               genero: "Masculino", elementos: ["Graffiti", "Rap"], categoria: "Larga trayectoria", localidad: "Kennedy" }, documentos: {} }
  ],

  // Inscripciones activas en OTRAS localidades: sirven para probar la regla de duplicidad.
  // Pruebe el registro con el documento 1000000001.
  otrasLocalidades: [{ documento: "1000000001", localidad: "Bosa" }],

  videos: [
    { elemento: "Rap", titulo: "Categoría emergentes", detalle: "Video de ejemplo · presentación en tarima", dur: "3:42", color: "linear-gradient(135deg,#8E1B2C,#2B0A10)" },
    { elemento: "Break dance", titulo: "Show de escuelas", detalle: "Video de ejemplo · ronda final", dur: "5:10", color: "linear-gradient(135deg,#3A8C9A,#14353B)" },
    { elemento: "Graffiti", titulo: "Mural en vivo", detalle: "Video de ejemplo · proceso de la obra", dur: "2:28", color: "linear-gradient(135deg,#B89A06,#3A3102)" },
    { elemento: "DJ", titulo: "Set en vivo", detalle: "Video de ejemplo · DJ rap", dur: "8:03", color: "linear-gradient(135deg,#4A4D54,#18191C)" },
    { elemento: "Freestyle", titulo: "Batalla", detalle: "Video de ejemplo · cuartos de final", dur: "4:15", color: "linear-gradient(135deg,#5E1220,#1D1E22)" },
    { elemento: "Rap", titulo: "Leyendas locales", detalle: "Video de ejemplo · presentación", dur: "6:47", color: "linear-gradient(135deg,#2E6E79,#1D1E22)" }
  ]
};
