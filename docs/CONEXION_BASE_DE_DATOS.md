# Cómo conectar la página a la base de datos

La página no sabe de dónde salen los datos. Todas las pantallas llaman a `HHK.api`
(archivo `js/api.js`) y ese objeto apunta a un **adaptador**:

| Adaptador | Archivo | Estado |
|---|---|---|
| Local (datos de prueba en el navegador) | `js/datos/adaptador-local.js` | Funciona. Es el modo actual. |
| REST (servidor propio con base de datos) | `js/datos/adaptador-rest.js` | Plantilla lista, **sin probar contra un servidor**. |

## Pasos para conectar

1. Monten el servidor con las rutas de la tabla de abajo (en el lenguaje que prefieran).
2. En `js/config.js` cambien `FUENTE_DATOS` a `"rest"` y pongan la dirección en `API_URL`.
3. Prueben el flujo completo: ingresar, registrar, cargar documentos, cambiar estado.

No hay que tocar `app.js` ni los estilos. Si su servidor usa otras rutas o nombres de
campos, se ajustan solo en `adaptador-rest.js`.

## Contrato: rutas que espera la página

Todas responden JSON. Cuando hay error, respondan con un código 4xx o 5xx y
`{ "mensaje": "texto para mostrar al usuario" }`.

| Función de `HHK.api` | Método y ruta | Envía | Recibe |
|---|---|---|---|
| `ingresar` | `POST /ingresar` | `{correo, clave, rol}` | `{token, usuario:{id, nombre, correo, rol}}` |
| `crearCuenta` | `POST /cuentas` | `{nombre, correo, clave}` | `{token, usuario}` |
| `sesion` | `GET /sesion` | token | `usuario` |
| `catalogos` | `GET /catalogos` | – | convocatoria, categorías, elementos, localidades, etc. (ver `semilla.js`) |
| `videos` | `GET /videos` | – | lista de videos |
| `verificarDocumento` | `GET /documentos/:documento/verificar` | – | `{duplicado, localidad}` |
| `miInscripcion` | `GET /inscripciones/mia` | token | inscripción o `null` |
| `guardarBorrador` | `PUT /inscripciones/mia` | `{datos}` | inscripción |
| `subirDocumento` | `POST /inscripciones/mia/documentos` | formulario con `tipo` y `archivo` | `{nombre, tamano, fecha}` |
| `enviarInscripcion` | `POST /inscripciones/mia/enviar` | token | inscripción |
| `listarInscripciones` | `GET /inscripciones` | token (operador o juradx) | lista |
| `cambiarEstado` | `PATCH /inscripciones/:id/estado` | `{estado, motivo}` | inscripción |
| `abrirDocumento` | `GET /inscripciones/:id/documentos/:tipo` | token (operador o juradx) | el archivo (PDF o imagen) con `Content-Type` y `Content-Disposition` |
| `guardarRevision` | `PUT /inscripciones/:id/revision` | `{items: {clave: {valor, nota}}, abiertos: [tipos]}` (solo operador) | inscripción con `revision: {items, abiertos, fecha, por}` |
| `publicaciones` | `GET /publicaciones` | – | lista `{anio, titulo, url}` para el histórico público |
| `verificarResidencia` | `PATCH /inscripciones/:id/residencia` | `{estado, nota}` (`pendiente`, `verificada` o `no_verificada`) | inscripción con `verificacion: {estado, fecha, por, nota}` |
| `historico` | `GET /estadisticas/historico` | – | cifras agregadas (forma en `semilla.js`: total, unicos, porEdicionEstado, porElemento, ganadoresPorElemento, porCategoria, calidad) |

El token se envía en la cabecera `Authorization: Bearer <token>`.

### Forma de una inscripción

```json
{
  "id": "i-1", "usuarioId": "u-1", "estado": "inscrito", "motivo": "", "fecha": "2026-11-16", "localidad": "Kennedy",
  "datos": { "nombres": "", "apellidos": "", "nombreArtistico": "", "tipoId": "", "documento": "", "edad": 0,
             "nacionalidad": "", "discapacidad": "", "genero": "", "enfoque": "",
             "direccion": "", "barrio": "", "upz": "", "localidad": "",
             "elementos": [], "categoria": "", "integrantes": 1, "redes": "",
             "anioInicio": 0, "alcance": 0, "trayectoria": "", "soporte": "",
             "certEmisor": "", "certFecha": "", "autorizacionRepresentante": false, "consentimiento": true },
  "verificacion": { "estado": "pendiente", "fecha": "", "por": "", "nota": "" },
  "documentos": { "identidad": { "nombre": "cedula.pdf", "tamano": 120000, "fecha": "2026-11-16" } }
}
```

Estados posibles: `borrador`, `inscrito`, `habilitado`, `inhabilitado`, `ganador`.

## Reglas que debe cumplir el servidor

- **Duplicidad:** rechazar una inscripción si el documento ya tiene otra activa en otra
  localidad. La página lo consulta antes, pero la regla debe vivir en la base de datos.
- **Motivo obligatorio:** no permitir el estado `inhabilitado` sin motivo.
- **Permisos:** un artista solo ve y edita su inscripción; solo el operador cambia estados y guarda
  la lista de verificación; el operador y el juradx pueden abrir los documentos (el juradx solo de
  las propuestas habilitadas). El Excel y el tablero son solo del operador.
- **Lista de verificación:** no aceptar el estado `habilitado` si la revisión guardada tiene algún
  requisito en `no_cumple` o sin revisar (valores: `cumple`, `no_cumple`, `no_aplica`).
- **Show en vivo:** `datos.showEnVivo` es obligatorio y debe ser un enlace `https://`.
- **Documentos:** guardarlos en almacenamiento privado (no en una carpeta pública) y validar
  tipo (PDF, JPG, PNG) y tamaño (5 MB) también en el servidor.
- **Contraseñas:** guardarlas con hash, nunca en texto plano.
- **Datos personales (Ley 1581 de 2012):** registrar el consentimiento y no exponer nombres
  ni documentos en las estadísticas.

## Esquema sugerido

`db/esquema.sql` trae una propuesta de tablas en PostgreSQL con la regla de duplicidad
y la vista para el panel. Es un punto de partida para acordar con el grupo de base de datos.

## Si usan Supabase u otro servicio

Pueden escribir un tercer adaptador (por ejemplo `adaptador-supabase.js`) con las mismas
funciones que `adaptador-local.js` y registrarlo en `js/api.js`. La lista de funciones
que debe tener está en la tabla de arriba.
