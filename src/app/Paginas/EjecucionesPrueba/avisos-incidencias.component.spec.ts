import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { CasosPruebaServicio } from '../../Servicios/Api/CasosPruebaServicio';
import {
  EjecucionPruebaRespuesta, EjecucionesPruebaServicio, IncidenciasPorDetalle,
} from '../../Servicios/Api/EjecucionesPruebaServicio';
import { LoginServicio, UsuarioSesion } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { EjecucionesPruebaComponent } from './ejecuciones-prueba.component';

describe('Avisos de incidencias en ejecuciones', () => {
  const respuesta = <T>(data: T) => ({ success: true, tipo: 'exito', message: 'OK', data });
  const ejecucion: EjecucionPruebaRespuesta = {
    CodigoEjecucionPrueba: 1, CodigoEmpresa: 1, CodigoUsuario: 2,
    CodigoExterno: 'EJP-1', NombreEjecucionPrueba: 'Ejecución', CodigoEstadoEjecucion: 1,
    Detalles: [{
      CodigoEjecucionPruebaDetalle: 10, CodigoEjecucionPrueba: 1, CodigoCasoPrueba: 2,
      CodigoUsuario: 2, CasoPrueba: { CodigoExterno: 'CP-2', Titulo: 'Inicio de sesión' },
      Resultado: { Nombre: 'Fallido' },
    }],
  };
  const grupos: IncidenciasPorDetalle[] = [{
    CodigoEjecucionPruebaDetalle: 10,
    Incidencias: [
      { CodigoIncidencia: 25, CodigoExterno: 'INC-25', Titulo: 'Error', Estado: 3,
        NombreEstado: 'Resuelta', TieneCambiosPendientes: true, UltimoEventoPendiente: 123,
        UsuariosAsignados: [{ CodigoUsuario: 4, NombreUsuario: 'dev1' }, { CodigoUsuario: 5, NombreUsuario: 'dev2' }] },
      { CodigoIncidencia: 26, CodigoExterno: 'INC-26', Titulo: 'Otro fallo', Estado: 2,
        NombreEstado: 'En análisis', TieneCambiosPendientes: false, UltimoEventoPendiente: null,
        UsuariosAsignados: [] },
    ],
  }];
  let empresa: ReturnType<typeof signal<number | null>>;
  let usuario: UsuarioSesion;
  let listar: ReturnType<typeof vi.fn>;
  let leer: ReturnType<typeof vi.fn>;
  let mostrarError: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    empresa = signal<number | null>(1);
    usuario = { NombreUsuario: 'qa', Permisos: [{
      NombreRecurso: 'EjecucionPrueba', Permisos: [{ NombrePermiso: 'VerEjecucionPrueba' }],
    }] };
    listar = vi.fn(() => of(grupos));
    leer = vi.fn(() => of(respuesta({ CodigoIncidencia: 25, UltimoEventoLeido: 123 })));
    mostrarError = vi.fn();
    TestBed.configureTestingModule({
      imports: [EjecucionesPruebaComponent],
      providers: [
        provideRouter([]),
        { provide: LoginServicio, useValue: { ObtenerUsuario: () => usuario } },
        { provide: EmpresaSeleccionadaServicio, useValue: { codigoEmpresa: empresa } },
        { provide: EjecucionesPruebaServicio, useValue: {
          Listado: () => of(respuesta([ejecucion])),
          ListadoResultados: () => of(respuesta([{ CodigoResultadoEjecucion: 1, Nombre: 'Fallido' }])),
          Obtener: () => of(respuesta(ejecucion)),
          Estadisticas: () => of({
            CodigoEjecucionPrueba: 1, TotalCasos: 1, CasosCompletados: 1, PorcentajeCompletado: 100,
            CriterioCompletado: 'Casos con resultado', Resultados: [
              { CodigoResultadoEjecucion: 1, Nombre: 'Fallido', CantidadCasos: 1, Porcentaje: 100 },
            ], ResultadosNoCompletados: [],
            SinResultadoRegistrado: { CodigoResultadoEjecucion: null, Nombre: 'Sin resultado', CantidadCasos: 0, Porcentaje: 0 },
            Incidencias: { Autorizado: false, Motivo: 'Sin permiso', Total: null, PorEstado: null },
          }),
          ListadoIncidencias: listar,
          MarcarIncidenciaLeida: leer,
        } },
        { provide: CasosPruebaServicio, useValue: {
          ListadoCasoPrueba: () => of(respuesta([])), ListadoCarpeta: () => of(respuesta([])),
        } },
        { provide: AlertaServicio, useValue: { MostrarError: mostrarError, MostrarAlerta: vi.fn() } },
      ],
    });
  });

  it('muestra incidencias y avisos sin permiso del módulo Incidencia', () => {
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    fixture.componentInstance.seleccionarEjecucion(ejecucion);
    fixture.detectChanges();
    expect(listar).toHaveBeenCalledWith(1, 1);
    expect(fixture.nativeElement.textContent).toContain('1 incidencia con aviso');
    const boton = fixture.nativeElement.querySelector('.incidence-toggle') as HTMLButtonElement;
    expect(boton.textContent?.trim()).toBe('');
    expect(boton.getAttribute('aria-label')).toContain('cambios sin leer');
    expect(boton.querySelector('.incidence-unread-dot')).not.toBeNull();
    boton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('INC-25');
    expect(fixture.nativeElement.textContent).toContain('Resuelta');
    expect(fixture.nativeElement.querySelector('.incidence-panel .estado-3')?.textContent).toContain('✓');
    expect(fixture.nativeElement.querySelector('.incidence-panel .estado-2')?.textContent).toContain('En análisis');
    expect(fixture.nativeElement.querySelectorAll('.incidence-unread').length).toBe(1);
    const asignados = fixture.nativeElement.querySelectorAll('.incidence-assignees') as NodeListOf<HTMLElement>;
    expect(asignados[0].textContent?.replace(/\s+/g, ' ').trim()).toBe('Asignados: dev1, dev2');
    expect(asignados[1].textContent?.replace(/\s+/g, ' ').trim()).toBe('Asignados: Sin asignar');
    const actualizar = fixture.nativeElement.querySelector('.incidence-refresh') as HTMLButtonElement;
    expect(actualizar.getAttribute('aria-label')).toBe('Actualizar incidencias');
    expect(actualizar.textContent?.trim()).toBe('');
    expect(actualizar.querySelector('svg')).not.toBeNull();
    const solicitudesAnteriores = listar.mock.calls.length;
    actualizar.click();
    expect(listar).toHaveBeenCalledTimes(solicitudesAnteriores + 1);
    fixture.destroy();
  });

  it('separa código y nombre con un espacio en ejecuciones y casos', () => {
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const opcion = fixture.nativeElement.querySelector('.execution-item-select') as HTMLButtonElement;
    expect(opcion.title).toBe('EJP-1 Ejecución');
    expect(opcion.textContent?.replace(/\s+/g, ' ').trim()).toBe('EJP-1 Ejecución');
    fixture.componentInstance.seleccionarEjecucion(ejecucion);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-title-row h3')?.textContent?.replace(/\s+/g, ' ').trim())
      .toBe('CP-2 Inicio de sesión');
    fixture.destroy();
  });

  it('confirma el evento mostrado y conserva un cambio posterior al refrescar', () => {
    const lectura = new Subject<ReturnType<typeof respuesta<{ CodigoIncidencia: number; UltimoEventoLeido: number }>>>();
    leer.mockReturnValue(lectura);
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.seleccionarEjecucion(ejecucion);
    componente.marcarIncidenciaLeida(grupos[0].Incidencias[0]);
    expect(leer).toHaveBeenCalledWith(1, 25, 123, 1);
    expect(componente.lecturasGuardando().has(25)).toBe(true);
    listar.mockReturnValue(of([{ ...grupos[0], Incidencias: [
      { ...grupos[0].Incidencias[0], UltimoEventoPendiente: 124 },
    ] }]));
    lectura.next(respuesta({ CodigoIncidencia: 25, UltimoEventoLeido: 123 }));
    lectura.complete();
    expect(componente.incidenciasDetalle(10)[0].UltimoEventoPendiente).toBe(124);
    expect(componente.incidenciasPendientes()).toBe(1);
    expect(componente.lecturasGuardando().has(25)).toBe(false);
    fixture.destroy();
  });

  it('conserva los avisos si falla la lectura y muestra el error', () => {
    leer.mockReturnValue(throwError(() => new Error('No se pudo registrar')));
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.seleccionarEjecucion(ejecucion);
    componente.marcarIncidenciaLeida(grupos[0].Incidencias[0]);
    expect(componente.incidenciasPendientes()).toBe(1);
    expect(mostrarError).toHaveBeenCalled();
    fixture.destroy();
  });

  it('elimina el aviso general cuando ya no quedan incidencias pendientes', () => {
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.seleccionarEjecucion(ejecucion);
    listar.mockReturnValue(of([{ ...grupos[0], Incidencias: grupos[0].Incidencias.map((incidencia) => ({
      ...incidencia, TieneCambiosPendientes: false, UltimoEventoPendiente: null,
    })) }]));
    componente.marcarIncidenciaLeida(grupos[0].Incidencias[0]);
    fixture.detectChanges();
    expect(componente.incidenciasPendientes()).toBe(0);
    expect(fixture.nativeElement.querySelector('.incidence-summary')).toBeNull();
    const boton = fixture.nativeElement.querySelector('.incidence-toggle') as HTMLButtonElement;
    expect(boton.textContent?.trim()).toBe('');
    expect(boton.getAttribute('aria-label')).toBe('Ver incidencias del caso');
    expect(boton.querySelector('.incidence-unread-dot')).toBeNull();
    expect(componente.incidenciasDetalle(10)).toHaveLength(2);
    fixture.destroy();
  });

  it('muestra errores de consulta sin afirmar que no hay incidencias', () => {
    listar.mockReturnValue(throwError(() => new Error('Error de conexión')));
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.seleccionarEjecucion(ejecucion);
    fixture.detectChanges();
    expect(componente.incidenciasCargadas()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('No se pudieron actualizar las incidencias');
    expect(fixture.nativeElement.querySelector('.incidence-toggle')).toBeNull();
    fixture.destroy();
  });

  it('cancela consultas antiguas al cambiar de ejecución o empresa', () => {
    const anterior = new Subject<IncidenciasPorDetalle[]>();
    listar.mockReturnValueOnce(anterior).mockReturnValue(of([]));
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    const componente = fixture.componentInstance;
    componente.seleccionarEjecucion(ejecucion);
    componente.seleccionarEjecucion({ ...ejecucion, CodigoEjecucionPrueba: 2 });
    anterior.next(grupos);
    expect(componente.incidenciasPendientes()).toBe(0);
    empresa.set(2);
    fixture.detectChanges();
    expect(componente.incidenciasCargadas()).toBe(false);
    expect(componente.incidenciasPorDetalle().size).toBe(0);
    fixture.destroy();
  });

  it('actualiza periódicamente y deja de consultar al destruirse', () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
      fixture.detectChanges();
      fixture.componentInstance.seleccionarEjecucion(ejecucion);
      expect(listar).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(30_000);
      expect(listar).toHaveBeenCalledTimes(2);
      fixture.destroy();
      vi.advanceTimersByTime(30_000);
      expect(listar).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('no consulta incidencias sin permiso para ver la ejecución', () => {
    usuario = { NombreUsuario: 'usuario', Permisos: [] };
    const fixture = TestBed.createComponent(EjecucionesPruebaComponent);
    fixture.detectChanges();
    fixture.componentInstance.seleccionarEjecucion(ejecucion);
    expect(listar).not.toHaveBeenCalled();
    fixture.destroy();
  });
});
