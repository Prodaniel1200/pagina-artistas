# Hip Hop Kennedy · página de inscripción (prototipo)

Prototipo de la página web para inscribir artistas de hip hop a los festivales de la
localidad de Kennedy. Proyecto del curso de Informática Social, Universidad Católica
de Colombia, 2026.

**No es la plataforma oficial.** Funciona con datos de prueba guardados en el navegador.

## Cómo abrirla

Abra `index.html` con doble clic. No necesita instalar nada ni tener servidor.

Cuentas de prueba (contraseña `demo1234`):

| Tipo de usuario | Correo |
|---|---|
| Artista | artista@demo.co |
| Juradx | juradx@demo.co |
| Institución / Operador | operador@demo.co |

Para probar la regla de duplicidad, registre un artista con el documento `1000000001`.

## Qué hace

- **Inicio:** ingreso por tipo de usuario y creación de cuenta de artista.
- **A · Quiénes somos:** espacio para el video institucional y acceso al histórico.
- **B · Registro:** formulario en 5 pasos, validación de documento duplicado, barrio por UPZ de
  Kennedy (listado oficial), enlace obligatorio de un show en vivo, carga de documentos,
  autorización de datos y seguimiento del estado con su motivo.
- **C · Audiovisual:** videos reales de los festivales de Kennedy (2009–2025), filtrables por año.
- **Histórico (público):** cifras del histórico 2017–2026 y línea de tiempo con videos y
  publicaciones del colectivo. Lo puede ver cualquiera, sin ingresar.
- **Panel del operador:** «Revisar requisitos» abre una ventana con los documentos (se ven en la
  misma página) y la lista de verificación: cada requisito se marca *Cumple* o *No cumple*, y
  antes hay que abrir el documento del que depende (prerrequisito). Solo se puede habilitar si
  todo cumple; si algo no cumple, el motivo se redacta solo. El tablero gráfico y el Excel
  descargable son del equipo de analítica (ver `docs/ANALITICA.md`) y solo los ve el operador.
- **Panel de juradx:** ve las propuestas habilitadas, abre sus documentos y el show en vivo, y
  ve el resultado de la lista de verificación (sin poder cambiarla).

## Estructura

```
hiphop-kennedy/
├── index.html                  Estructura de la página
├── css/styles.css              Estilos y paleta
├── css/analitica.css           Estilos del tablero del operador
├── js/
│   ├── config.js               Configuración (aquí se cambia la fuente de datos)
│   ├── api.js                  Puerta única entre pantallas y datos
│   ├── app.js                  Pantallas y navegación
│   ├── analitica.js            Tablero gráfico del operador e histórico público
│   ├── requisitos.js           Lista de verificación de requisitos (Cumple / No cumple)
│   └── datos/
│       ├── barrios-kennedy.js  Barrios de Kennedy por UPZ (listado oficial)
│       ├── semilla.js          Catálogos y datos de prueba
│       ├── semilla-demo.js     38 inscripciones ficticias para ver el tablero (se apaga en config.js)
│       ├── excel-inscripciones.js  Tabla y descarga .xlsx/.csv de las inscripciones
│       ├── adaptador-local.js  Guarda en el navegador (modo actual)
│       └── adaptador-rest.js   Plantilla para conectar un servidor
├── fonts/                      Tipografías
├── db/esquema.sql              Esquema sugerido de base de datos
└── docs/CONEXION_BASE_DE_DATOS.md
```

## Conectar la base de datos

Lea `docs/CONEXION_BASE_DE_DATOS.md`. En resumen: el servidor ofrece las rutas del
contrato y se cambia `FUENTE_DATOS` en `js/config.js`. Las pantallas no se tocan.

## Limitaciones del prototipo

- En modo local los documentos se guardan en el navegador (IndexedDB): el operador solo ve los
  archivos que se cargaron en ese mismo navegador. Las inscripciones de prueba muestran una
  imagen de ejemplo en lugar del documento.
- Las contraseñas de prueba se guardan sin cifrar en el navegador. No use datos reales.
- El adaptador REST y el esquema SQL son propuestas sin probar contra un servidor.
- El texto y el video institucional de "Quiénes somos" son de ejemplo hasta que el colectivo los entregue.
- Los enlaces de show de las inscripciones de prueba (`video.ejemplo`) son ficticios.

## Origen de los datos

Las cifras del histórico (216 registros, 2017–2026) son reales y agregadas, tomadas del
archivo entregado por el colectivo. Los usuarios e inscripciones son ficticios.

## Verla en línea

Si GitHub Pages está activado en este repositorio (Settings → Pages → rama `main`, carpeta `/root`),
la página queda en https://prodaniel1200.github.io/pagina-artistas/.

## Créditos

- Tipografías bajo SIL Open Font License, tomadas de Google Fonts: Boldonse, Erica One,
  Nothing You Could Do, Smooch Sans y Poppins.
- Parte del código, los textos y el diseño se hicieron con apoyo de IA (Claude) y fueron
  revisados por el equipo.

## Cambios
Ver `docs/CAMBIOS.md`: rondas 1 y 2 del equipo de analítica y ronda 3 (correcciones del Consejo).
