/**
 * Carga la aplicación To-Do List en el entorno de pruebas (jsdom).
 *
 * 1. Dibuja el <body> real de index.html, sin la etiqueta <script>.
 * 2. Deja en localStorage las tareas indicadas (o lo vacía).
 * 3. Ejecuta script.js desde cero, como lo haría el navegador al abrir la página.
 *
 * Además, reemplaza Date.now por un reloj que avanza 1 ms en cada llamada.
 * script.js usa Date.now() como id de cada tarea, así que sin esto dos tareas
 * agregadas en el mismo milisegundo recibirían el mismo id y las pruebas serían
 * intermitentes (ver la prueba "defecto conocido" en tests/unit).
 *
 * Devuelve las funciones exportadas por script.js.
 */
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..', '..');

function cargarApp({ tareasGuardadas } = {}) {
  jest.resetModules();

  let reloj = 1700000000000;
  jest.spyOn(Date, 'now').mockImplementation(() => reloj++);

  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
  const cuerpo = html.match(/<body[^>]*>([\s\S]*)<\/body>/)[1];
  document.body.innerHTML = cuerpo.replace(/<script[\s\S]*?<\/script>/g, '');

  localStorage.clear();
  if (tareasGuardadas !== undefined) {
    localStorage.setItem('tareas', tareasGuardadas);
  }

  return require(path.join(RAIZ, 'assets', 'js', 'script.js'));
}

module.exports = { cargarApp };
