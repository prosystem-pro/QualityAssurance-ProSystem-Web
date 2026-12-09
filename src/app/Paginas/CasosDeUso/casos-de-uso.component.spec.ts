import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import {
  CasoPruebaListado,
  CasosPruebaServicio,
  RespuestaCasosPrueba,
} from '../../Servicios/Api/CasosPruebaServicio';
import {
  EjecucionPruebaRespuesta,
  EjecucionesPruebaServicio,
} from '../../Servicios/Api/EjecucionesPruebaServicio';
import { ResultadoEjecucion } from '../../Modelos/ResultadoEjecucion';
import { Carpeta } from '../../Modelos/Carpeta';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { CasosPruebaComponent } from './casos-de-uso.component';

describe('CasosPruebaComponent catalog forms', () => {
  const respuesta = <T>(data: T): RespuestaCasosPrueba<T> => ({
    success: true,
    tipo: 'exito',
    message: 'Guardado',
    data,
  });

  const mocks = {
    ListadoCarpeta: vi.fn(() => of(respuesta<Carpeta[]>([]))),
    ListadoCasoPrueba: vi.fn(() => of(respuesta([]))),
    ListadoTipoPrueba: vi.fn(() => of(respuesta([]))),
    ListadoPrioridad: vi.fn(() => of(respuesta([]))),
    ListadoEstadoCaso: vi.fn(() => of(respuesta([]))),
    CrearCasoPrueba: vi.fn(() => of(respuesta({}))),
    ListadoEjecuciones: vi.fn(() => of(respuesta<EjecucionPruebaRespuesta[]>([]))),
    ObtenerEjecucion: vi.fn((_codigo: number, _codigoEmpresa: number) =>
      of(respuesta<EjecucionPruebaRespuesta>({
        CodigoEmpresa: 1,
        CodigoUsuario: 1,
        NombreEjecucionPrueba: 'Ejecución',
      })),
    ),
    ListadoResultadosEjecucion: vi.fn(() => of(respuesta<ResultadoEjecucion[]>([]))),
    CrearTipoPrueba: vi.fn(() => of(respuesta({}))),
    EditarTipoPrueba: vi.fn(() => of(respuesta({}))),
    CrearPrioridad: vi.fn(() => of(respuesta({}))),
    EditarPrioridad: vi.fn(() => of(respuesta({}))),
    CrearEstadoCaso: vi.fn(() => of(respuesta({}))),
    EditarEstadoCaso: vi.fn(() => of(respuesta({}))),
    EditarCarpeta: vi.fn(() => of(respuesta({}))),
  };

  let componente: CasosPruebaComponent;

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [CasosPruebaComponent],
      providers: [
        { provide: CasosPruebaServicio, useValue: mocks },
        {
          provide: EjecucionesPruebaServicio,
          useValue: {
            Listado: mocks.ListadoEjecuciones,
            Obtener: mocks.ObtenerEjecucion,
            ListadoResultados: mocks.ListadoResultadosEjecucion,
          },
        },
        { provide: AlertaServicio, useValue: { MostrarError: vi.fn(), MostrarExito: vi.fn() } },
        { provide: EmpresaSeleccionadaServicio, useValue: { codigoEmpresa: signal(1) } },
      ],
    });
    const fixture = TestBed.createComponent(CasosPruebaComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('mantiene la navegación y acciones en el panel lateral al cambiar de sección', () => {
    const fixture = TestBed.createComponent(CasosPruebaComponent);
    fixture.detectChanges();
    const panel = fixture.nativeElement.querySelector('.folders-panel') as HTMLElement;
    expect(panel.querySelector('h1')?.textContent).toContain('Casos de prueba');
    expect(fixture.nativeElement.querySelector('.workspace-main h2')?.textContent).toContain('Listado de casos de prueba');

    const botones = panel.querySelectorAll<HTMLButtonElement>('.section-tab');
    botones[1].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.workspace-main h2')?.textContent).toContain('Carpetas del proyecto');
    expect(panel.querySelector('.heading-actions')?.textContent).toContain('Nueva carpeta');
    expect(panel.querySelector('.folder-list')).toBeNull();

    botones[2].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.workspace-main h2')?.textContent).toContain('Catálogos');
    expect(panel.querySelector('.heading-actions')?.textContent).toContain('Nuevo elemento');

    botones[0].click();
    fixture.detectChanges();
    expect(panel.querySelector('.folder-list')).not.toBeNull();
    expect(panel.querySelector('.heading-actions')?.textContent).toContain('Nuevo caso');
  });

  it('permite abrir el filtro móvil de carpetas', () => {
    const fixture = TestBed.createComponent(CasosPruebaComponent);
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('.mobile-folder-toggle') as HTMLButtonElement;
    const filtros = fixture.nativeElement.querySelector('#filtro-carpetas') as HTMLElement;
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    boton.click();
    fixture.detectChanges();
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(filtros.classList.contains('mobile-expanded')).toBe(true);
    boton.click();
    fixture.detectChanges();
    expect(filtros.classList.contains('mobile-expanded')).toBe(false);
  });

  it('agrega otro paso al presionar Enter y mantiene abierto el formulario al hacer clic fuera', () => {
    const fixture = TestBed.createComponent(CasosPruebaComponent);
    const caso = fixture.componentInstance;
    caso.formularioCaso.Pasos = [{ Orden: 1, Accion: 'Acción inicial', ResultadoEsperado: '' }];
    caso.mostrarFormularioCaso.set(true);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.modal-backdrop-custom').dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    expect(caso.mostrarFormularioCaso()).toBe(true);

    const input = fixture.nativeElement.querySelector('#accion-paso-0') as HTMLInputElement;
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    input.dispatchEvent(enter);
    fixture.detectChanges();

    expect(enter.defaultPrevented).toBe(true);
    expect(caso.formularioCaso.Pasos).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('#accion-paso-1')).not.toBeNull();
    expect(mocks.CrearCasoPrueba).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('reordena carpetas con botones dentro del mismo nivel', () => {
    const fixture = TestBed.createComponent(CasosPruebaComponent);
    fixture.detectChanges();
    const carpetas = [
      { CodigoCarpeta: 1, CodigoEmpresa: 1, CodigoExterno: 'A', NombreCarpeta: 'Primera', Orden: 1 },
      { CodigoCarpeta: 3, CodigoEmpresa: 1, CodigoExterno: 'C', NombreCarpeta: 'Hija', Orden: 1, CodigoCarpetaPadre: 1 },
      { CodigoCarpeta: 2, CodigoEmpresa: 1, CodigoExterno: 'B', NombreCarpeta: 'Segunda', Orden: 2 },
    ];
    fixture.componentInstance.carpetas.set(carpetas);
    fixture.componentInstance.cambiarVista('carpetas');
    fixture.detectChanges();
    const primera = fixture.nativeElement.querySelector('[aria-label="Subir carpeta Primera"]') as HTMLButtonElement;
    const hija = fixture.nativeElement.querySelector('[aria-label="Bajar carpeta Hija"]') as HTMLButtonElement;
    const bajar = fixture.nativeElement.querySelector('[aria-label="Bajar carpeta Primera"]') as HTMLButtonElement;
    expect(primera.disabled).toBe(true);
    expect(hija.disabled).toBe(true);
    expect(bajar.disabled).toBe(false);
    mocks.ListadoCarpeta.mockReturnValueOnce(of(respuesta(carpetas)));
    bajar.click();
    expect(mocks.EditarCarpeta).toHaveBeenCalledWith(1, { Orden: 2 }, 1);
    expect(mocks.ListadoCarpeta).toHaveBeenCalled();
  });

  it('creates catalog entries without description or status', () => {
    componente.catalogoActivo.set('tipos');
    componente.formularioCatalogo.nombre = 'Funcional';
    componente.guardarCatalogo();
    expect(mocks.CrearTipoPrueba).toHaveBeenCalledWith({ NombreTipoPrueba: 'Funcional' });

    componente.catalogoActivo.set('prioridades');
    componente.formularioCatalogo.nombre = 'Alta';
    componente.formularioCatalogo.orden = 1;
    componente.guardarCatalogo();
    expect(mocks.CrearPrioridad).toHaveBeenCalledWith({ NombrePrioridad: 'Alta', Orden: 1 });

    componente.catalogoActivo.set('estados');
    componente.formularioCatalogo.nombre = 'Borrador';
    componente.guardarCatalogo();
    expect(mocks.CrearEstadoCaso).toHaveBeenCalledWith({ NombreEstadoCaso: 'Borrador' });
  });

  it('sends status only when editing each catalog entry', () => {
    componente.catalogoEnEdicion.set(11);
    componente.catalogoActivo.set('tipos');
    componente.formularioCatalogo.nombre = 'Regresión';
    componente.formularioCatalogo.estatus = 2;
    componente.guardarCatalogo();
    expect(mocks.EditarTipoPrueba).toHaveBeenCalledWith(11, {
      NombreTipoPrueba: 'Regresión',
      Estatus: 2,
    });

    componente.catalogoEnEdicion.set(12);
    componente.catalogoActivo.set('prioridades');
    componente.formularioCatalogo.nombre = 'Media';
    componente.formularioCatalogo.orden = 2;
    componente.formularioCatalogo.estatus = 2;
    componente.guardarCatalogo();
    expect(mocks.EditarPrioridad).toHaveBeenCalledWith(12, {
      NombrePrioridad: 'Media',
      Orden: 2,
      Estatus: 2,
    });

    componente.catalogoEnEdicion.set(13);
    componente.catalogoActivo.set('estados');
    componente.formularioCatalogo.nombre = 'Pendiente de Revisión';
    componente.formularioCatalogo.estatus = 2;
    componente.guardarCatalogo();
    expect(mocks.EditarEstadoCaso).toHaveBeenCalledWith(13, {
      NombreEstadoCaso: 'Pendiente de Revisión',
      Estatus: 2,
    });
  });

  it('provides contextual help for each catalog', () => {
    componente.catalogoActivo.set('estados');
    expect(componente.ayudaActualCatalogo().opciones.map((opcion) => opcion.valor)).toEqual([
      'Borrador',
      'Listo / Aprobado',
      'Obsoleto',
      'Pendiente de Revisión',
    ]);

    componente.catalogoActivo.set('prioridades');
    expect(componente.ayudaActualCatalogo().opciones.map((opcion) => opcion.valor)).toEqual([
      'Alta',
      'Media',
      'Baja',
    ]);

    componente.catalogoActivo.set('tipos');
    expect(componente.ayudaActualCatalogo().opciones.map((opcion) => opcion.valor)).toEqual([
      'Funcional',
      'Regresión',
      'Humo',
      'Integración',
      'Rendimiento',
      'Seguridad',
    ]);
  });

  it('muestra el resultado guardado más reciente en la lista y el resumen del caso', () => {
    mocks.ListadoEjecuciones.mockReturnValue(
      of(
        respuesta<EjecucionPruebaRespuesta[]>([
          {
            CodigoEjecucionPrueba: 7,
            CodigoEmpresa: 1,
            CodigoUsuario: 1,
            NombreEjecucionPrueba: 'Ejecución anterior',
            FechaEjecucion: new Date('2026-11-24T10:00:00Z'),
          },
          {
            CodigoEjecucionPrueba: 8,
            CodigoEmpresa: 1,
            CodigoUsuario: 1,
            NombreEjecucionPrueba: 'Ejecución reciente',
            FechaEjecucion: new Date('2026-11-25T10:00:00Z'),
          },
        ]),
      ),
    );
    mocks.ObtenerEjecucion.mockImplementation((codigoEjecucion) =>
      of(
        respuesta<EjecucionPruebaRespuesta>({
          CodigoEmpresa: 1,
          CodigoUsuario: 1,
          NombreEjecucionPrueba: codigoEjecucion === 8 ? 'Ejecución reciente' : 'Ejecución anterior',
          Detalles: [
            {
              CodigoEjecucionPrueba: codigoEjecucion,
              CodigoCasoPrueba: 12,
              CodigoUsuario: 1,
              CodigoResultadoEjecucion: codigoEjecucion === 8 ? 3 : 1,
              Resultado: {
                CodigoResultadoEjecucion: codigoEjecucion === 8 ? 3 : 1,
                Nombre: codigoEjecucion === 8 ? 'Fallido' : 'Aprobado',
              },
            },
          ],
        }),
      ),
    );

    componente.cargarDatos();
    const caso: CasoPruebaListado = {
      CodigoCasoPrueba: 12,
      CodigoEmpresa: 1,
      CodigoCarpeta: 2,
      CodigoPrioridad: 1,
      CodigoTipoPrueba: 1,
      CodigoEstadoCaso: 1,
      CodigoUsuario: 1,
      Titulo: 'Caso',
      CodigoExterno: 'CP-12',
      Pasos: [],
      NombreUsuario: 'Tester',
    };

    componente.abrirResumen(caso);
    expect(componente.nombreResultadoEjecucionCaso(12)).toBe('Fallido');
    expect(componente.iconoResultadoEjecucion('Fallido')).toBe('×');
    expect(componente.claseIconoResultadoEjecucion('Fallido')).toBe('failed');
    expect(componente.claseIconoResultadoEjecucion('Aprobado')).toBe('approved');
    expect(componente.claseIconoResultadoEjecucion('Bloqueado')).toBe('blocked');
    expect(componente.claseIconoResultadoEjecucion('Omitido')).toBe('omitted');
  });

  it('carga detalles de ejecuciones en paralelo sin perder el resultado más reciente', () => {
    const ejecuciones = Array.from({ length: 6 }, (_, index): EjecucionPruebaRespuesta => ({
      CodigoEjecucionPrueba: index + 1,
      CodigoEmpresa: 1,
      CodigoUsuario: 1,
      NombreEjecucionPrueba: `Ejecución ${index + 1}`,
      FechaEjecucion: new Date(2026, 0, index + 1),
    }));
    const solicitudes = Array.from(
      { length: ejecuciones.length },
      () => new Subject<RespuestaCasosPrueba<EjecucionPruebaRespuesta>>(),
    );
    mocks.ListadoEjecuciones.mockReturnValue(of(respuesta(ejecuciones)));
    mocks.ObtenerEjecucion.mockClear();
    mocks.ObtenerEjecucion.mockImplementation((codigo) => solicitudes[codigo - 1]);

    componente.cargarDatos();
    expect(mocks.ObtenerEjecucion).toHaveBeenCalledTimes(5);

    const completar = (codigo: number) => {
      solicitudes[codigo - 1].next(respuesta({
        ...ejecuciones[codigo - 1],
        Detalles: [{
          CodigoEjecucionPrueba: codigo,
          CodigoCasoPrueba: 12,
          CodigoUsuario: 1,
          CodigoResultadoEjecucion: codigo,
          Resultado: { CodigoResultadoEjecucion: codigo, Nombre: `Resultado ${codigo}` },
        }],
      }));
      solicitudes[codigo - 1].complete();
    };

    completar(6);
    expect(mocks.ObtenerEjecucion).toHaveBeenCalledTimes(6);
    completar(1);
    completar(4);
    completar(2);
    completar(5);
    completar(3);

    expect(componente.nombreResultadoEjecucionCaso(12)).toBe('Resultado 6');
  });

  it('mantiene No Ejecutado cuando la ejecución más reciente no tiene resultado', () => {
    mocks.ListadoEjecuciones.mockReturnValue(
      of(
        respuesta<EjecucionPruebaRespuesta[]>([
          {
            CodigoEjecucionPrueba: 8,
            CodigoEmpresa: 1,
            CodigoUsuario: 1,
            NombreEjecucionPrueba: 'Ejecución',
          },
        ]),
      ),
    );
    mocks.ObtenerEjecucion.mockReturnValue(
      of(
        respuesta<EjecucionPruebaRespuesta>({
          CodigoEmpresa: 1,
          CodigoUsuario: 1,
          NombreEjecucionPrueba: 'Ejecución',
          Detalles: [
            {
              CodigoEjecucionPrueba: 8,
              CodigoCasoPrueba: 12,
              CodigoUsuario: 1,
              CodigoResultadoEjecucion: null,
            },
          ],
        }),
      ),
    );

    componente.cargarDatos();
    componente.abrirResumen({
      CodigoCasoPrueba: 12,
      CodigoEmpresa: 1,
      CodigoCarpeta: 2,
      CodigoPrioridad: 1,
      CodigoTipoPrueba: 1,
      CodigoEstadoCaso: 1,
      CodigoUsuario: 1,
      Titulo: 'Caso',
      CodigoExterno: 'CP-12',
      Pasos: [],
      NombreUsuario: 'Tester',
    });

    expect(componente.nombreResultadoEjecucionCaso(12)).toBe('No Ejecutado');
  });
});
