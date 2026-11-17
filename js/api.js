/* ==========================================================================
   API · única puerta entre las pantallas y los datos.
   Las pantallas (app.js) solo llaman a HHK.api.*; aquí se decide de dónde salen.
   ========================================================================== */
window.HHK = window.HHK || {};

HHK.api = HHK.config.FUENTE_DATOS === "rest" ? HHK.adaptadorRest : HHK.adaptadorLocal;
