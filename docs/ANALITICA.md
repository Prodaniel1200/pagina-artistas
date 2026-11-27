# Tablero de analítica del operador

Solo lee los datos (`HHK.api`); lo único que cambia datos desde el panel son los botones de estado y de residencia, que ya pasan por la API. Sin librerías: gráficos SVG/HTML.

## 1. Qué hay en el panel del operador (pestañas)

| Pestaña | Para qué sirve | Objetivo del proyecto |
|---|---|---|
| Resumen | Cifras clave, «¿Qué hacer ahora?» (cada fila lleva a donde se resuelve), lecturas automáticas, estado y línea de tiempo | OE4 |
| Revisión | Residencias verificadas, indicios, casos para verificar (anónimos, con CSV) y la tabla con las acciones | OE3 |
| Perfil | Género, edad, elementos, categorías, trayectoria, alcance digital, enfoque y discapacidad | OE2 |
| Territorio | Localidad, barrios y UPZ de Kennedy (residencia declarada) | OE2/OE3 |
| Histórico | Cifras reales 2017–2026 (216 registros, 189 únicos, ganadores por elemento) comparadas con esta convocatoria | OE1/OE2 |
| Calidad de datos | Completitud por campo y por documento, reglas de consistencia | OE1 |

Filtros comunes arriba: estado, elemento, categoría, dónde dice vivir, estado de verificación y período. Cada gráfico tiene «Ver cifras» (tabla equivalente).

### Indicios de residencia (no son acusaciones)
Dice vivir fuera de Kennedy · vive en Kennedy sin UPZ o con UPZ ajena · sin soporte · soporte sin fecha o de más de 180 días (valor de ejemplo, `VIGENCIA_CERT_DIAS`) · misma dirección con documentos distintos. Al marcar «Verificada» el caso sale de la lista.

### Privacidad
Listados y CSV del tablero y «Descargar anónimo»: código P001…, sin nombre, documento, dirección, barrio, enfoque ni discapacidad; edad en rangos. Las cifras públicas agrupan los grupos con menos de 5.

## 2. Cómo está hecho
- `js/analitica.js`: `panel`, `filtrar`, `pestana`, `publico` (gráficos de «Quiénes somos»), `codigos`, `matrizAnonima`.
- `css/analitica.css`: estilo urbano (mismas fuentes y colores de la página).
- Colores de los gráficos: paleta categórica validada para fondo oscuro (estado: por revisar azul, inhabilitada naranja, habilitada verde, ganadora ámbar); celeste de marca para una sola serie.
- Si cambia el formulario: ajustar `CAMPOS` en `tCalidad` y las columnas de `js/datos/excel-inscripciones.js`.

## 3. Recomendaciones — sección «Quiénes somos» (pública)

Todo lo siguiente es de datos e historia, sin tocar el diseño.

1. **Mostrar el histórico en gráficos, no solo en cuatro cifras.** Hoy se ven total, ganadores, elementos y
   ediciones. Ya existen los datos para: registros por edición, peso de cada elemento y proporción de
   habilitados / ganadores / inhabilitados (la pestaña «Histórico» del panel puede servir de modelo).
2. **Distinguir «registros» de «personas».** El 216 son registros. Si una misma persona participó en varias
   ediciones, el número de artistas distintos es menor. Pedir al colectivo un identificador estable (el
   documento, ya seudonimizado) permite contar artistas únicos y cuántos **repiten** o **vuelven**.
3. **Explicar los vacíos del histórico.** El archivo solo trae 2017, 2022, 2023 y 2026. Preguntar al
   colectivo si hubo ediciones sin registro digital (2018–2021, 2024–2025) y decirlo en la página: un hueco
   sin explicación parece falta de actividad.
4. **Aclarar si «2026» del histórico incluye las inscripciones de esta página.** Son 41 registros; hay que
   saber si se suman o son separados para no contar dos veces.
