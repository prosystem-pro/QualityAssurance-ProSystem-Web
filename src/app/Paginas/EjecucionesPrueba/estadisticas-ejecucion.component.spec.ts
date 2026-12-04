import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Entorno } from '../../Entornos/Entorno';
import { EstadisticasEjecucion } from '../../Servicios/Api/EjecucionesPruebaServicio';
import { LoginServicio } from '../../Servicios/Api/LoginServicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { OMITIR_SPINNER } from '../../Servicios/Compartidos/Spinner-Global-Interceptor';
import { AutorizacionInterceptor } from '../../Servicios/Seguridad/AutorizacionInterceptor';
import { EstadisticasEjecucionComponent } from './estadisticas-ejecucion.component';

describe('Estadísticas de ejecución', () => {
  const datos = (codigo: number): EstadisticasEjecucion => ({
    CodigoEjecucionPrueba: codigo,
    EstadoEjecucion: { CodigoEstadoEjecucion: 1, Nombre: 'En progreso' },
    TotalCasos: 3, CasosCompletados: 1, PorcentajeCompletado: 33.33,
    CriterioCompletado: 'No incluye pendientes',
    ResultadosNoCompletados: [{ CodigoResultadoEjecucion: 2, Nombre: 'Pendiente' }],
    Resultados: [
      { CodigoResultadoEjecucion: 1, Nombre: 'Aprobado', CantidadCasos: 1, Porcentaje: 33.33 },
      { CodigoResultadoEjecucion: 2, Nombre: 'Pendiente', CantidadCasos: 1, Porcentaje: 33.33 },
      { CodigoResultadoEjecucion: 3, Nombre: 'Fallido', Estatus: 0, CantidadCasos: 0, Porcentaje: 0 },
    ],
    SinResultadoRegistrado: { CodigoResultadoEjecucion: null, Nombre: 'Sin resultado registrado', CantidadCasos: 1, Porcentaje: 33.33 },
    Incidencias: { Autorizado: false, Motivo: 'Sin permiso de incidencias', Total: null, PorEstado: null },
  });
  let http: HttpTestingController;
  let empresa: EmpresaSeleccionadaServicio;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EstadisticasEjecucionComponent],
      providers: [
        provideHttpClient(withInterceptors([AutorizacionInterceptor])), provideHttpClientTesting(),
        { provide: LoginServicio, useValue: { ObtenerToken: () => 'token-prueba' } },
        { provide: Router, useValue: { navigate: vi.fn() } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    empresa = TestBed.inject(EmpresaSeleccionadaServicio);
    empresa.seleccionar(1);
  });

  afterEach(() => http.verify({ ignoreCancelled: true }));

  it('muestra la distribución y permiso parcial sin inventar ceros', () => {
    const fixture = TestBed.createComponent(EstadisticasEjecucionComponent);
    fixture.componentRef.setInput('codigo', 10);
    fixture.detectChanges();
    const solicitud = http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/10/estadisticas?CodigoEmpresa=1`);
    expect(solicitud.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    expect(solicitud.request.context.get(OMITIR_SPINNER)).toBe(true);
    solicitud.flush({ success: true, data: datos(10) });
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('33.33%');
    expect(texto).toContain('Fallido');
    expect(texto).toContain('Inactivo');
    expect(texto).toContain('Sin resultado registrado');
    expect(texto).not.toContain('No incluye pendientes');
    expect(texto).toContain('Sin permiso de incidencias');
    expect(fixture.nativeElement.querySelectorAll('.donut.outlined svg path').length).toBe(3);
    expect(texto).toContain('Casos completados');
    expect(texto).toContain('Incidencias');
    expect(fixture.nativeElement.querySelector('.progress-track span').style.width).toBe('33.33%');
    const actualizar = fixture.nativeElement.querySelector('.refresh-button') as HTMLButtonElement;
    expect(actualizar.getAttribute('aria-label')).toBe('Actualizar estadísticas');
    expect(actualizar.textContent?.trim()).toBe('');
    actualizar.click();
    fixture.detectChanges();
    http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/10/estadisticas?CodigoEmpresa=1`)
      .flush({ success: true, data: datos(10) });
  });

  it('muestra los totales de incidencias autorizados, incluso cuando todos son cero', () => {
    const fixture = TestBed.createComponent(EstadisticasEjecucionComponent);
    fixture.componentRef.setInput('codigo', 10);
    fixture.detectChanges();
    const estados = ['Abierta', 'En análisis', 'Resuelta', 'Cerrada', 'Reabierta'];
    const resumen = datos(10);
    resumen.Incidencias = {
      Autorizado: true,
      Total: 3,
      PorEstado: estados.map((Nombre, indice) => ({
        Codigo: indice + 1, Nombre, Cantidad: indice === 0 ? 2 : indice === 1 ? 1 : 0,
      })),
    };
    http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/10/estadisticas?CodigoEmpresa=1`)
      .flush({ success: true, data: resumen });
    fixture.detectChanges();
    const tarjeta = fixture.nativeElement.querySelector('.incidence-tile') as HTMLElement;
    expect(tarjeta.querySelector('strong')?.textContent?.trim()).toBe('3');
    expect(tarjeta.textContent).toContain('Abierta: 2');
    expect(tarjeta.textContent).toContain('Reabierta: 0');
    expect(tarjeta.querySelector('.permission-message')).toBeNull();
    const segmentos = tarjeta.querySelectorAll<HTMLElement>('.incidence-chart span');
    expect(parseFloat(segmentos[0].style.width)).toBeCloseTo(200 / 3);
    expect(parseFloat(segmentos[1].style.width)).toBeCloseTo(100 / 3);
    expect(segmentos[2].style.width).toBe('0%');

    fixture.nativeElement.querySelector('.refresh-button').click();
    fixture.detectChanges();
    resumen.Incidencias.Total = 0;
    resumen.Incidencias.PorEstado = estados.map((Nombre, indice) => ({
      Codigo: indice + 1, Nombre, Cantidad: 0,
    }));
    http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/10/estadisticas?CodigoEmpresa=1`)
      .flush({ success: true, data: resumen });
    fixture.detectChanges();
    const tarjetaVacia = fixture.nativeElement.querySelector('.incidence-tile') as HTMLElement;
    expect(tarjetaVacia.querySelector('strong')?.textContent?.trim()).toBe('0');
    expect(tarjetaVacia.querySelectorAll('.incidence-breakdown li').length).toBe(5);
    expect(tarjetaVacia.textContent).toContain('En análisis: 0');
    expect(Array.from(tarjetaVacia.querySelectorAll<HTMLElement>('.incidence-chart span'))
      .every((segmento) => segmento.style.width === '0%')).toBe(true);
  });

  it('descarta respuestas anteriores y recarga al cambiar empresa, ejecución o versión', () => {
    const fixture = TestBed.createComponent(EstadisticasEjecucionComponent);
    fixture.componentRef.setInput('codigo', 10);
    fixture.detectChanges();
    const anterior = http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/10/estadisticas?CodigoEmpresa=1`);
    empresa.seleccionar(2);
    fixture.componentRef.setInput('codigo', 11);
    anterior.flush({ success: true, data: datos(10) });
    expect(fixture.componentInstance.datosActuales()).toBeNull();
    fixture.detectChanges();
    const actual = http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/11/estadisticas?CodigoEmpresa=2`);
    actual.flush({ success: true, data: datos(11) });
    fixture.detectChanges();
    expect(fixture.componentInstance.datosActuales()?.CodigoEjecucionPrueba).toBe(11);
    fixture.componentRef.setInput('version', 1);
    fixture.detectChanges();
    http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/11/estadisticas?CodigoEmpresa=2`)
      .flush({ success: true, data: datos(11) });
  });

  it('muestra un error ante datos incompletos y permite reintentar con cero casos', () => {
    const fixture = TestBed.createComponent(EstadisticasEjecucionComponent);
    fixture.componentRef.setInput('codigo', 10);
    fixture.detectChanges();
    http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/10/estadisticas?CodigoEmpresa=1`)
      .flush({ success: true, data: { ...datos(10), Resultados: null } });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudieron cargar');
    fixture.nativeElement.querySelector('.alert button').click();
    fixture.detectChanges();
    const vacio = datos(10);
    vacio.TotalCasos = 0;
    vacio.CasosCompletados = 0;
    vacio.PorcentajeCompletado = 0;
    vacio.Resultados = vacio.Resultados.map((r) => ({ ...r, CantidadCasos: 0, Porcentaje: 0 }));
    vacio.SinResultadoRegistrado.CantidadCasos = 0;
    vacio.SinResultadoRegistrado.Porcentaje = 0;
    http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/10/estadisticas?CodigoEmpresa=1`)
      .flush({ success: true, data: vacio });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Esta ejecución aún no tiene casos');
    expect(fixture.nativeElement.querySelectorAll('.donut.outlined svg path').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('.donut.outlined svg circle').length).toBe(1);
  });
});
