/**
 * Pruebas de regresión de la aplicación To-Do List.
 *
 * Cada bloque `describe` corresponde a una historia de usuario (HU-001 a HU-005)
 * y cada prueba reproduce un escenario Gherkin (Dado / Cuando / Entonces) del
 * documento de historias, interactuando con la página como lo haría un usuario:
 * escribe en el campo, hace clic en los botones y revisa lo que se muestra.
 * Si un cambio de mantenimiento rompe una historia ya entregada, la prueba falla.
 */
const { cargarApp } = require('../helpers/cargarApp');

const tareasDe = (...titulos) =>
  JSON.stringify(
    titulos.map((titulo, i) => ({ id: i + 1, titulo, completada: false }))
  );

const textoDeLaLista = () =>
  [...document.querySelectorAll('#lista-tareas .tarea__titulo')].map((e) => e.textContent);

const agregarDesdeLaPagina = (texto) => {
  document.getElementById('input-tarea').value = texto;
  document
    .getElementById('form-tarea')
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
};

const filaDe = (titulo) =>
  [...document.querySelectorAll('#lista-tareas .tarea')].find(
    (fila) => fila.querySelector('.tarea__titulo').textContent === titulo
  );

afterEach(() => {
  jest.restoreAllMocks();
});

describe('HU-001: Agregar una tarea', () => {
  test('Escenario 1: agrega "Comprar leche" al final de la lista y vacía el campo', () => {
    cargarApp({ tareasGuardadas: tareasDe('Estudiar Git') });

    agregarDesdeLaPagina('Comprar leche');

    expect(textoDeLaLista()).toEqual(['Estudiar Git', 'Comprar leche']);
    expect(document.getElementById('input-tarea').value).toBe('');
  });

  test('Escenario 2: no crea la tarea y muestra el mensaje cuando el campo está vacío', () => {
    cargarApp();

    agregarDesdeLaPagina('   ');

    expect(textoDeLaLista()).toEqual([]);
    const mensaje = document.getElementById('mensaje-error');
    expect(mensaje.hidden).toBe(false);
    expect(mensaje.textContent).toBe('Escribe una tarea antes de agregar');
  });

  test('Escenario 2: el mensaje de error desaparece al empezar a escribir', () => {
    cargarApp();
    agregarDesdeLaPagina('');

    document.getElementById('input-tarea').dispatchEvent(new Event('input'));

    expect(document.getElementById('mensaje-error').hidden).toBe(true);
  });

  test('Escenario 3: sin tareas muestra "No hay tareas registradas" en lugar de la lista', () => {
    cargarApp();

    expect(document.getElementById('mensaje-vacio').hidden).toBe(false);
    expect(document.getElementById('mensaje-vacio').textContent).toContain('No hay tareas registradas');
    expect(document.getElementById('lista-tareas').hidden).toBe(true);
  });

  test('Nota técnica: el título se muestra como texto y no como HTML', () => {
    cargarApp();

    agregarDesdeLaPagina('<b>negrita</b>');

    expect(document.querySelector('#lista-tareas b')).toBeNull();
    expect(textoDeLaLista()).toEqual(['<b>negrita</b>']);
  });
});

describe('HU-002: Marcar una tarea como completada', () => {
  test('Escenario 1: al marcar la casilla la tarea queda completada (texto tachado)', () => {
    cargarApp({ tareasGuardadas: tareasDe('Comprar leche') });

    filaDe('Comprar leche').querySelector('.tarea__casilla').click();

    expect(filaDe('Comprar leche').classList.contains('tarea--completada')).toBe(true);
    expect(filaDe('Comprar leche').querySelector('.tarea__casilla').checked).toBe(true);
  });

  test('Escenario 2: al desmarcar la casilla la tarea vuelve a pendiente', () => {
    cargarApp({
      tareasGuardadas: JSON.stringify([{ id: 1, titulo: 'Comprar leche', completada: true }])
    });

    filaDe('Comprar leche').querySelector('.tarea__casilla').click();

    expect(filaDe('Comprar leche').classList.contains('tarea--completada')).toBe(false);
  });
});

