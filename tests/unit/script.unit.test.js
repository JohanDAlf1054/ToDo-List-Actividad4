/**
 * Pruebas unitarias de script.js
 * Cada prueba verifica una función de forma aislada, con localStorage y los
 * cuadros de diálogo del navegador (confirm, prompt, alert) controlados.
 */
const { cargarApp } = require('../helpers/cargarApp');

afterEach(() => {
  jest.restoreAllMocks();
});

describe('validarTitulo', () => {
  const { validarTitulo } = cargarApp();

  test('devuelve el título cuando es válido', () => {
    expect(validarTitulo('Comprar leche')).toBe('Comprar leche');
  });

  test('elimina los espacios sobrantes al inicio y al final', () => {
    expect(validarTitulo('   Comprar leche   ')).toBe('Comprar leche');
  });

  test('devuelve null cuando el título está vacío', () => {
    expect(validarTitulo('')).toBeNull();
  });

  test('devuelve null cuando el título solo tiene espacios', () => {
    expect(validarTitulo('     ')).toBeNull();
  });

  test('devuelve null cuando el título solo tiene tabulaciones o saltos de línea', () => {
    expect(validarTitulo('\t\n ')).toBeNull();
  });
});

describe('agregarTarea', () => {
  test('crea la tarea con título, estado pendiente e id', () => {
    const app = cargarApp();
    app.agregarTarea('Comprar leche');

    const [tarea] = app.obtenerTareas();
    expect(tarea.titulo).toBe('Comprar leche');
    expect(tarea.completada).toBe(false);
    expect(typeof tarea.id).toBe('number');
  });

  test('agrega las tareas al final de la lista', () => {
    const app = cargarApp();
    app.agregarTarea('Primera');
    app.agregarTarea('Segunda');

    expect(app.obtenerTareas().map((t) => t.titulo)).toEqual(['Primera', 'Segunda']);
  });

  // Defecto conocido: el id se calcula con Date.now(), por lo que dos tareas
  // agregadas en el mismo milisegundo reciben el mismo id. `test.failing`
  // pasa mientras el defecto exista; cuando se corrija, fallará y avisará
  // que hay que cambiarlo por un `test` normal.
  test.failing('defecto conocido: dos tareas agregadas en el mismo milisegundo reciben ids distintos', () => {
    const app = cargarApp();
    jest.spyOn(Date, 'now').mockReturnValue(1700000000000);

    app.agregarTarea('Primera');
    app.agregarTarea('Segunda');

    const [a, b] = app.obtenerTareas();
    expect(a.id).not.toBe(b.id);
  });

  test('guarda las tareas en localStorage', () => {
    const app = cargarApp();
    app.agregarTarea('Comprar leche');

    const guardadas = JSON.parse(localStorage.getItem('tareas'));
    expect(guardadas).toHaveLength(1);
    expect(guardadas[0].titulo).toBe('Comprar leche');
  });
});

describe('alternarCompletada', () => {
  test('marca como completada una tarea pendiente', () => {
    const app = cargarApp();
    app.agregarTarea('Comprar leche');
    const { id } = app.obtenerTareas()[0];

    app.alternarCompletada(id);

    expect(app.obtenerTareas()[0].completada).toBe(true);
  });

  test('vuelve a pendiente una tarea completada', () => {
    const app = cargarApp();
    app.agregarTarea('Comprar leche');
    const { id } = app.obtenerTareas()[0];

    app.alternarCompletada(id);
    app.alternarCompletada(id);

    expect(app.obtenerTareas()[0].completada).toBe(false);
  });

  test('no cambia ninguna tarea si el id no existe', () => {
    const app = cargarApp();
    app.agregarTarea('Comprar leche');

    app.alternarCompletada(-1);

    expect(app.obtenerTareas()[0].completada).toBe(false);
  });

  test('guarda el nuevo estado en localStorage', () => {
    const app = cargarApp();
    app.agregarTarea('Comprar leche');
    app.alternarCompletada(app.obtenerTareas()[0].id);

    expect(JSON.parse(localStorage.getItem('tareas'))[0].completada).toBe(true);
  });
});

