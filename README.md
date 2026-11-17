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
- **A · Quiénes somos:** espacio para el video institucional y cifras del histórico.
- **B · Registro:** formulario en 5 pasos, validación de documento duplicado, carga de
  documentos, autorización de datos y seguimiento del estado con su motivo.
- **C · Audiovisual:** galería filtrable por elemento.
- **Panel:** el operador habilita, inhabilita (con motivo obligatorio) y marca ganadores;
  ve estadísticas por elemento, género y edad. El juradx ve solo las propuestas habilitadas.

## Estructura

```
hiphop-kennedy/
├── index.html                  Estructura de la página
├── css/styles.css              Estilos y paleta
├── js/
│   ├── config.js               Configuración (aquí se cambia la fuente de datos)
│   ├── api.js                  Puerta única entre pantallas y datos
│   ├── app.js                  Pantallas y navegación
│   └── datos/
│       ├── semilla.js          Catálogos y datos de prueba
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

- En modo local los documentos no se suben: solo se guarda su nombre y tamaño.
- Las contraseñas de prueba se guardan sin cifrar en el navegador. No use datos reales.
- El adaptador REST y el esquema SQL son propuestas sin probar contra un servidor.
- Los textos de "Quiénes somos" y los videos son de ejemplo hasta que el colectivo entregue los suyos.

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
