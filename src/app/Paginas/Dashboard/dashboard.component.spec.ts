import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SidebarComponent } from '../../Componentes/sidebar/sidebar.component';
import { Entorno } from '../../Entornos/Entorno';
import { EstadisticasDashboard } from '../../Servicios/Api/DashboardServicio';
import { LoginServicio } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { OMITIR_SPINNER } from '../../Servicios/Compartidos/Spinner-Global-Interceptor';
import { AutorizacionInterceptor } from '../../Servicios/Seguridad/AutorizacionInterceptor';
import { DashboardComponent } from './dashboard.component';

describe('Dashboard de estadísticas', () => {
  const datos = (codigo: number): EstadisticasDashboard => ({
    CodigoEmpresa: codigo,
    Casos: { Autorizado: true, Total: 8 },
    Ejecuciones: { Autorizado: true, Total: 3, EnProgreso: 1, Finalizadas: 1, OtrosEstados: [{ CodigoEstadoEjecucion: 4, Cantidad: 1 }] },
    ResultadosEjecucion: {
      Autorizado: true, ResultadosRegistrados: 3, CasosDistintosConResultados: 2,
      PorResultado: [
        { CodigoResultadoEjecucion: 1, Nombre: 'Aprobado', ResultadosRegistrados: 2, CasosDistintos: 1 },
        { CodigoResultadoEjecucion: 2, Nombre: 'Fallido', ResultadosRegistrados: 1, CasosDistintos: 1 },
      ],
      SinResultadoRegistrado: { CodigoResultadoEjecucion: null, Nombre: 'Sin resultado registrado', ResultadosRegistrados: 1, CasosDistintos: 1 },
    },
    Incidencias: {
      Autorizado: true, Total: 1, PorEstado: [{ Codigo: 1, Nombre: 'Abierta', Cantidad: 1 }],
      PorPrioridad: [{ CodigoPrioridad: 1, Nombre: 'Alta', Estatus: 1, Cantidad: 1 }],
    },
  });
  let http: HttpTestingController;
  let empresa: EmpresaSeleccionadaServicio;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideHttpClient(withInterceptors([AutorizacionInterceptor])), provideHttpClientTesting(),
        provideRouter([]),
        { provide: LoginServicio, useValue: {
          ObtenerToken: () => 'token-prueba',
          ObtenerCodigoEmpresa: () => 1,
          ObtenerUsuario: () => ({
            NombreUsuario: 'Usuario Dashboard',
            Permisos: [{ NombreRecurso: 'Dashboard', Permisos: [{ NombrePermiso: 'ListadoDashboard' }] }],
          }),
        } },
        { provide: AlertaServicio, useValue: { MostrarError: vi.fn() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    empresa = TestBed.inject(EmpresaSeleccionadaServicio);
  });

  afterEach(() => http.verify({ ignoreCancelled: true }));

  it('muestra estadísticas generales y solo el menú Dashboard con su permiso propio', () => {
    const sidebar = TestBed.createComponent(SidebarComponent);
    sidebar.detectChanges();
    http.expectOne(`${Entorno.ApiUrl}dashboard/empresas`).flush({
      success: true, data: [{ CodigoEmpresa: 1, NombreEmpresa: 'Empresa', EsEmpresaPrincipal: true }],
    });
    sidebar.detectChanges();
    const enlace = (ruta: string) => sidebar.nativeElement.querySelector(`a[href="/${ruta}"]`);
    expect(enlace('dashboard')).not.toBeNull();
    expect(enlace('casos-de-prueba')).toBeNull();
    expect(enlace('ejecuciones-de-prueba')).toBeNull();
    expect(enlace('incidencias')).toBeNull();

    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const solicitud = http.expectOne(`${Entorno.ApiUrl}dashboard/estadisticas?CodigoEmpresa=1`);
    expect(solicitud.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    solicitud.flush({ success: true, data: datos(1) });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.cases strong')?.textContent).toBe('8');
    expect(fixture.nativeElement.querySelector('.runs strong')?.textContent).toBe('3');
    expect(fixture.nativeElement.querySelector('.results strong')?.textContent).toBe('3');
    expect(fixture.nativeElement.querySelector('.bugs strong')?.textContent).toBe('1');
    expect(fixture.nativeElement.textContent).toContain('Abierta');
    expect(fixture.nativeElement.textContent).toContain('Alta');
    expect(fixture.nativeElement.querySelector('.restricted')).toBeNull();
    sidebar.destroy();
    fixture.destroy();
  });

  it('consulta la empresa y distingue registros, casos únicos y datos sin resultado', () => {
    empresa.seleccionar(1);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const solicitud = http.expectOne(`${Entorno.ApiUrl}dashboard/estadisticas?CodigoEmpresa=1`);
    expect(solicitud.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    expect(solicitud.request.context.get(OMITIR_SPINNER)).toBe(true);
    solicitud.flush({ success: true, data: datos(1) });
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('2 casos distintos con resultados');
    expect(texto).toContain('4 registros en total');
    expect(texto).toContain('Sin resultado registrado');
    expect(texto).toContain('Otro estado (4)');
    expect(texto).toContain('Alta');
  });

  it('representa las incidencias por estado y prioridad respecto al total', () => {
    empresa.seleccionar(1);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const resumen = datos(1);
    resumen.Incidencias.Total = 4;
    resumen.Incidencias.PorEstado = [
      { Codigo: 1, Nombre: 'Abierta', Cantidad: 1 },
      { Codigo: 3, Nombre: 'Resuelta', Cantidad: 3 },
    ];
    resumen.Incidencias.PorPrioridad = [{ CodigoPrioridad: 1, Nombre: 'Alta', Estatus: 1, Cantidad: 4 }];
    http.expectOne(`${Entorno.ApiUrl}dashboard/estadisticas?CodigoEmpresa=1`).flush({ success: true, data: resumen });
    fixture.detectChanges();
    const barras = fixture.nativeElement.querySelectorAll('.measure-track span') as NodeListOf<HTMLElement>;
    expect(Array.from(barras, (barra) => barra.style.width)).toEqual(['25%', '75%', '100%']);
  });

  it('no muestra ceros no autorizados ni incidencias calculadas incorrectamente sin acceso a ejecuciones', () => {
    empresa.seleccionar(1);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const parcial = datos(1);
    parcial.Casos = { Autorizado: false, Motivo: 'Sin permiso de casos', Total: null };
    parcial.Ejecuciones = { Autorizado: false, Motivo: 'Sin permiso de ejecuciones', Total: null, EnProgreso: null, Finalizadas: null, OtrosEstados: null };
    parcial.ResultadosEjecucion = { Autorizado: false, Motivo: 'Sin permiso de resultados', ResultadosRegistrados: null, CasosDistintosConResultados: null, PorResultado: null, SinResultadoRegistrado: null };
    parcial.Incidencias.Total = 0;
    http.expectOne(`${Entorno.ApiUrl}dashboard/estadisticas?CodigoEmpresa=1`).flush({ success: true, data: parcial });
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Sin permiso de casos');
    expect(texto).toContain('Sin permiso de resultados');
    expect(texto).toContain('No disponible');
    expect(fixture.nativeElement.querySelector('.bugs strong')).toBeNull();
  });

  it('muestra el motivo cuando la sección de incidencias no está autorizada', () => {
    empresa.seleccionar(1);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const parcial = datos(1);
    parcial.Incidencias = { Autorizado: false, Motivo: 'Sin permiso de incidencias', Total: null, PorEstado: null, PorPrioridad: null };
    http.expectOne(`${Entorno.ApiUrl}dashboard/estadisticas?CodigoEmpresa=1`).flush({ success: true, data: parcial });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Sin permiso de incidencias');
    expect(fixture.nativeElement.querySelector('.bugs strong')).toBeNull();
  });

  it('evita datos de una empresa anterior y permite reintentar errores', () => {
    empresa.seleccionar(1);
    const fixture = TestBed.createComponent(DashboardComponent);
    fixture.detectChanges();
    const anterior = http.expectOne(`${Entorno.ApiUrl}dashboard/estadisticas?CodigoEmpresa=1`);
    empresa.seleccionar(2);
    anterior.flush({ success: true, data: datos(1) });
    expect(fixture.componentInstance.datosActuales()).toBeNull();
    fixture.detectChanges();
    http.expectOne(`${Entorno.ApiUrl}dashboard/estadisticas?CodigoEmpresa=2`)
      .flush({ success: true, data: { ...datos(2), Incidencias: null } });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudieron cargar');
    fixture.nativeElement.querySelector('.alert button').click();
    fixture.detectChanges();
    const sinDatos = datos(2);
    sinDatos.Casos.Total = 0;
    sinDatos.ResultadosEjecucion.ResultadosRegistrados = 0;
    sinDatos.ResultadosEjecucion.CasosDistintosConResultados = 0;
    sinDatos.ResultadosEjecucion.PorResultado = [];
    sinDatos.ResultadosEjecucion.SinResultadoRegistrado!.ResultadosRegistrados = 0;
    sinDatos.Incidencias.Total = 0;
    sinDatos.Incidencias.PorEstado![0].Cantidad = 0;
    sinDatos.Incidencias.PorPrioridad![0].Cantidad = 0;
    http.expectOne(`${Entorno.ApiUrl}dashboard/estadisticas?CodigoEmpresa=2`).flush({ success: true, data: sinDatos });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aún no hay registros de ejecución');
    expect(fixture.nativeElement.querySelector('.cases strong')?.textContent).toBe('0');
    expect(fixture.nativeElement.querySelector('.measure-track span')?.style.width).toBe('0%');
  });
});
