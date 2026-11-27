# Cambios del equipo de analítica

Solo lo que corresponde a la parte de datos. El diseño urbano de la página se conserva.

## A. Hecho antes (ronda 1)
- Panel del operador con gráficos (`js/analitica.js`, `css/analitica.css`): resumen, perfil, territorio, histórico y calidad.
- Filtros que afectan gráficos, tabla y CSV; botón «Ver cifras» en cada gráfico; cuadro flotante al pasar el cursor.
- Avisos automáticos (inscripciones sin revisar, documentos faltantes, documentos repetidos).
- Recomendaciones para «Quiénes somos» y para el panel de juradx (`docs/ANALITICA.md`).

## B. Hecho ahora (ronda 2)
**Panel rehecho en el estilo original:** encabezado «TABLERO» (Boldonse), pestañas como la navegación, números en Erica One, detalles en vino/celeste/amarillo. Organizado por pestañas con «¿Qué hacer ahora?» en el Resumen. La tabla de inscripciones solo aparece en Revisión (muestra 15, con «Mostrar todas»).

**Verificación de residencia (OE3):** estados pendiente / verificada / no verificada con botones en la tabla; indicios; listado anónimo de casos con CSV; meta del 100 %.

**Formulario:** UPZ de Kennedy (lista cerrada de 12), quién expide y fecha del soporte de residencia, año de inicio, alcance digital, autorización del representante para menores.

**Histórico cargado** (`js/datos/semilla.js`): 216 registros, 189 únicos, ganadores por elemento, categorías, calidad de la base original. Visible en la pestaña Histórico y, en agregado, en «Quiénes somos».

**Exportación:** el Excel/CSV incluye UPZ, verificación y soporte; nuevo «Descargar anónimo (CSV)» para compartir o para Power BI.

**Base de datos y API:** `db/esquema.sql` (columnas nuevas, `verificaciones_residencia`, `cambios_estado`, `historico_festivales`, vista `vw_casos_verificacion`), ruta `PATCH /inscripciones/:id/residencia` en `docs/CONEXION_BASE_DE_DATOS.md`, `verificarResidencia` en ambos adaptadores.

**Datos de prueba:** 40 filas ficticias (`semilla-demo.js`, `DEMO_AMPLIADA` en `js/config.js`).

## C. Pendiente / por decidir con el Consejo
- Poner `DEMO_AMPLIADA: false` antes de usar datos reales o mostrarlo.
- Separar «trayectoria» de «modalidad» en las categorías del histórico.
- Campo de orientación sexual (sensible; decidir si se recoge).
- Interfaz para registrar contrato y operador.
- Catálogo barrio→UPZ oficial (Secretaría Distrital de Planeación) y archivo geográfico para mapa.
- Vigencia del soporte de residencia (hoy 180 días, de ejemplo).
- Power BI incrustado: se alimenta del CSV anónimo.
