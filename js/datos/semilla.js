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
    // Barrios por UPZ de Kennedy (js/datos/barrios-kennedy.js, listado oficial de barrios por UPZ).
    barriosKennedy: HHK.barriosKennedy || {},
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
      datos: { nombres: "Persona", apellidos: "Ejemplo Uno", nombreArtistico: "MC Ejemplo", documento: "1000000101", showEnVivo: "https://video.ejemplo/show-1", consentimiento: true, edad: 24,
               genero: "Femenino", elementos: ["Rap"], categoria: "Emergentes", localidad: "Kennedy" }, documentos: {} },
    { id: "i-2", usuarioId: "x2", estado: "inscrito", motivo: "", fecha: "2026-11-05", localidad: "Kennedy",
      datos: { nombres: "Persona", apellidos: "Ejemplo Dos", nombreArtistico: "B-Girl Ejemplo", documento: "1000000102", showEnVivo: "https://video.ejemplo/show-2", consentimiento: true, edad: 19,
               genero: "Femenino", elementos: ["Break dance"], categoria: "Emergentes", localidad: "Kennedy" }, documentos: {} },
    { id: "i-3", usuarioId: "x3", estado: "inhabilitado", motivo: "No adjuntó el certificado de residencia.", fecha: "2026-11-06", localidad: "Kennedy",
      datos: { nombres: "Persona", apellidos: "Ejemplo Tres", nombreArtistico: "DJ Ejemplo", documento: "1000000103", showEnVivo: "https://video.ejemplo/show-3", consentimiento: true, edad: 33,
               genero: "Masculino", elementos: ["DJ"], categoria: "Mediana trayectoria", localidad: "Kennedy" }, documentos: {} },
    { id: "i-4", usuarioId: "x4", estado: "inscrito", motivo: "", fecha: "2026-11-08", localidad: "Kennedy",
      datos: { nombres: "Persona", apellidos: "Ejemplo Cuatro", nombreArtistico: "Crew Ejemplo", documento: "1000000104", showEnVivo: "https://video.ejemplo/show-4", consentimiento: true, edad: 41,
               genero: "Masculino", elementos: ["Graffiti", "Rap"], categoria: "Larga trayectoria", localidad: "Kennedy" }, documentos: {} }
  ],

  // Inscripciones activas en OTRAS localidades: sirven para probar la regla de duplicidad.
  // Pruebe el registro con el documento 1000000001.
  otrasLocalidades: [{ documento: "1000000001", localidad: "Bosa" }],

  // Videos de los festivales de hip hop de Kennedy en YouTube (lista entregada por el colectivo: videosfestivales.docx).
  videos: [
    { anio: 2009, yt: "sGz8gpKWXt8", titulo: "Sonido del Bajo Territorio", lugar: "Festival de Kennedy" },
    { anio: 2015, yt: "MuEBsKKQz78", titulo: "Festival 2015", lugar: "Parque El Tintal" },
    { anio: 2017, yt: "RDSSsi-t5V4", titulo: "Festival 2017", lugar: "" },
    { anio: 2017, yt: "hk_w1k78r6U", titulo: "Festival 2017", lugar: "Parque El Tintal" },
    { anio: 2018, yt: "A7ZGfIzxBQc", titulo: "Festival 2018", lugar: "Parque El Tintal" },
    { anio: 2018, yt: "xKbiv0_1Jgc", titulo: "Festival 2018", lugar: "Parque El Tintal" },
    { anio: 2021, yt: "C8zHpRqerQs", titulo: "Festival 2021", lugar: "Alcaldía Local de Kennedy" },
    { anio: 2022, yt: "pAX-WoCxr7Q", titulo: "Festival 2022", lugar: "Alcaldía Local de Kennedy" },
    { anio: 2023, yt: "vVZw-_gC6rM", titulo: "Festival 2023", lugar: "Parque El Tintal" },
    { anio: 2023, yt: "PNSTvZ_K4mI", titulo: "Rueda de prensa del festival 2023", lugar: "" },
    { anio: 2025, yt: "9xiEMLrz4K8", titulo: "Festival primer semestre 2025 · día 1", lugar: "Parque Los Cristales" },
    { anio: 2025, yt: "is3ds28kSyE", titulo: "Festival primer semestre 2025 · día 2", lugar: "Parque Los Cristales" }
  ],

  // Publicaciones en Facebook sobre los festivales (misma lista del colectivo).
  publicaciones: [
    { anio: 2026, titulo: "Noticias de no pago", url: "https://www.facebook.com/share/p/1FQFQfnVDS/" },
    { anio: 2026, titulo: "Componente académico 2026", url: "https://www.facebook.com/share/p/1CJ6gA85Af/" },
    { anio: 2025, titulo: "Festival 2025", url: "https://www.facebook.com/share/p/1EnaLEHhPa/" },
    { anio: 2023, titulo: "Festival 2023", url: "https://www.facebook.com/share/p/18C1D12aSe/" },
    { anio: 2021, titulo: "Denuncias del festival 2021 (parque de la alcaldía local)", url: "https://www.facebook.com/share/p/1PcVSbtj8t/" }
  ]
};
