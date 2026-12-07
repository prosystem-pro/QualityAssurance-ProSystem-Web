import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { CasoPruebaListado, CasosPruebaServicio } from '../../Servicios/Api/CasosPruebaServicio';
import {
  DetalleEjecucionRespuesta,
  EjecucionPruebaRespuesta,
  EjecucionesPruebaServicio,
} from '../../Servicios/Api/EjecucionesPruebaServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { LoginServicio } from '../../Servicios/Api/LoginServicio';
import { EjecucionesPruebaComponent } from './ejecuciones-prueba.component';

describe('EjecucionesPruebaComponent', () => {
  const respuesta = <T>(data: T) => ({ success: true, tipo: 'exito', message: 'Guardado', data });
  const ejecucion: EjecucionPruebaRespuesta = {
    CodigoEjecucionPrueba: 1,
    CodigoEmpresa: 1,
    CodigoUsuario: 1,
    NombreEjecucionPrueba: 'Ejecución',
    CodigoEstadoEjecucion: 1,
    Detalles: [],
  };
  const caso: CasoPruebaListado = {
    CodigoCasoPrueba: 2,
    CodigoEmpresa: 1,
    CodigoCarpeta: 1,
    CodigoPrioridad: 1,
    CodigoTipoPrueba: 1,
    CodigoEstadoCaso: 1,
    CodigoUsuario: 1,
    Titulo: 'Caso',
    CodigoExterno: 'CP-2',
    NombreUsuario: 'qa',
    Pasos: [
      { CodigoCasoPruebaPaso: 10, CodigoCasoPrueba: 2, Orden: 1, Accion: 'Primero' },
      { CodigoCasoPruebaPaso: 11, CodigoCasoPrueba: 2, Orden: 2, Accion: 'Segundo' },
    ],
  };
  let componente: EjecucionesPruebaComponent;
  let fixture: ComponentFixture<EjecucionesPruebaComponent>;
  let queryParams: Record<string, string>;
  let obtenerEjecucion: ReturnType<typeof vi.fn>;
  let navegar: ReturnType<typeof vi.fn>;
  let crear: ReturnType<typeof vi.fn>;
  let editar: ReturnType<typeof vi.fn>;
  let crearResultado: ReturnType<typeof vi.fn>;
  let editarResultado: ReturnType<typeof vi.fn>;
  let eliminarResultado: ReturnType<typeof vi.fn>;
  let editarDetalle: ReturnType<typeof vi.fn>;
  let agregarMultiples: ReturnType<typeof vi.fn>;
  let mostrarError: ReturnType<typeof vi.fn>;
  let alerta: ReturnType<typeof vi.fn>;
  let agregarComentario: ReturnType<typeof vi.fn>;
  let editarComentario: ReturnType<typeof vi.fn>;
  let eliminarComentario: ReturnType<typeof vi.fn>;
  let subirImagen: ReturnType<typeof vi.fn>;
  let obtenerImagen: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    queryParams = {};
    obtenerEjecucion = vi.fn(() => of(respuesta(ejecucion)));
    navegar = vi.fn(() => Promise.resolve(true));
    crear = vi.fn(() => of(respuesta(ejecucion)));
    editar = vi.fn(() => of(respuesta(ejecucion)));
    crearResultado = vi.fn(() =>
      of(respuesta({ CodigoResultadoEjecucion: 4, Nombre: 'NO EJECUTADO' })),
    );
    editarResultado = vi.fn(() => of(respuesta({ CodigoResultadoEjecucion: 1, Nombre: 'PASA' })));
    eliminarResultado = vi.fn(() => of(respuesta({ CodigoResultadoEjecucion: 1, Nombre: 'PASA' })));
    editarDetalle = vi.fn(() => of(respuesta({})));
    agregarMultiples = vi.fn(() =>
      of(respuesta({ TotalCreados: 2, TotalOmitidos: 1, CodigosCasoOmitidos: [99], Creados: [] })),
    );
    mostrarError = vi.fn();
    alerta = vi.fn();
    agregarComentario = vi.fn();
    editarComentario = vi.fn();
    eliminarComentario = vi.fn();
    subirImagen = vi.fn();
    obtenerImagen = vi.fn();
    TestBed.configureTestingModule({
      imports: [EjecucionesPruebaComponent],
      providers: [
        {
          provide: EjecucionesPruebaServicio,
          useValue: {
            Listado: () => of(respuesta([ejecucion])),
            ListadoResultados: () =>
              of(
                respuesta([
                  { CodigoResultadoEjecucion: 1, Nombre: 'PASA' },
                  { CodigoResultadoEjecucion: 9, Nombre: 'NO EJECUTADO' },
                ]),
              ),
            Crear: crear,
            Editar: editar,
            CrearResultado: crearResultado,
            EditarResultado: editarResultado,
            EliminarResultado: eliminarResultado,
            EditarDetalle: editarDetalle,
            AgregarComentario: agregarComentario,
            EditarComentario: editarComentario,
            EliminarComentario: eliminarComentario,
            SubirImagenComentario: subirImagen,
            ObtenerImagenComentario: obtenerImagen,
            AgregarDetallesMultiples: agregarMultiples,
            Obtener: obtenerEjecucion,
          },
        },
        {
          provide: CasosPruebaServicio,
          useValue: {
            ListadoCasoPrueba: () => of(respuesta([caso])),
            ListadoCarpeta: () =>
              of(
                respuesta([
                  {
                    CodigoCarpeta: 1,
                    CodigoEmpresa: 1,
                    NombreCarpeta: 'Raíz',
                    CodigoExterno: 'CRP-1',
                  },
                ]),
              ),
          },
        },
        {
          provide: AlertaServicio,
          useValue: {
            MostrarAlerta: alerta,
            MostrarExito: vi.fn(),
            MostrarError: mostrarError,
            Confirmacion: () => Promise.resolve(true),
          },
        },
        { provide: EmpresaSeleccionadaServicio, useValue: { codigoEmpresa: signal(1) } },
        { provide: LoginServicio, useValue: { ObtenerUsuario: () => ({ CodigoUsuario: 1, NombreUsuario: 'qa' }) } },
        { provide: ActivatedRoute, useValue: { get snapshot() { return { queryParamMap: convertToParamMap(queryParams) }; } } },
        { provide: Router, useValue: { navigate: navegar } },
      ],
    });
    fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('regresa a la ejecución y al caso de origen desde los parámetros de navegación', () => {
    fixture.destroy();
    queryParams = { empresa: '1', ejecucion: '1', detalle: '23' };
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 23,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2,
      CodigoUsuario: 1,
      CodigoResultadoEjecucion: 2,
      CasoPrueba: { CodigoCarpeta: 1, CodigoExterno: 'CP-2', Titulo: 'Caso' },
      Resultado: { Nombre: 'Fallido' },
    };
    obtenerEjecucion.mockReturnValue(of(respuesta({ ...ejecucion, Detalles: [detalle] })));
    fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();

    expect(componente.ejecucionSeleccionada()?.CodigoEjecucionPrueba).toBe(1);
    expect(obtenerEjecucion).toHaveBeenCalledWith(1, 1);
    expect(componente.detalles().map((item) => item.CodigoEjecucionPruebaDetalle)).toEqual([23]);
    expect(componente.gruposDetalles().map((grupo) => grupo.codigo)).toEqual([1]);
    expect(componente.carpetasCerradasEjecucion().has(1)).toBe(false);
    expect(fixture.nativeElement.querySelector('#execution-detail-23')).not.toBeNull();
    expect(navegar).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: {}, replaceUrl: true,
    }));
  });

  it('presenta las acciones principales de ejecuciones con los nuevos botones', () => {
    expect(document.querySelector('.execution-sidebar h1')?.textContent).toContain('Ejecuciones de prueba');
    const botones = Array.from(document.querySelectorAll('.execution-page-actions button')) as HTMLButtonElement[];
    expect(botones.map((boton) => boton.textContent?.trim())).toEqual([
      'Resultados',
      'Ejecución',
    ]);
    expect(botones.every((boton) => boton.querySelector('svg.execution-action-icon'))).toBe(true);
    expect(botones.every((boton) => boton.closest('.execution-sidebar'))).toBe(true);
  });

  it('permite finalizar únicamente al editar', () => {
    componente.editarEjecucion(ejecucion);
    componente.formularioEjecucion.CodigoEstadoEjecucion = 2;
    componente.guardarEjecucion();
    expect(editar).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ CodigoEstadoEjecucion: 2 }),
      1,
    );
  });

  it('abre los comentarios de una ejecución finalizada desde el icono de ojo', () => {
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoUsuario: 1, CasoPrueba: { Titulo: 'Inicio de sesión' },
    };
    const finalizada = { ...ejecucion, CodigoEstadoEjecucion: 2, Detalles: [detalle] };
    vi.spyOn(TestBed.inject(EjecucionesPruebaServicio), 'Listado').mockReturnValue(of(respuesta([finalizada])));
    fixture.componentInstance.ejecucionSeleccionada.set(finalizada);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Inicio de sesión');
    const boton = fixture.nativeElement.querySelector('[aria-label="Ver comentarios: Inicio de sesión"]') as HTMLButtonElement;
    expect(boton.textContent?.trim()).toBe('');
    expect(boton.querySelector('svg')).not.toBeNull();
    boton.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.soloLecturaComentarios()).toBe(true);
    expect(fixture.componentInstance.mostrarFormularioDetalle()).toBe(true);
    fixture.destroy();
  });

  it('no cierra al pulsar fuera al ejecutar o editar, pero sí con el botón de cerrar', () => {
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const vista = fixture.componentInstance;
    vista.ejecucionSeleccionada.set(ejecucion);
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoUsuario: 1,
    };
    for (const modo of ['ejecucion', 'edicion'] as const) {
      if (modo === 'ejecucion') vista.iniciarEjecucion(detalle);
      else vista.editarDetalle(detalle);
      fixture.detectChanges();
      expect(vista.mostrarFormularioDetalle()).toBe(true);
      expect(vista.modoFormularioDetalle()).toBe(modo);
      vista.formularioDetalle.ResultadoReal = 'Texto sin guardar';
      (fixture.nativeElement.querySelector('.execution-run-backdrop') as HTMLElement).click();
      fixture.detectChanges();
      expect(vista.mostrarFormularioDetalle()).toBe(true);
      expect(vista.formularioDetalle.ResultadoReal).toBe('Texto sin guardar');
      (fixture.nativeElement.querySelector('.execution-close-button') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(vista.mostrarFormularioDetalle()).toBe(false);
    }
    vista.verComentarios(detalle);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.execution-run-backdrop') as HTMLElement).click();
    fixture.detectChanges();
    expect(vista.mostrarFormularioDetalle()).toBe(false);
    fixture.destroy();
  });

  it('crea sin enviar estado ni campos generados', () => {
    componente.abrirNuevaEjecucion();
    componente.formularioEjecucion.NombreEjecucionPrueba = 'Nueva';
    componente.formularioEjecucion.CodigoEstadoEjecucion = 2;
    componente.guardarEjecucion();
    expect(crear).toHaveBeenCalledWith(
      {
        NombreEjecucionPrueba: 'Nueva',
        Descripcion: null,
      },
      1,
    );
  });

  it('deja sin resultado los pasos que aún no se han ejecutado', () => {
    componente.ejecucionSeleccionada.set(ejecucion);
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1,
      CodigoUsuario: 1,
      Pasos: [],
    };
    componente.editarDetalle(detalle);
    expect(componente.formularioDetalle.Pasos.map((paso) => paso.CodigoResultadoEjecucion)).toEqual([
      null,
      null,
    ]);
    componente.resultados.set([{ CodigoResultadoEjecucion: 1, Nombre: 'PASA' }]);
    componente.editarDetalle(detalle);
    expect(componente.formularioDetalle.Pasos[0].CodigoResultadoEjecucion).toBeNull();
  });

  it('muestra las precondiciones al ejecutar y editar el caso', async () => {
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const vista = fixture.componentInstance;
    vista.ejecucionSeleccionada.set(ejecucion);
    fixture.detectChanges();
    await fixture.whenStable();
    vista.casos.set([{ ...caso, Precondiciones: 'Usuario registrado\nSesión activa' }]);
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2, CodigoUsuario: 1,
    };
    vista.iniciarEjecucion(detalle);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.execution-preconditions')?.textContent)
      .toContain('Usuario registrado\nSesión activa');
    vista.cancelarEjecucion();
    vista.editarDetalle(detalle);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.execution-preconditions')?.textContent)
      .toContain('Usuario registrado\nSesión activa');
    vista.casos.set([{ ...caso, Precondiciones: null }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.execution-preconditions')?.textContent)
      .toContain('Sin precondiciones');
    vista.casos.set([caso]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.execution-preconditions')?.textContent)
      .toContain('No disponibles');
    fixture.destroy();
  });

  it('guarda el borrador como comentario nuevo sin enviar el campo anterior', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1, CodigoUsuario: 1,
    };
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.editarDetalle(detalle);
    componente.formularioDetalle.Pasos.forEach((paso) => paso.CodigoResultadoEjecucion = 1);
    componente.nuevoComentario = '  Nota nueva  ';
    componente.guardarDetalle();
    const datos = editarDetalle.mock.calls[0][2];
    expect(datos.Comentarios).toEqual(['Nota nueva']);
    expect(datos).not.toHaveProperty('Comentario');
  });

  it('agrega, edita y elimina comentarios actualizando el historial sin modificar el formulario', async () => {
    const comentario = { CodigoComentario: 9, CodigoEjecucionPruebaDetalle: 3, CodigoUsuario: 1, Texto: 'Primero', NombreUsuario: 'qa' };
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1, CodigoUsuario: 1, Comentarios: [comentario],
    };
    componente.ejecucionSeleccionada.set({ ...ejecucion, Detalles: [detalle] });
    componente.editarDetalle(detalle);
    componente.formularioDetalle.ResultadoReal = 'borrador';
    const nuevo = { ...comentario, CodigoComentario: 10, Texto: 'Segundo' };
    agregarComentario.mockReturnValue(of(respuesta({ ...detalle, Comentarios: [comentario, nuevo] })));
    componente.nuevoComentario = '  Segundo  ';
    componente.agregarComentario();
    expect(agregarComentario).toHaveBeenCalledWith(1, 3, 'Segundo', 1);
    expect(componente.comentarios()).toEqual([comentario, nuevo]);
    expect(componente.nuevoComentario).toBe('');
    componente.editarComentario(comentario);
    componente.textoComentarioEditado = 'Actualizado';
    const actualizado = { ...comentario, Texto: 'Actualizado' };
    editarComentario.mockReturnValue(of(respuesta({ ...detalle, Comentarios: [actualizado, nuevo] })));
    componente.guardarComentarioEditado(comentario);
    expect(editarComentario).toHaveBeenCalledWith(1, 3, 9, 'Actualizado', 1);
    expect(componente.comentarios()).toEqual([actualizado, nuevo]);
    eliminarComentario.mockReturnValue(of(respuesta({ ...detalle, Comentarios: [nuevo] })));
    componente.eliminarComentario(actualizado);
    await Promise.resolve();
    expect(eliminarComentario).toHaveBeenCalledWith(1, 3, 9, 1);
    expect(componente.comentarios()).toEqual([nuevo]);
    expect(componente.formularioDetalle.ResultadoReal).toBe('borrador');
    expect(componente.puedeModificarComentario({ ...nuevo, CodigoUsuario: 2 })).toBe(false);
  });

  it('conserva y reintenta solo las imágenes fallidas sin duplicar el comentario', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2, CodigoUsuario: 1, Comentarios: [],
    };
    const comentario = { CodigoComentario: 9, CodigoEjecucionPruebaDetalle: 3, CodigoUsuario: 1, Texto: 'Nota' };
    componente.ejecucionSeleccionada.set({ ...ejecucion, Detalles: [detalle] });
    componente.editarDetalle(detalle);
    const primera = new File(['a'], 'a.png', { type: 'image/png' });
    const segunda = new File(['b'], 'b.png', { type: 'image/png' });
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', { value: [primera, segunda] });
    input.addEventListener('change', (evento) => componente.seleccionarImagenes(evento));
    input.dispatchEvent(new Event('change'));
    componente.guardarDetalle();
    expect(editarDetalle).not.toHaveBeenCalled();
    agregarComentario.mockReturnValue(of(respuesta({ ...detalle, Comentarios: [comentario] })));
    subirImagen.mockReturnValueOnce(of(respuesta({ ...detalle, Comentarios: [comentario] })))
      .mockReturnValueOnce(throwError(() => new Error('Error de subida')))
      .mockReturnValueOnce(of(respuesta({ ...detalle, Comentarios: [comentario] })));
    componente.nuevoComentario = 'Nota';
    componente.agregarComentario();
    expect(agregarComentario).toHaveBeenCalledTimes(1);
    expect(subirImagen).toHaveBeenNthCalledWith(1, 1, 3, 9, primera, 1);
    expect(componente.imagenesPendientes()).toEqual([segunda]);
    expect(mostrarError).toHaveBeenCalled();
    componente.subirImagenesPendientes();
    expect(subirImagen).toHaveBeenNthCalledWith(3, 1, 3, 9, segunda, 1);
    expect(componente.imagenesPendientes()).toEqual([]);
    expect(agregarComentario).toHaveBeenCalledTimes(1);
  });

  it('rechaza imágenes inválidas y requiere texto para crear un comentario', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2, CodigoUsuario: 1,
    };
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.editarDetalle(detalle);
    const input = document.createElement('input');
    input.type = 'file';
    Object.defineProperty(input, 'files', { value: [
      new File(['x'], 'archivo.txt', { type: 'text/plain' }),
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.png', { type: 'image/png' }),
      new File(['x'], 'ok.png', { type: 'image/png' }),
    ] });
    input.addEventListener('change', (evento) => componente.seleccionarImagenes(evento));
    input.dispatchEvent(new Event('change'));
    expect(componente.imagenesPendientes()).toHaveLength(1);
    expect(alerta).toHaveBeenCalledWith(expect.stringContaining('JPEG'));
    componente.agregarComentario();
    expect(agregarComentario).not.toHaveBeenCalled();
  });

  it('conserva una imagen pegada cuando no se puede identificar el comentario creado', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoUsuario: 1, Comentarios: [],
    };
    componente.ejecucionSeleccionada.set({ ...ejecucion, Detalles: [detalle] });
    componente.editarDetalle(detalle);
    const archivo = new File(['x'], 'pegada.png', { type: 'image/png' });
    const evento = new Event('paste', { cancelable: true });
    Object.defineProperty(evento, 'clipboardData', { value: {
      items: [{ kind: 'file', type: 'image/png', getAsFile: () => archivo }],
    } });
    const textarea = document.createElement('textarea');
    textarea.addEventListener('paste', (e) => componente.pegarImagenes(e));
    textarea.dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(true);
    const comentario = { CodigoEjecucionPruebaDetalle: 3, CodigoUsuario: 1, Texto: 'Nota' };
    agregarComentario.mockReturnValue(of(respuesta({ ...detalle, Comentarios: [
      { ...comentario, CodigoComentario: 9 }, { ...comentario, CodigoComentario: 10 },
    ] })));
    componente.nuevoComentario = 'Nota';
    componente.agregarComentario();
    expect(componente.comentarioImagenesPendientes()).toBe(-1);
    expect(componente.imagenesPendientes()).toEqual([archivo]);
    expect(componente.nuevoComentario).toBe('');
    componente.agregarComentario();
    expect(agregarComentario).toHaveBeenCalledTimes(1);
    expect(subirImagen).not.toHaveBeenCalled();
    expect(mostrarError).toHaveBeenCalled();
  });

  it('consulta imágenes en ejecución finalizada y libera la URL al cerrar', () => {
    const imagen = { CodigoComentarioImagen: 12, NombreOriginal: 'a.png', TipoContenido: 'image/png', TamanoBytes: 1 };
    const comentario = { CodigoComentario: 9, CodigoEjecucionPruebaDetalle: 3, CodigoUsuario: 1, Texto: 'Nota', Imagenes: [imagen] };
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoUsuario: 1, Comentarios: [comentario],
    };
    const crearUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:imagen');
    const revocarUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    try {
      obtenerImagen.mockReturnValue(of(new Blob(['a'], { type: 'image/png' })));
      componente.ejecucionSeleccionada.set({ ...ejecucion, CodigoEstadoEjecucion: 2, Detalles: [detalle] });
      componente.verComentarios(detalle);
      expect(obtenerImagen).toHaveBeenCalledWith(1, 3, 9, 12, 1);
      expect(componente.urlsImagenes().get(12)).toBe('blob:imagen');
      expect(componente.puedeModificarComentario(comentario)).toBe(false);
      componente.guardarDetalle();
      expect(editarDetalle).not.toHaveBeenCalled();
      componente.cancelarEjecucion();
      expect(revocarUrl).toHaveBeenCalledWith('blob:imagen');
    } finally {
      crearUrl.mockRestore();
      revocarUrl.mockRestore();
    }
  });

  it('cancela descargas pendientes al cerrar para no crear URL obsoletas', () => {
    const imagen = { CodigoComentarioImagen: 12, NombreOriginal: 'a.png', TipoContenido: 'image/png', TamanoBytes: 1 };
    const comentario = { CodigoComentario: 9, CodigoEjecucionPruebaDetalle: 3, CodigoUsuario: 1, Texto: 'Nota', Imagenes: [imagen] };
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoUsuario: 1, Comentarios: [comentario],
    };
    const descarga = new Subject<Blob>();
    obtenerImagen.mockReturnValue(descarga);
    const crearUrl = vi.spyOn(URL, 'createObjectURL');
    try {
      componente.ejecucionSeleccionada.set({ ...ejecucion, CodigoEstadoEjecucion: 2, Detalles: [detalle] });
      componente.verComentarios(detalle);
      componente.cancelarEjecucion();
      descarga.next(new Blob(['a']));
      expect(crearUrl).not.toHaveBeenCalled();
      expect(componente.urlsImagenes().size).toBe(0);
    } finally {
      crearUrl.mockRestore();
    }
  });

  it('rechaza comentarios vacíos y conserva el borrador si falla la API', () => {
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.editarDetalle({
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1, CodigoUsuario: 1,
    });
    componente.nuevoComentario = '   ';
    componente.agregarComentario();
    expect(agregarComentario).not.toHaveBeenCalled();
    const error = new Error('Error al guardar');
    agregarComentario.mockReturnValue(throwError(() => error));
    componente.nuevoComentario = 'Nota';
    componente.agregarComentario();
    expect(componente.nuevoComentario).toBe('Nota');
    expect(mostrarError).toHaveBeenCalledWith(error);
  });

  it('muestra autor, fecha y acciones solo para comentarios propios', () => {
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const vista = fixture.componentInstance;
    vista.ejecucionSeleccionada.set(ejecucion);
    vista.editarDetalle({
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1, CodigoUsuario: 1,
      Comentarios: [
        { CodigoComentario: 9, CodigoEjecucionPruebaDetalle: 3, CodigoUsuario: 1, Texto: 'Mi nota', NombreUsuario: 'Ana', FechaCreacion: new Date(2026, 10, 30, 14, 25), Imagenes: [
          { CodigoComentarioImagen: 11, NombreOriginal: 'uno.png', TipoContenido: 'image/png', TamanoBytes: 1 },
          { CodigoComentarioImagen: 12, NombreOriginal: 'dos.png', TipoContenido: 'image/png', TamanoBytes: 1 },
        ] },
        { CodigoComentario: 10, CodigoEjecucionPruebaDetalle: 3, CodigoUsuario: 2, Texto: 'Otra nota', NombreUsuario: 'Luis', Imagenes: [
          { CodigoComentarioImagen: 13, NombreOriginal: 'otro.png', TipoContenido: 'image/png', TamanoBytes: 1 },
        ] },
        { CodigoComentario: 14, CodigoEjecucionPruebaDetalle: 3, CodigoUsuario: 1, Texto: 'Otra nota de Ana', NombreUsuario: 'Ana' },
      ],
    });
    vista.urlsImagenes.set(new Map([[11, 'blob:uno'], [12, 'blob:dos'], [13, 'blob:otro']]));
    vista.seccionEjecucion.set('comentarios');
    fixture.detectChanges();
    const tarjetas: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.comment-card');
    const composer = fixture.nativeElement.querySelector('.comment-composer') as HTMLElement;
    const lista = fixture.nativeElement.querySelector('.comment-list') as HTMLElement;
    expect(composer.compareDocumentPosition(lista) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(composer.querySelector('textarea')).not.toBeNull();
    expect(composer.querySelector('.comment-composer-image')).not.toBeNull();
    expect(composer.querySelector('.comment-composer-submit')?.getAttribute('aria-label')).toBe('Guardar comentario');
    expect(composer.querySelector('.comment-composer-submit')?.textContent).toContain('Guardar');
    expect(tarjetas.length).toBe(3);
    const autores = Array.from(tarjetas, (tarjeta) => tarjeta.querySelector<HTMLElement>('.comment-author')!);
    expect(autores[0].style.backgroundColor).toBeTruthy();
    expect(autores[0].style.backgroundColor).toBe(autores[2].style.backgroundColor);
    expect(autores[0].style.backgroundColor).not.toBe(autores[1].style.backgroundColor);
    (tarjetas[0].querySelector('app-visor-imagen .miniatura') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-label="Imagen ampliada: uno.png"]')).not.toBeNull();
    (fixture.nativeElement.querySelector('[aria-label="Cerrar imagen"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[aria-label="Imagen ampliada: uno.png"]')).toBeNull();
    expect(vista.mostrarFormularioDetalle()).toBe(true);
    expect(tarjetas[0].textContent).toContain('Ana');
    expect(tarjetas[0].textContent).toContain('30/11/2026, 14:25');
    const botonEditar = tarjetas[0].querySelector<HTMLButtonElement>('.comment-edit-trigger');
    const botonEliminar = tarjetas[0].querySelector<HTMLButtonElement>('.comment-delete-button');
    const botonAdjuntar = tarjetas[0].querySelector<HTMLButtonElement>('.comment-attach-button');
    const selectorImagen = tarjetas[0].querySelector<HTMLInputElement>('.comment-record input[type="file"]');
    expect(botonEditar?.getAttribute('aria-label')).toBe('Editar comentario de Ana');
    expect(botonEliminar?.getAttribute('aria-label')).toBe('Eliminar comentario de Ana');
    expect(botonAdjuntar?.getAttribute('aria-label')).toBe('Adjuntar imagen al comentario de Ana');
    expect(botonAdjuntar?.parentElement).toBe(botonEliminar?.parentElement);
    const abrirSelector = vi.spyOn(selectorImagen!, 'click').mockImplementation(() => {});
    botonAdjuntar!.click();
    expect(abrirSelector).toHaveBeenCalledOnce();
    const seleccionar = vi.spyOn(vista, 'seleccionarImagenes').mockImplementation(() => {});
    selectorImagen!.dispatchEvent(new Event('change'));
    expect(seleccionar).toHaveBeenCalledWith(expect.any(Event), vista.comentarios()[0]);
    expect(vista.comentarioEnEdicion()).toBeNull();
    const imagenes = tarjetas[0].querySelectorAll('.comment-image-preview');
    expect(imagenes.length).toBe(2);
    expect(imagenes[0].querySelector('img')?.getAttribute('alt')).toBe('uno.png');
    const eliminarImagen = vi.spyOn(vista, 'eliminarImagen').mockImplementation(() => {});
    imagenes[1].querySelector<HTMLButtonElement>('.comment-image-delete')!.click();
    expect(eliminarImagen).toHaveBeenCalledWith(vista.comentarios()[0], 12);
    expect(tarjetas[1].textContent).toContain('Luis');
    expect(tarjetas[1].querySelector('.comment-edit-trigger')).toBeNull();
    expect(tarjetas[1].querySelector('.comment-delete-button')).toBeNull();
    expect(tarjetas[1].querySelector('.comment-attach-button')).toBeNull();
    expect(tarjetas[1].querySelector('.comment-image-delete')).toBeNull();

    const eliminar = vi.spyOn(vista, 'eliminarComentario').mockImplementation(() => {});
    botonEliminar!.click();
    expect(eliminar).toHaveBeenCalledOnce();
    expect(vista.comentarioEnEdicion()).toBeNull();
    botonEditar!.click();
    fixture.detectChanges();
    expect(vista.comentarioEnEdicion()).toBe(9);
    expect(fixture.nativeElement.querySelector('#editar-comentario-9')).not.toBeNull();
    expect(tarjetas[0].querySelector('.comment-attach-button')).not.toBeNull();
    vista.cancelarEdicionComentario();
    vista.soloLecturaComentarios.set(true);
    fixture.detectChanges();
    const tarjetaFinalizada: HTMLElement = fixture.nativeElement.querySelector('.comment-card');
    expect(tarjetaFinalizada.querySelector('.comment-attach-button')).toBeNull();
    expect(tarjetaFinalizada.querySelector('.comment-image-delete')).toBeNull();
    expect(tarjetaFinalizada.querySelectorAll('.comment-image-preview img')).toHaveLength(2);
  });

  it('al editar conserva resultados guardados e incluye pasos originales sin resultado', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1,
      CodigoUsuario: 1,
      Pasos: [
        {
          CodigoEjecucionPruebaDetalle: 3,
          CodigoCasoPruebaPaso: 10,
          Orden: 1,
          CodigoResultadoEjecucion: 1,
          Comentario: 'Guardado',
        },
      ],
    };
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.editarDetalle(detalle);
    expect(
      componente.formularioDetalle.Pasos.map((paso) => [
        paso.CodigoCasoPruebaPaso,
        paso.CodigoResultadoEjecucion,
        paso.Comentario,
      ]),
    ).toEqual([
      [10, 1, 'Guardado'],
      [11, null, ''],
    ]);
    componente.formularioDetalle.Pasos[1].CodigoResultadoEjecucion = 1;
    componente.guardarDetalle();
    expect(editarDetalle).toHaveBeenCalledWith(
      1,
      3,
      expect.objectContaining({
        CodigoResultadoEjecucion: 1,
        Pasos: [
          expect.objectContaining({
            CodigoCasoPruebaPaso: 10,
            Orden: 1,
            CodigoResultadoEjecucion: 1,
            Comentario: 'Guardado',
          }),
          expect.objectContaining({
            CodigoCasoPruebaPaso: 11,
            Orden: 2,
            CodigoResultadoEjecucion: 1,
          }),
        ],
      }),
      1,
    );
  });

  it('actualiza el estado desde el selector y persiste solo el nuevo resultado', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1,
      CodigoUsuario: 1,
    };
    componente.ejecucionSeleccionada.set({ ...ejecucion, Detalles: [detalle] });
    componente.resultados.set([
      { CodigoResultadoEjecucion: 1, Nombre: 'Fallido' },
      { CodigoResultadoEjecucion: 2, Nombre: 'Aprobado' },
    ]);

    componente.cambiarEstadoDetalle(detalle, 2);

    expect(editarDetalle).toHaveBeenCalledWith(1, 3, { CodigoResultadoEjecucion: 2 }, 1);
    expect(componente.detalles()[0].CodigoResultadoEjecucion).toBe(2);
    expect(componente.detalles()[0].Resultado?.Nombre).toBe('Aprobado');
    expect(componente.versionEstadisticas()).toBe(1);
  });

  it('restaura el estado anterior si el API rechaza el cambio', () => {
    const error = { status: 409, error: { message: 'No se pudo actualizar el estado.' } };
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1,
      CodigoUsuario: 1,
    };
    componente.ejecucionSeleccionada.set({ ...ejecucion, Detalles: [detalle] });
    componente.resultados.set([
      { CodigoResultadoEjecucion: 1, Nombre: 'Fallido' },
      { CodigoResultadoEjecucion: 2, Nombre: 'Aprobado' },
    ]);
    editarDetalle.mockReturnValue(throwError(() => error));

    componente.cambiarEstadoDetalle(detalle, 2);

    expect(componente.resultadoDetalleActual(detalle)).toBe(1);
    expect(mostrarError).toHaveBeenCalledWith(error);
    expect(componente.versionEstadisticas()).toBe(0);
  });

  it('actualiza el progreso visual cuando se documenta un paso', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 9,
      CodigoUsuario: 1,
      Pasos: [],
    };
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.editarDetalle(detalle);

    expect(componente.pasosCompletados()).toBe(0);
    expect(componente.progresoPasos()).toBe(0);

    componente.formularioDetalle.Pasos[0].ResultadoObtenido = 'Se mostró el resultado esperado';

    expect(componente.pasosCompletados()).toBe(1);
    expect(componente.progresoPasos()).toBe(50);
  });

  it('mide el tiempo activo y lo envía al guardar la ejecución', () => {
    vi.useFakeTimers();
    try {
      const detalle: DetalleEjecucionRespuesta = {
        CodigoEjecucionPruebaDetalle: 3,
        CodigoEjecucionPrueba: 1,
        CodigoCasoPrueba: 2,
        CodigoResultadoEjecucion: 9,
        TiempoEjecucionSegundos: 90,
        CodigoUsuario: 1,
        Pasos: [],
      };
      componente.ejecucionSeleccionada.set(ejecucion);
      componente.iniciarEjecucion(detalle);
      expect(componente.tiempoEjecucionActual()).toBe(0);
      componente.formularioDetalle.CodigoResultadoEjecucion = 1;
      componente.formularioDetalle.Pasos.forEach(
        (paso) => (paso.CodigoResultadoEjecucion = 1),
      );
      vi.advanceTimersByTime(3_200);
      componente.guardarDetalle();

      expect(editarDetalle).toHaveBeenCalledWith(
        1,
        3,
        expect.objectContaining({ TiempoEjecucionSegundos: 3 }),
        1,
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('mantiene congelado el tiempo guardado al editar un resultado', () => {
    vi.useFakeTimers();
    try {
      const detalle: DetalleEjecucionRespuesta = {
        CodigoEjecucionPruebaDetalle: 3,
        CodigoEjecucionPrueba: 1,
        CodigoCasoPrueba: 2,
        CodigoResultadoEjecucion: 1,
        TiempoEjecucionSegundos: 47,
        CodigoUsuario: 1,
        Pasos: [],
      };
      componente.ejecucionSeleccionada.set(ejecucion);
      componente.editarDetalle(detalle);
      expect(componente.tiempoEjecucionActual()).toBe(47);
      vi.advanceTimersByTime(4_000);
      expect(componente.tiempoEjecucionActual()).toBe(47);
      componente.formularioDetalle.Pasos.forEach(
        (paso) => (paso.CodigoResultadoEjecucion = 1),
      );
      componente.guardarDetalle();

      expect(editarDetalle).toHaveBeenCalledWith(
        1,
        3,
        expect.objectContaining({ TiempoEjecucionSegundos: 47 }),
        1,
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('avisa cuando el catálogo de resultados está vacío', () => {
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.resultados.set([]);
    componente.abrirSeleccionCasos();
    expect(componente.mostrarSeleccionCasos()).toBe(false);
    expect(alerta).toHaveBeenCalledWith(
      expect.stringContaining('catálogo de resultados está vacío'),
    );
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
    componente.formularioResultado = {
      Nombre: '  OMITIDO  ',
      Estatus: 1,
    };
    componente.guardarResultado();
    expect(crearResultado).toHaveBeenCalledWith({ Nombre: 'OMITIDO' }, 1);
    componente.editarResultado({ CodigoResultadoEjecucion: 4, Nombre: 'OMITIDO', Estatus: 1 });
    componente.formularioResultado.Estatus = 0;
    componente.guardarResultado();
    expect(editarResultado).toHaveBeenCalledWith(
      4,
      { Nombre: 'OMITIDO', Estatus: 0 },
      1,
    );
  });

  it('limita la captura de ejecución a aprobado y fallido y asigna los colores por estado', () => {
    componente.resultados.set([
      { CodigoResultadoEjecucion: 1, Nombre: 'Aprobado' },
      { CodigoResultadoEjecucion: 2, Nombre: 'Fallido' },
      { CodigoResultadoEjecucion: 3, Nombre: 'Bloqueado' },
      { CodigoResultadoEjecucion: 4, Nombre: 'No Ejecutado' },
      { CodigoResultadoEjecucion: 5, Nombre: 'Omitido' },
    ]);

    expect(componente.resultadosParaEjecucion().map((resultado) => resultado.Nombre)).toEqual([
      'Aprobado',
      'Fallido',
    ]);
    expect(componente.resultados()).toHaveLength(5);
    expect(componente.claseResultado('Aprobado')).toBe('status-approved');
    expect(componente.claseResultado('Fallido')).toBe('status-failed');
    expect(componente.claseResultado('Bloqueado')).toBe('status-blocked');
    expect(componente.claseResultado('No Ejecutado')).toBe('status-not-executed');
    expect(componente.claseResultado('Omitido')).toBe('status-omitted');
    expect(componente.claseTextoResultado('Aprobado')).toBe('status-text-approved');
    expect(componente.claseTextoResultado('Fallido')).toBe('status-text-failed');
    expect(componente.claseResultadoSelector(1)).toBe('execution-result-approved');
    expect(componente.claseResultadoSelector(2)).toBe('execution-result-failed');
    expect(componente.claseResultadoSelector(3)).toBe('execution-result-blocked');
    expect(componente.claseResultadoSelector(4)).toBe('execution-result-not-executed');
    expect(componente.claseResultadoSelector(5)).toBe('execution-result-omitted');
  });

  it('solo ofrece crear incidencias con permiso y resultado fallido guardado', () => {
    const usuario = vi.spyOn(TestBed.inject(LoginServicio), 'ObtenerUsuario')
      .mockReturnValue({ NombreUsuario: 'qa', Permisos: [{
        NombreRecurso: 'EjecucionPrueba', Permisos: [{ NombrePermiso: 'CrearIncidencia' }],
      }] });
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoUsuario: 1, Resultado: { Nombre: 'Fallido' },
    };
    expect(componente.puedeCrearIncidencia(detalle)).toBe(true);
    componente.estadosDetalleGuardando.set(new Set([3]));
    expect(componente.puedeCrearIncidencia(detalle)).toBe(false);
    componente.estadosDetalleGuardando.set(new Set());
    expect(componente.puedeCrearIncidencia({ ...detalle, Resultado: { Nombre: 'Aprobado' } })).toBe(false);
    usuario.mockReturnValue({ NombreUsuario: 'qa', Permisos: [{
      NombreRecurso: 'Incidencia', Permisos: [{ NombrePermiso: 'CrearIncidencia' }],
    }] });
    expect(componente.puedeCrearIncidencia(detalle)).toBe(true);
    usuario.mockReturnValue({ NombreUsuario: 'qa', Permisos: [{
      NombreRecurso: 'CasosDePrueba', Permisos: [{ NombrePermiso: 'CrearIncidencia' }],
    }] });
    expect(componente.puedeCrearIncidencia(detalle)).toBe(false);
    usuario.mockReturnValue({ NombreUsuario: 'qa' });
    expect(componente.puedeCrearIncidencia(detalle)).toBe(false);
    usuario.mockRestore();
  });

  it('actualiza el resultado y cierra su menú al seleccionar una opción', () => {
    componente.formularioDetalle.CodigoResultadoEjecucion = null;
    componente.mostrarMenuResultado.set(true);

    componente.seleccionarResultadoPrincipal(2);

    expect(componente.formularioDetalle.CodigoResultadoEjecucion).toBe(2);
    expect(componente.mostrarMenuResultado()).toBe(false);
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
    const error = {
      status: 409,
      error: {
        message: 'No se puede eliminar el resultado porque ya está siendo usado en ejecuciones.',
      },
    };
    eliminarResultado.mockReturnValue(throwError(() => error));
    componente.eliminarResultado({ CodigoResultadoEjecucion: 1, Nombre: 'PASA' });
    await Promise.resolve();
    expect(eliminarResultado).toHaveBeenCalledWith(1, 1);
    expect(mostrarError).toHaveBeenCalledWith(error);
  });

  it('incluye una ayuda rápida con los resultados de ejecución', () => {
    expect(componente.ayudaResultados.map((resultado) => resultado.valor)).toEqual([
      'No Ejecutado',
      'Aprobado',
      'Fallido',
      'Bloqueado',
      'Omitido',
    ]);
  });

  it('muestra Sin resultado cuando falta el estado y resuelve el estado guardado', () => {
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2,
      CodigoUsuario: 1,
    };
    componente.resultados.set([{ CodigoResultadoEjecucion: 2, Nombre: 'Aprobado' }]);

    expect(componente.resultadoDetalleActual(detalle)).toBeNull();
    expect(
      componente.resultadoDetalleActual({
        ...detalle,
        Resultado: { Nombre: 'Aprobado' },
      }),
    ).toBe(2);
  });

  it('selecciona descendientes, permite excluir casos y envía solo lo elegido', () => {
    componente.carpetas.set([
      { CodigoCarpeta: 1, CodigoEmpresa: 1, NombreCarpeta: 'Raíz', CodigoExterno: 'CRP-1' },
      {
        CodigoCarpeta: 2,
        CodigoEmpresa: 1,
        NombreCarpeta: 'Hija',
        CodigoCarpetaPadre: 1,
        CodigoExterno: 'CRP-2',
      },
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
    expect(agregarMultiples).toHaveBeenCalledWith(
      1,
      {
        CodigosCarpeta: [],
        CodigosCasoPrueba: [2, 3],
        IncluirSubcarpetas: false,
      },
      1,
    );
    expect(componente.resumenAgregados()?.CodigosCasoOmitidos).toEqual([99]);
    expect(componente.versionEstadisticas()).toBe(1);
  });

  it('envía carpetas completas sin incluir subcarpetas no seleccionadas', () => {
    componente.carpetas.set([
      { CodigoCarpeta: 1, CodigoEmpresa: 1, NombreCarpeta: 'Raíz', CodigoExterno: 'CRP-1' },
      {
        CodigoCarpeta: 2,
        CodigoEmpresa: 1,
        NombreCarpeta: 'Hija',
        CodigoCarpetaPadre: 1,
        CodigoExterno: 'CRP-2',
      },
    ]);
    componente.casos.set([caso, { ...caso, CodigoCasoPrueba: 3, CodigoCarpeta: 2 }]);
    componente.ejecucionSeleccionada.set(ejecucion);
    componente.abrirSeleccionCasos();
    componente.seleccionarCarpeta(1, true);
    componente.agregarCasosSeleccionados();
    expect(agregarMultiples).toHaveBeenCalledWith(
      1,
      {
        CodigosCarpeta: [1, 2],
        CodigosCasoPrueba: [],
        IncluirSubcarpetas: false,
      },
      1,
    );
  });

  it('agrupa por jerarquía y conserva los detalles sin carpeta resuelta', () => {
    componente.carpetas.set([
      { CodigoCarpeta: 1, CodigoEmpresa: 1, NombreCarpeta: 'Raíz', CodigoExterno: 'CRP-1' },
    ]);
    const detalle: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 3,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 2,
      CodigoResultadoEjecucion: 1,
      CodigoUsuario: 1,
      CasoPrueba: {
        CodigoCarpeta: 2,
        Carpeta: { CodigoCarpeta: 2, NombreCarpeta: 'Hija', CodigoCarpetaPadre: 1 },
      },
    };
    const sinCarpeta: DetalleEjecucionRespuesta = {
      ...detalle,
      CodigoEjecucionPruebaDetalle: 4,
      CasoPrueba: { Carpeta: null },
    };
    componente.ejecucionSeleccionada.set({ ...ejecucion, Detalles: [detalle, sinCarpeta] });
    expect(
      componente
        .gruposDetalles()
        .map((grupo) => [grupo.codigo, grupo.profundidad, grupo.detalles.length]),
    ).toEqual([
      [1, 0, 0],
      [2, 1, 1],
    ]);
    expect(componente.detallesSinCarpeta()).toEqual([sinCarpeta]);
    expect(componente.gruposDetallesVisibles().map((grupo) => grupo.codigo)).toEqual([1, 2]);
    expect(componente.cantidadDetallesEnCarpeta(1)).toBe(1);

    componente.alternarCarpetaEjecucion(1);
    expect(componente.gruposDetallesVisibles().map((grupo) => grupo.codigo)).toEqual([1]);
  });

  it('filtra los casos por nombre y resultado, incluyendo los que no tienen resultado', () => {
    const aprobada: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 11,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 21,
      CodigoResultadoEjecucion: 1,
      CodigoUsuario: 1,
      CasoPrueba: { Titulo: 'Inicio de sesión', CodigoExterno: 'CP-21' },
    };
    const fallida: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 12,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 22,
      CodigoResultadoEjecucion: 2,
      CodigoUsuario: 1,
      CasoPrueba: { Titulo: 'Alta de cliente', CodigoExterno: 'CP-22' },
    };
    const pendiente: DetalleEjecucionRespuesta = {
      CodigoEjecucionPruebaDetalle: 13,
      CodigoEjecucionPrueba: 1,
      CodigoCasoPrueba: 23,
      CodigoUsuario: 1,
      CasoPrueba: { Titulo: 'Cierre de sesión', CodigoExterno: 'CP-23' },
    };
    componente.resultados.set([
      { CodigoResultadoEjecucion: 1, Nombre: 'Aprobado' },
      { CodigoResultadoEjecucion: 2, Nombre: 'Fallido' },
    ]);
    componente.ejecucionSeleccionada.set({
      ...ejecucion,
      Detalles: [aprobada, fallida, pendiente],
    });

    componente.actualizarFiltroNombreCaso('SESION');
    expect(componente.detallesFiltrados()).toEqual([aprobada, pendiente]);

    componente.actualizarFiltroNombreCaso('');
    componente.actualizarFiltroResultadoCaso(2);
    expect(componente.detallesFiltrados()).toEqual([fallida]);

    componente.actualizarFiltroResultadoCaso('sin-resultado');
    expect(componente.detallesFiltrados()).toEqual([pendiente]);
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