describe('HU-003: Eliminar una tarea', () => {
  test('Escenario 1: elimina "Comprar leche" y conserva "Estudiar Git"', () => {
    cargarApp({ tareasGuardadas: tareasDe('Comprar leche', 'Estudiar Git') });
    jest.spyOn(window, 'confirm').mockReturnValue(true);

    filaDe('Comprar leche').querySelector('.tarea__eliminar').click();

    expect(textoDeLaLista()).toEqual(['Estudiar Git']);
  });

  test('Escenario 2: al eliminar la última tarea se muestra "No hay tareas registradas"', () => {
    cargarApp({ tareasGuardadas: tareasDe('Comprar leche') });
    jest.spyOn(window, 'confirm').mockReturnValue(true);

    filaDe('Comprar leche').querySelector('.tarea__eliminar').click();

    expect(textoDeLaLista()).toEqual([]);
    expect(document.getElementById('mensaje-vacio').hidden).toBe(false);
  });

  test('Si el usuario cancela la confirmación, la tarea permanece', () => {
    cargarApp({ tareasGuardadas: tareasDe('Comprar leche') });
    jest.spyOn(window, 'confirm').mockReturnValue(false);

    filaDe('Comprar leche').querySelector('.tarea__eliminar').click();

    expect(textoDeLaLista()).toEqual(['Comprar leche']);
  });
});

describe('HU-004: Editar una tarea', () => {
  test('Escenario 1: cambia "Comprar leche" por "Comprar pan" en la misma posición', () => {
    cargarApp({ tareasGuardadas: tareasDe('Primera', 'Comprar leche', 'Última') });
    jest.spyOn(window, 'prompt').mockReturnValue('Comprar pan');

    filaDe('Comprar leche').querySelector('.tarea__editar').click();

    expect(textoDeLaLista()).toEqual(['Primera', 'Comprar pan', 'Última']);
  });

  test('Escenario 2: con título vacío conserva el original y muestra el aviso', () => {
    cargarApp({ tareasGuardadas: tareasDe('Comprar leche') });
    jest.spyOn(window, 'prompt').mockReturnValue('');
    const alerta = jest.spyOn(window, 'alert').mockImplementation(() => {});

    filaDe('Comprar leche').querySelector('.tarea__editar').click();

    expect(textoDeLaLista()).toEqual(['Comprar leche']);
    expect(alerta).toHaveBeenCalledWith(expect.stringContaining('El título no puede estar vacío'));
  });

  test('Nota técnica: editar conserva el estado completada de la tarea', () => {
    cargarApp({
      tareasGuardadas: JSON.stringify([{ id: 1, titulo: 'Comprar leche', completada: true }])
    });
    jest.spyOn(window, 'prompt').mockReturnValue('Comprar pan');

    filaDe('Comprar leche').querySelector('.tarea__editar').click();

    expect(filaDe('Comprar pan').classList.contains('tarea--completada')).toBe(true);
  });
});

describe('HU-005: Conservar las tareas al recargar la página', () => {
  // "Recargar" = volver a ejecutar la aplicación conservando lo que hay en localStorage
  const recargar = () => cargarApp({ tareasGuardadas: localStorage.getItem('tareas') });

  test('Escenario 1: tras agregar, completar y editar, la recarga muestra las mismas tareas y estados', () => {
    cargarApp();
    agregarDesdeLaPagina('Comprar leche');
    agregarDesdeLaPagina('Estudiar Git');
    filaDe('Comprar leche').querySelector('.tarea__casilla').click();
    jest.spyOn(window, 'prompt').mockReturnValue('Estudiar Git y GitHub');
    filaDe('Estudiar Git').querySelector('.tarea__editar').click();

    recargar();

    expect(textoDeLaLista()).toEqual(['Comprar leche', 'Estudiar Git y GitHub']);
    expect(filaDe('Comprar leche').classList.contains('tarea--completada')).toBe(true);
    expect(filaDe('Estudiar Git y GitHub').classList.contains('tarea--completada')).toBe(false);
  });

  test('Escenario 1: una tarea eliminada no reaparece tras la recarga', () => {
    cargarApp({ tareasGuardadas: tareasDe('Comprar leche', 'Estudiar Git') });
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    filaDe('Comprar leche').querySelector('.tarea__eliminar').click();

    recargar();

    expect(textoDeLaLista()).toEqual(['Estudiar Git']);
  });

  test('Escenario 2: en la primera visita (sin datos) se muestra la lista vacía sin errores', () => {
    expect(() => cargarApp()).not.toThrow();

    expect(document.getElementById('mensaje-vacio').hidden).toBe(false);
  });

  test('Nota técnica: si los datos guardados están dañados, la página abre sin errores', () => {
    expect(() => cargarApp({ tareasGuardadas: '{dañado' })).not.toThrow();

    expect(textoDeLaLista()).toEqual([]);
  });
});
