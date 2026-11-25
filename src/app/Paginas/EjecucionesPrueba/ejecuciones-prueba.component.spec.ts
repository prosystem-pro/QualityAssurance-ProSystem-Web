import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CasoPruebaListado, CasosPruebaServicio } from '../../Servicios/Api/CasosPruebaServicio';
import { DetalleEjecucionRespuesta, EjecucionPruebaRespuesta, EjecucionesPruebaServicio } from '../../Servicios/Api/EjecucionesPruebaServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { EjecucionesPruebaComponent } from './ejecuciones-prueba.component';

describe('EjecucionesPruebaComponent', () => {
  const respuesta = <T>(data: T) => ({ success: true, tipo: 'exito', message: 'Guardado', data });
  const ejecucion: EjecucionPruebaRespuesta = {
    CodigoEjecucionPrueba: 1, CodigoEmpresa: 1, CodigoUsuario: 1,
    NombreEjecucionPrueba: 'Ejecución', CodigoEstadoEjecucion: 1, Detalles: [],
  };
  const caso: CasoPruebaListado = {
    CodigoCasoPrueba: 2, CodigoEmpresa: 1, CodigoCarpeta: 1, CodigoPrioridad: 1,
    CodigoTipoPrueba: 1, CodigoEstadoCaso: 1, CodigoUsuario: 1, Titulo: 'Caso',
    CodigoExterno: 'CP-2', NombreUsuario: 'qa',
    Pasos: [
      { CodigoCasoPruebaPaso: 10, CodigoCasoPrueba: 2, Orden: 1, Accion: 'Primero' },
      { CodigoCasoPruebaPaso: 11, CodigoCasoPrueba: 2, Orden: 2, Accion: 'Segundo' },
    ],
  };
  let componente: EjecucionesPruebaComponent;
  let crear: ReturnType<typeof vi.fn>;
  let editar: ReturnType<typeof vi.fn>;
  let crearResultado: ReturnType<typeof vi.fn>;
  let editarResultado: ReturnType<typeof vi.fn>;
  let eliminarResultado: ReturnType<typeof vi.fn>;
  let editarDetalle: ReturnType<typeof vi.fn>;
  let agregarMultiples: ReturnType<typeof vi.fn>;
  let mostrarError: ReturnType<typeof vi.fn>;
  let alerta: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    crear = vi.fn(() => of(respuesta(ejecucion)));
    editar = vi.fn(() => of(respuesta(ejecucion)));
    crearResultado = vi.fn(() => of(respuesta({ CodigoResultado: 4, Nombre: 'NO EJECUTADO' })));
    editarResultado = vi.fn(() => of(respuesta({ CodigoResultado: 1, Nombre: 'PASA' })));
    eliminarResultado = vi.fn(() => of(respuesta({ CodigoResultado: 1, Nombre: 'PASA' })));
    editarDetalle = vi.fn(() => of(respuesta({})));
    agregarMultiples = vi.fn(() => of(respuesta({ TotalCreados: 2, TotalOmitidos: 1, CodigosCasoOmitidos: [99], Creados: [] })));
    mostrarError = vi.fn();
    alerta = vi.fn();
    TestBed.configureTestingModule({
      imports: [EjecucionesPruebaComponent],
      providers: [
        { provide: EjecucionesPruebaServicio, useValue: {
          Listado: () => of(respuesta([ejecucion])),
          ListadoResultados: () => of(respuesta([
            { CodigoResultado: 1, Nombre: 'PASA' },
            { CodigoResultado: 9, Nombre: 'NO EJECUTADO' },
          ])),
          Crear: crear,
          Editar: editar,
          CrearResultado: crearResultado,
          EditarResultado: editarResultado,
          EliminarResultado: eliminarResultado,
          EditarDetalle: editarDetalle,
          AgregarDetallesMultiples: agregarMultiples,
          Obtener: () => of(respuesta(ejecucion)),
        } },
        { provide: CasosPruebaServicio, useValue: {
          ListadoCasoPrueba: () => of(respuesta([caso])),
          ListadoCarpeta: () => of(respuesta([{ CodigoCarpeta: 1, CodigoEmpresa: 1, NombreCarpeta: 'Raíz', CodigoExterno: 'CRP-1' }])),
        } },
        { provide: AlertaServicio, useValue: { MostrarAlerta: alerta, MostrarExito: vi.fn(), MostrarError: mostrarError, Confirmacion: () => Promise.resolve(true) } },
        { provide: EmpresaSeleccionadaServicio, useValue: { codigoEmpresa: signal(1) } },
      ],
    });
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('permite finalizar únicamente al editar', () => {
    componente.editarEjecucion(ejecucion);
    componente.formularioEjecucion.CodigoEstadoEjecucion = 2;
    componente.guardarEjecucion();
    expect(editar).toHaveBeenCalledWith(1, expect.objectContaining({ CodigoEstadoEjecucion: 2 }), 1);
  });

  it('crea sin enviar estado ni campos generados', () => {
    componente.abrirNuevaEjecucion();
    componente.formularioEjecucion.NombreEjecucionPrueba = 'Nueva';
    componente.formularioEjecucion.CodigoEstadoEjecucion = 2;
    componente.guardarEjecucion();
    expect(crear).toHaveBeenCalledWith({
      NombreEjecucionPrueba: 'Nueva', Descripcion: null,
    }, 1);
  });

  it('usa el código del catálogo para No ejecutado y no selecciona PASA por defecto', () => {
    componente.ejecucionSeleccionada.set(ejecucion);
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2, CodigoResultado: 1, CodigoUsuario: 1, Pasos: [],
    };
    componente.editarDetalle(detalle);
    expect(componente.formularioDetalle.Pasos.map((paso) => paso.CodigoResultado)).toEqual([9, 9]);
    componente.resultados.set([{ CodigoResultado: 1, Nombre: 'PASA' }]);
    componente.editarDetalle(detalle);
    expect(componente.formularioDetalle.Pasos[0].CodigoResultado).toBeNull();
  });

  it('al editar conserva resultados guardados e incluye pasos originales sin resultado', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoResultado: 1, CodigoUsuario: 1,
      Pasos: [{
        CodigoEjecucionPruebaDetalle: 3, CodigoCasoPruebaPaso: 10, Orden: 1,
        CodigoResultado: 1, Comentario: 'Guardado',
      }],
    };
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.editarDetalle(detalle);
    expect(componente.formularioDetalle.Pasos.map((paso) => [paso.CodigoCasoPruebaPaso, paso.CodigoResultado, paso.Comentario]))
      .toEqual([[10, 1, 'Guardado'], [11, 9, '']]);
    componente.guardarDetalle();
    expect(editarDetalle).toHaveBeenCalledWith(1, 3, expect.objectContaining({
      Pasos: [
        expect.objectContaining({ CodigoCasoPruebaPaso: 10, Orden: 1, CodigoResultado: 1, Comentario: 'Guardado' }),
        expect.objectContaining({ CodigoCasoPruebaPaso: 11, Orden: 2, CodigoResultado: 9 }),
      ],
    }), 1);
  });

  it('avisa cuando el catálogo de resultados está vacío', () => {
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.resultados.set([]);
    componente.abrirSeleccionCasos();
    expect(componente.mostrarSeleccionCasos()).toBe(false);
    expect(alerta).toHaveBeenCalledWith(expect.stringContaining('catálogo de resultados está vacío'));
  });

  it('distingue un error de carga de un catálogo vacío', () => {
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.resultados.set([]);
    componente.errorCarga.set('Error');
    componente.abrirSeleccionCasos();
    expect(alerta).toHaveBeenCalledWith(expect.stringContaining('No se pudieron cargar'));
  });

  it('crea y edita resultados sin enviar el código y con la empresa seleccionada', () => {
    componente.abrirNuevoResultado();
    componente.formularioResultado = { Nombre: '  OMITIDO  ', Descripcion: '  Sin ejecutar  ', Estatus: 1 };
    componente.guardarResultado();
    expect(crearResultado).toHaveBeenCalledWith({ Nombre: 'OMITIDO', Descripcion: 'Sin ejecutar', Estatus: 1 }, 1);
    componente.editarResultado({ CodigoResultado: 4, Nombre: 'OMITIDO', Estatus: 1 });
    componente.formularioResultado.Estatus = 0;
    componente.guardarResultado();
    expect(editarResultado).toHaveBeenCalledWith(4, { Nombre: 'OMITIDO', Descripcion: null, Estatus: 0 }, 1);
  });

  it('muestra el error recibido del backend cuando el nombre está repetido', () => {
    const error = { status: 409, error: { message: 'Ya existe un resultado con ese nombre.' } };
    crearResultado.mockReturnValue(throwError(() => error));
    componente.abrirNuevoResultado();
    componente.formularioResultado.Nombre = 'PASA';
    componente.guardarResultado();
    expect(mostrarError).toHaveBeenCalledWith(error);
    expect(componente.mostrarFormularioResultado()).toBe(true);
  });

  it('confirma antes de eliminar y muestra el conflicto si el resultado está en uso', async () => {
    const error = { status: 409, error: { message: 'No se puede eliminar el resultado porque ya está siendo usado en ejecuciones.' } };
    eliminarResultado.mockReturnValue(throwError(() => error));
    componente.eliminarResultado({ CodigoResultado: 1, Nombre: 'PASA' });
    await Promise.resolve();
    expect(eliminarResultado).toHaveBeenCalledWith(1, 1);
    expect(mostrarError).toHaveBeenCalledWith(error);
  });

  it('selecciona descendientes, permite excluir casos y envía solo lo elegido', () => {
    componente.carpetas.set([
      { CodigoCarpeta: 1, CodigoEmpresa: 1, NombreCarpeta: 'Raíz', CodigoExterno: 'CRP-1' },
      { CodigoCarpeta: 2, CodigoEmpresa: 1, NombreCarpeta: 'Hija', CodigoCarpetaPadre: 1, CodigoExterno: 'CRP-2' },
    ]);
    componente.casos.set([
      caso,
      { ...caso, CodigoCasoPrueba: 3, CodigoCarpeta: 2 },
      { ...caso, CodigoCasoPrueba: 4, CodigoCarpeta: 2 },
    ]);
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.abrirSeleccionCasos();
    componente.seleccionarCarpeta(1, true);
    expect([...componente.casosSeleccionados()]).toEqual([2, 3, 4]);
    componente.seleccionarCaso(4, false);
    expect(componente.cantidadSeleccionada(1)).toBe(2);
    componente.agregarCasosSeleccionados();
    expect(agregarMultiples).toHaveBeenCalledWith(1, {
      CodigosCarpeta: [], CodigosCasoPrueba: [2, 3], IncluirSubcarpetas: false,
    }, 1);
    expect(componente.resumenAgregados()?.CodigosCasoOmitidos).toEqual([99]);
  });

  it('envía carpetas completas sin incluir subcarpetas no seleccionadas', () => {
    componente.carpetas.set([
      { CodigoCarpeta: 1, CodigoEmpresa: 1, NombreCarpeta: 'Raíz', CodigoExterno: 'CRP-1' },
      { CodigoCarpeta: 2, CodigoEmpresa: 1, NombreCarpeta: 'Hija', CodigoCarpetaPadre: 1, CodigoExterno: 'CRP-2' },
    ]);
    componente.casos.set([caso, { ...caso, CodigoCasoPrueba: 3, CodigoCarpeta: 2 }]);
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.abrirSeleccionCasos();
    componente.seleccionarCarpeta(1, true);
    componente.agregarCasosSeleccionados();
    expect(agregarMultiples).toHaveBeenCalledWith(1, {
      CodigosCarpeta: [1, 2], CodigosCasoPrueba: [], IncluirSubcarpetas: false,
    }, 1);
  });

  it('agrupa por jerarquía y conserva los detalles sin carpeta resuelta', () => {
    componente.carpetas.set([
      { CodigoCarpeta: 1, CodigoEmpresa: 1, NombreCarpeta: 'Raíz', CodigoExterno: 'CRP-1' },
    ]);
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2, CodigoResultado: 1, CodigoUsuario: 1,
      CasoPrueba: { CodigoCarpeta: 2, Carpeta: { CodigoCarpeta: 2, NombreCarpeta: 'Hija', CodigoCarpetaPadre: 1 } },
    };
    const sinCarpeta: DetalleEjecucionRespuesta = { ...detalle, CodigoEjecucionPruebaDetalle: 4, CasoPrueba: { Carpeta: null } };
    componente.ejecucionSeleccionada.set({ ...ejecucion, Detalles: [detalle, sinCarpeta] });
    expect(componente.gruposDetalles().map((grupo) => [grupo.codigo, grupo.profundidad, grupo.detalles.length]))
      .toEqual([[1, 0, 0], [2, 1, 1]]);
    expect(componente.detallesSinCarpeta()).toEqual([sinCarpeta]);
  });

  it('no agrega casos sin selección ni en una ejecución finalizada', () => {
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.agregarCasosSeleccionados();
    expect(agregarMultiples).not.toHaveBeenCalled();
    componente.casosSeleccionados.set(new Set([2]));
    componente.ejecucionSeleccionada.set({ ...ejecucion, CodigoEstadoEjecucion: 2 });
    componente.agregarCasosSeleccionados();
    expect(agregarMultiples).not.toHaveBeenCalled();
  });

  it('conserva la selección cuando el backend rechaza el lote', () => {
    const error = { status: 404, error: { message: 'Uno o más casos no existen.' } };
    agregarMultiples.mockReturnValue(throwError(() => error));
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.abrirSeleccionCasos();
    componente.seleccionarCaso(2, true);
    componente.agregarCasosSeleccionados();
    expect(mostrarError).toHaveBeenCalledWith(error);
    expect(componente.mostrarSeleccionCasos()).toBe(true);
    expect(componente.casosSeleccionados().has(2)).toBe(true);
  });
});
