
/* ==========================================================================
   To-Do List - Lógica de la aplicación 
   ========================================================================== */

'use strict'; 

// Las tareas se representan como objetos { id, titulo, completada }
// y se almacenan en un arreglo en memoria.

// HU-005: cargar las tareas guardadas en el navegador
let tareas = [];

try {
  const tareasGuardadas = localStorage.getItem('tareas');
  tareas = tareasGuardadas ? JSON.parse(tareasGuardadas) : [];

  if (!Array.isArray(tareas)) {
    tareas = [];
  }
} catch (error) {
  tareas = [];
}

// Referencias al DOM
const formTarea = document.getElementById('form-tarea');
const inputTarea = document.getElementById('input-tarea');
const listaTareas = document.getElementById('lista-tareas');
const mensajeVacio = document.getElementById('mensaje-vacio');
const mensajeError = document.getElementById('mensaje-error');

const MENSAJE_TITULO_VACIO = 'Escribe una tarea antes de agregar';

// HU-005: guardar las tareas en el navegador
function guardarTareas() {
  localStorage.setItem('tareas', JSON.stringify(tareas));
}

/**
 * Muestra un mensaje de error debajo del formulario.
 */
function mostrarError(mensaje) {
  mensajeError.textContent = mensaje;
  mensajeError.hidden = false;
  inputTarea.classList.add('form-tarea__input--error');
  inputTarea.setAttribute('aria-invalid', 'true');
}

/**
 * Oculta el mensaje de error del formulario.
 */
function limpiarError() {
  mensajeError.textContent = '';
  mensajeError.hidden = true;
  inputTarea.classList.remove('form-tarea__input--error');
  inputTarea.removeAttribute('aria-invalid');
}

/**
 * Valida el título de una tarea: no puede estar vacío ni contener solo espacios.
 * Devuelve el título sin espacios sobrantes, o null si no es válido.
 */
function validarTitulo(titulo) {
  const tituloLimpio = titulo.trim();
  return tituloLimpio === '' ? null : tituloLimpio;
}

/**
 * Crea el elemento <li> que representa una tarea.
 * El título se inserta con textContent para evitar inyección de HTML.
 */
function crearElementoTarea(tarea) {
  const item = document.createElement('li');
  item.className = 'tarea';
  item.classList.toggle('tarea--completada', tarea.completada);
  item.dataset.id = tarea.id;

  const casilla = document.createElement('input');
  casilla.type = 'checkbox';
  casilla.className = 'tarea__casilla';
  casilla.checked = tarea.completada;
  casilla.setAttribute('aria-label', `Completada: ${tarea.titulo}`);
  casilla.addEventListener('change', () => alternarCompletada(tarea.id));

  const titulo = document.createElement('span');
  titulo.className = 'tarea__titulo';
  titulo.textContent = tarea.titulo;

  // HU-004: botón para editar una tarea
  const botonEditar = document.createElement('button');
  botonEditar.type = 'button';
  botonEditar.className = 'tarea__editar';
  botonEditar.textContent = 'Editar';
  botonEditar.addEventListener('click', () => editarTarea(tarea.id));

  // HU-003: botón para eliminar una tarea
  const botonEliminar = document.createElement('button');
  botonEliminar.type = 'button';
  botonEliminar.className = 'tarea__eliminar';
  botonEliminar.textContent = 'Eliminar';
  botonEliminar.addEventListener('click', () => eliminarTarea(tarea.id));

  item.append(casilla, titulo, botonEditar, botonEliminar);
  return item;
}

/**
 * Dibuja la lista de tareas. Si no hay tareas, muestra el mensaje de lista vacía.
 */
function renderizarTareas() {
  listaTareas.replaceChildren(...tareas.map(crearElementoTarea));

  const hayTareas = tareas.length > 0;
  listaTareas.hidden = !hayTareas;
  mensajeVacio.hidden = hayTareas;
}

/**
 * Agrega una tarea al final de la lista y vuelve a dibujarla.
 */
function agregarTarea(titulo) {
  tareas.push({
    id: Date.now(),
    titulo: titulo,
    completada: false
  });

  // HU-005: guardar después de agregar
  guardarTareas();

  renderizarTareas();

  // Solo la tarea recién agregada lleva la animación de entrada
  listaTareas.lastElementChild.classList.add('tarea--nueva');
}

/**
 * Alterna el estado completada de la tarea con el id indicado y redibuja la lista.
 */
function alternarCompletada(id) {
  tareas = tareas.map((tarea) =>
    tarea.id === id ? { ...tarea, completada: !tarea.completada } : tarea
  );

  // HU-005: guardar después de completar
  guardarTareas();

  renderizarTareas();

  // Al redibujar se pierde el foco; se devuelve a la casilla para usar el teclado
  const casilla = listaTareas.querySelector(
    `[data-id="${id}"] .tarea__casilla`
  );

  if (casilla) casilla.focus();
}

// HU-003: eliminar una tarea
function eliminarTarea(id) {
  if (!confirm('¿Deseas eliminar esta tarea?')) {
    return;
  }

  tareas = tareas.filter((tarea) => tarea.id !== id);

  // HU-005: guardar después de eliminar
  guardarTareas();

  renderizarTareas();
}

// HU-004: editar una tarea
function editarTarea(id) {
  const tarea = tareas.find((t) => t.id === id);

  if (!tarea) return;

  const nuevoTitulo = prompt('Escribe el nuevo título:', tarea.titulo);

  if (nuevoTitulo === null) return;

  const tituloValidado = validarTitulo(nuevoTitulo);

  if (tituloValidado === null) {
    alert('El título no puede estar vacío.');
    return;
  }

  tareas = tareas.map((t) =>
    t.id === id ? { ...t, titulo: tituloValidado } : t
  );

  // HU-005: guardar después de editar
  guardarTareas();

  renderizarTareas();
}

formTarea.addEventListener('submit', (evento) => {
  evento.preventDefault();

  const titulo = validarTitulo(inputTarea.value);

  if (titulo === null) {
    mostrarError(MENSAJE_TITULO_VACIO);
    inputTarea.focus();
    return;
  }

  limpiarError();
  agregarTarea(titulo);

  inputTarea.value = '';
  inputTarea.focus();
});

// Al escribir, se oculta el mensaje de error
inputTarea.addEventListener('input', limpiarError);

// Estado inicial: mostrar las tareas guardadas o la lista vacía
renderizarTareas();

// Exportación para las pruebas automatizadas (Node/Jest).
// En el navegador `module` no existe, por lo que este bloque no tiene efecto.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    validarTitulo,
    guardarTareas,
    renderizarTareas,
    agregarTarea,
    alternarCompletada,
    eliminarTarea,
    editarTarea,
    obtenerTareas: () => tareas
  };
}