describe('eliminarTarea', () => {
  let app;

  beforeEach(() => {
    // Ids fijos para que las dos tareas no compartan marca de tiempo
    app = cargarApp({
      tareasGuardadas: JSON.stringify([
        { id: 1, titulo: 'Comprar leche', completada: false },
        { id: 2, titulo: 'Estudiar Git', completada: false }
      ])
    });
  });

  test('elimina la tarea cuando el usuario confirma', () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);

    app.eliminarTarea(1);

    expect(app.obtenerTareas().map((t) => t.titulo)).toEqual(['Estudiar Git']);
  });

  test('conserva la tarea cuando el usuario cancela', () => {
    jest.spyOn(window, 'confirm').mockReturnValue(false);

    app.eliminarTarea(1);

    expect(app.obtenerTareas()).toHaveLength(2);
  });

  test('guarda la lista actualizada en localStorage', () => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);

    app.eliminarTarea(2);

    expect(JSON.parse(localStorage.getItem('tareas'))).toHaveLength(1);
  });
});

describe('editarTarea', () => {
  let app;

  beforeEach(() => {
    app = cargarApp({
      tareasGuardadas: JSON.stringify([
        { id: 1, titulo: 'Comprar leche', completada: true }
      ])
    });
  });

  test('actualiza el título y conserva el id y el estado', () => {
    jest.spyOn(window, 'prompt').mockReturnValue('Comprar pan');

    app.editarTarea(1);

    expect(app.obtenerTareas()[0]).toEqual({
      id: 1,
      titulo: 'Comprar pan',
      completada: true
    });
  });

  test('elimina los espacios sobrantes del nuevo título', () => {
    jest.spyOn(window, 'prompt').mockReturnValue('  Comprar pan  ');

    app.editarTarea(1);

    expect(app.obtenerTareas()[0].titulo).toBe('Comprar pan');
  });

  test('no cambia nada si el usuario cancela la edición', () => {
    jest.spyOn(window, 'prompt').mockReturnValue(null);

    app.editarTarea(1);

    expect(app.obtenerTareas()[0].titulo).toBe('Comprar leche');
  });

  test('rechaza un título vacío, avisa al usuario y conserva el título original', () => {
    jest.spyOn(window, 'prompt').mockReturnValue('   ');
    const alerta = jest.spyOn(window, 'alert').mockImplementation(() => {});

    app.editarTarea(1);

    expect(alerta).toHaveBeenCalledWith(expect.stringContaining('El título no puede estar vacío'));
    expect(app.obtenerTareas()[0].titulo).toBe('Comprar leche');
  });

  test('no pide el título si el id no existe', () => {
    const dialogo = jest.spyOn(window, 'prompt').mockReturnValue('Otro');

    app.editarTarea(999);

    expect(dialogo).not.toHaveBeenCalled();
  });
});

describe('guardarTareas y carga inicial (localStorage)', () => {
  test('guarda el arreglo de tareas como JSON con la clave "tareas"', () => {
    const app = cargarApp();
    app.agregarTarea('Comprar leche');
    localStorage.clear();

    app.guardarTareas();

    expect(JSON.parse(localStorage.getItem('tareas'))[0].titulo).toBe('Comprar leche');
  });

  test('carga las tareas guardadas al iniciar', () => {
    const app = cargarApp({
      tareasGuardadas: JSON.stringify([{ id: 1, titulo: 'Guardada', completada: true }])
    });

    expect(app.obtenerTareas()).toEqual([{ id: 1, titulo: 'Guardada', completada: true }]);
  });

  test('inicia con lista vacía cuando no hay datos guardados', () => {
    expect(cargarApp().obtenerTareas()).toEqual([]);
  });

  test('inicia con lista vacía cuando el JSON guardado está dañado', () => {
    expect(cargarApp({ tareasGuardadas: '{no es json' }).obtenerTareas()).toEqual([]);
  });

  test('inicia con lista vacía cuando lo guardado no es un arreglo', () => {
    expect(cargarApp({ tareasGuardadas: '{"titulo":"x"}' }).obtenerTareas()).toEqual([]);
  });
});