5. **Homologar los elementos.** El histórico usa Audiovisual, Ilustración y Quinto elemento; el formulario usa
   Beat box, Beatmaking, Conocimiento, Productor, Booker, Manager, Emprendimiento y Medio de comunicación.
   Hacer una tabla de equivalencias (por ejemplo, «Quinto elemento» ↔ «Conocimiento», si el colectivo lo
   confirma) para comparar edición contra edición sin agrupar todo en «Otros».
6. **Añadir al histórico lo que hoy no tiene:** localidad y barrio de residencia, género y edad por registro,
   y elemento de cada ganador. Sin eso no se puede responder «¿quiénes han ganado?» ni «¿de qué barrios
   vienen?».
7. **Memoria histórica con datos:** una línea de tiempo con cada edición (fecha, lugar, número de
   participantes, ganadores y afiche). El bloque «Afiches históricos» ya está previsto; conviene que cada
   afiche lleve su ficha de datos.
8. **Mapa de Kennedy por UPZ.** Con el archivo geográfico de las UPZ (se consigue en el portal de datos
   abiertos de Bogotá) se dibuja cuántos artistas hay por UPZ. Hoy el tablero solo muestra barras.
9. **Proteger la privacidad en lo público.** En una página abierta no publicar desgloses con grupos muy
   pequeños (por ejemplo enfoque diferencial o discapacidad con menos de 5 personas): permiten reconocer a
   alguien. Regla práctica: mostrar «menos de 5» en vez del número exacto.
10. **Citar la fuente y la fecha de corte** debajo de cada cifra («Fuente: archivo del colectivo, corte a
    noviembre de 2026»), para que se entienda de dónde sale y cuándo se actualiza.

## 4. Recomendaciones — panel de juradx

Hoy el juradx ve una tabla con las propuestas habilitadas (sin documento de identidad). Desde datos:

1. **Guardar las evaluaciones.** Es el dato que más falta: una tabla `evaluaciones` (inscripción, juradx,
   criterio, puntaje, fecha, comentario) con una rúbrica acordada. Sin ella no hay cómo auditar ni explicar un
   resultado. El esquema SQL actual no la tiene.
2. **Avance de la evaluación.** Un contador «evaluadas X de Y» por juradx y un gráfico simple de puntajes por
   criterio, para que el operador sepa cuándo se puede cerrar.
3. **Ver el contexto del histórico de cada propuesta, no de la persona.** Por ejemplo años de trayectoria y
   categoría; evitar mostrar nombre, edad exacta, género o localidad si la rúbrica no los usa, para reducir
   sesgos. Es una decisión del colectivo y conviene dejarla escrita.
4. **Conflictos de interés.** Un campo «declaro conflicto con esta propuesta» que la saque de la lista de ese
   juradx.
5. **Resultados agregados del jurado para el operador.** Promedios, dispersión entre juradxs (si dos
   puntúan muy distinto, avisar) y ranking por categoría; así el operador marca ganadores con datos.
6. **Trazabilidad.** Registrar quién cambió un estado y cuándo (`cambios_estado`). Hoy solo queda el estado
   final y el motivo; con el registro se puede reconstruir qué pasó ante una queja.

## 5. Recomendaciones — formulario y base de datos (afectan a la calidad de lo que se analiza)

- **Autorización de menores:** el formulario acepta desde 6 años pero solo trae una casilla de
  consentimiento. Para menores se necesita la autorización de su representante legal.
- **Listas cerradas** para barrio y UPZ de Kennedy (hoy son texto libre): evita «Patio bonito», «patio
  bonito» y «Patio Bonito» como tres barrios.
- **Cálculo de edad** a partir de la fecha de nacimiento, en vez de pedir la edad: no envejece mal y permite
  rangos exactos.
- **Documentos obligatorios en el servidor,** no solo en la página: hoy un registro puede quedar «habilitado»
  sin documentos (la alerta lo detecta, pero la regla debe vivir en la base de datos).
- **Fechas con hora** (`timestamp`): permite medir cuánto demora la revisión.
- **Un solo catálogo de elementos** para formulario, histórico y panel (ver punto 5 de «Quiénes somos»).
