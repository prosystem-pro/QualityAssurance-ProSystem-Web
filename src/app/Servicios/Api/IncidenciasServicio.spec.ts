import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Entorno } from '../../Entornos/Entorno';
import { AutorizacionInterceptor } from '../Seguridad/AutorizacionInterceptor';
import { IncidenciasServicio } from './IncidenciasServicio';
import { LoginServicio, tienePermiso } from './LoginServicio';
import { OMITIR_SPINNER } from '../Compartidos/Spinner-Global-Interceptor';

describe('IncidenciasServicio', () => {
  let servicio: IncidenciasServicio;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([AutorizacionInterceptor])),
      provideHttpClientTesting(),
      { provide: LoginServicio, useValue: { ObtenerToken: () => 'token-prueba' } },
      { provide: Router, useValue: { navigate: vi.fn() } },
    ] });
    servicio = TestBed.inject(IncidenciasServicio);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('envía empresa, token y filtros en los listados y obtiene ambos formatos de respuesta', () => {
    let todas: unknown;
    let mias: unknown;
    servicio.Listado(7, false, { Estado: '1,5', CodigoPrioridad: 2, FechaDesde: '2026-12-01' }).subscribe((valor) => todas = valor);
    servicio.Listado(7, true, {}).subscribe((valor) => mias = valor);
    const listado = http.expectOne((req) => req.url === `${Entorno.ApiUrl}incidencia/listado`);
    expect(listado.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    expect(listado.request.params.get('CodigoEmpresa')).toBe('7');
    expect(listado.request.params.get('Estado')).toBe('1,5');
    expect(listado.request.params.get('CodigoPrioridad')).toBe('2');
    expect(listado.request.params.get('FechaDesde')).toBe('2026-12-01');
    listado.flush({ success: true, data: [{ CodigoIncidencia: 1 }] });
    http.expectOne(`${Entorno.ApiUrl}incidencia/mis-asignadas?CodigoEmpresa=7`)
      .flush({ ok: true, datos: [] });
    expect(todas).toEqual([{ CodigoIncidencia: 1 }]);
    expect(mias).toEqual([]);
  });

  it('utiliza las rutas y cuerpos del contrato, incluido el selector de desarrolladores', () => {
    const datos = { CodigoEjecucionPruebaDetalle: 10, CodigoPrioridad: 2, Titulo: 'Falla', CodigoUsuarios: [5, 8] };
    servicio.Desarrolladores(7).subscribe();
    servicio.Obtener(3, 7).subscribe();
    servicio.Historial(3, 7).subscribe();
    servicio.Crear(datos, 7).subscribe();
    servicio.Editar(3, { Titulo: 'Cambio' }, 7).subscribe();
    servicio.CambiarEstado(3, 5, 7).subscribe();
    servicio.Asignar(3, [5, 8], 7).subscribe();
    servicio.Retirar(3, 5, 7).subscribe();
    const solicitudes = [
      ['GET', 'desarrolladores', null],
      ['GET', '3', null],
      ['GET', '3/historial-caso', null],
      ['POST', 'crear', datos],
      ['PUT', 'editar/3', { Titulo: 'Cambio' }],
      ['PUT', '3/estado', { Estado: 5 }],
      ['POST', '3/asignaciones', { CodigoUsuarios: [5, 8] }],
      ['DELETE', '3/asignaciones/5', null],
    ] as const;
    for (const [metodo, ruta, body] of solicitudes) {
      const req = http.expectOne(`${Entorno.ApiUrl}incidencia/${ruta}?CodigoEmpresa=7`);
      expect(req.request.method).toBe(metodo);
      expect(req.request.body).toEqual(body);
      req.flush({ ok: true, datos: ruta === 'desarrolladores' ? [] : {} });
    }
  });

  it('rechaza respuestas sin datos y no las presenta como éxito', () => {
    let error: unknown;
    servicio.Desarrolladores(7).subscribe({ error: (valor) => error = valor });
    http.expectOne(`${Entorno.ApiUrl}incidencia/desarrolladores?CodigoEmpresa=7`).flush({ ok: true });
    expect(error).toBeInstanceOf(Error);
  });

  it('consulta las prioridades de incidencias con token y lee data', () => {
    let datos: unknown;
    servicio.ListadoPrioridad().subscribe((valor) => datos = valor);
    const req = http.expectOne(`${Entorno.ApiUrl}incidencia/prioridades`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    const catalogo = [{ CodigoPrioridad: 2, NombrePrioridad: 'Alta', Estatus: 1 }];
    req.flush({ success: true, message: 'OK', data: catalogo });
    expect(datos).toEqual(catalogo);
  });

  it('rechaza una respuesta de prioridades que no es una lista', () => {
    let error: unknown;
    servicio.ListadoPrioridad().subscribe({ error: (valor) => error = valor });
    http.expectOne(`${Entorno.ApiUrl}incidencia/prioridades`).flush({ success: true, data: {} });
    expect(error).toBeInstanceOf(Error);
  });

  it('descarga una imagen privada mediante la incidencia con token y empresa', () => {
    let imagen: Blob | undefined;
    servicio.ObtenerImagenComentario(3, 5, 9, 7).subscribe((valor) => imagen = valor);
    const req = http.expectOne(`${Entorno.ApiUrl}incidencia/3/comentarios/5/imagenes/9?CodigoEmpresa=7`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    expect(req.request.responseType).toBe('blob');
    expect(req.request.context.get(OMITIR_SPINNER)).toBe(true);
    const blob = new Blob(['imagen'], { type: 'image/png' });
    req.flush(blob);
    expect(imagen).toBe(blob);
  });
});

describe('permisos de sesión', () => {
  it('reconoce permisos por recurso y acceso de SuperAdmin', () => {
    const usuario = { NombreUsuario: 'dev', Permisos: [
      { NombreRecurso: 'Incidencia', Permisos: [{ NombrePermiso: 'ListadoMisIncidencias' }] },
    ] };
    expect(tienePermiso(usuario, 'Incidencia', 'ListadoMisIncidencias')).toBe(true);
    expect(tienePermiso(usuario, 'Incidencia', 'ListadoIncidencia')).toBe(false);
    expect(tienePermiso(usuario, 'EjecucionPrueba', 'ListadoMisIncidencias')).toBe(false);
    expect(tienePermiso({ NombreUsuario: 'admin', SuperAdmin: 1 }, 'Incidencia', 'CrearIncidencia')).toBe(true);
  });
});
