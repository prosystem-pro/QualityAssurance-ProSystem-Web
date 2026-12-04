import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Entorno } from '../../Entornos/Entorno';
import { OMITIR_SPINNER } from '../Compartidos/Spinner-Global-Interceptor';
import { AutorizacionInterceptor } from '../Seguridad/AutorizacionInterceptor';
import { LoginServicio } from './LoginServicio';
import { Router } from '@angular/router';
import { EjecucionesPruebaServicio } from './EjecucionesPruebaServicio';

describe('EjecucionesPruebaServicio', () => {
  let servicio: EjecucionesPruebaServicio;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([AutorizacionInterceptor])),
      provideHttpClientTesting(),
      { provide: LoginServicio, useValue: { ObtenerToken: () => 'token-prueba' } },
      { provide: Router, useValue: { navigate: vi.fn() } },
    ] });
    servicio = TestBed.inject(EjecucionesPruebaServicio);
    http = TestBed.inject(HttpTestingController);
  });

  describe('Autorización de imágenes privadas', () => {
    it('envía el token al consultar los bytes', () => {
      servicio.ObtenerImagenComentario(3, 5, 9, 12, 7).subscribe();
      const solicitud = http.expectOne((req) => req.url.endsWith('/comentarios/9/imagenes/12'));
      expect(solicitud.request.headers.get('Authorization')).toBe('Bearer token-prueba');
      solicitud.flush(new Blob(['imagen']));
    });
  });

  afterEach(() => http.verify());

  it('usa las rutas del catálogo con la empresa y sin código en el body', () => {
    const datos = { Nombre: 'OMITIDO', Descripcion: null, Estatus: 1 as const };
    servicio.ObtenerResultado(5, 7).subscribe();
    servicio.CrearResultado(datos, 7).subscribe();
    servicio.EditarResultado(5, datos, 7).subscribe();
    servicio.EliminarResultado(5, 7).subscribe();

    const solicitudes = [
      { ruta: 'resultadoejecucion/5', metodo: 'GET', body: null },
      { ruta: 'resultadoejecucion/crear', metodo: 'POST', body: datos },
      { ruta: 'resultadoejecucion/editar/5', metodo: 'PUT', body: datos },
      { ruta: 'resultadoejecucion/eliminar/5', metodo: 'DELETE', body: null },
    ];
    for (const solicitud of solicitudes) {
      const req = http.expectOne(`${Entorno.ApiUrl}${solicitud.ruta}?CodigoEmpresa=7`);
      expect(req.request.method).toBe(solicitud.metodo);
      expect(req.request.body).toEqual(solicitud.body);
      req.flush({ success: true, tipo: 'exito', message: 'OK', data: null });
    }
  });

  it('permite agregar un caso sin enviar resultado para usar el predeterminado del backend', () => {
    servicio.AgregarDetalle(3, { CodigoCasoPrueba: 5 }, 7).subscribe();
    const req = http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/3/detalles/crear?CodigoEmpresa=7`);
    expect(req.request.body).toEqual({ CodigoCasoPrueba: 5 });
    req.flush({ success: true, tipo: 'exito', message: 'OK', data: null });
  });

  it('consulta incidencias de la ejecución y marca leído hasta el evento mostrado', () => {
    let listado: unknown;
    servicio.ListadoIncidencias(3, 7).subscribe((data) => listado = data);
    servicio.MarcarIncidenciaLeida(3, 25, 123, 7).subscribe();
    const consulta = http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/3/incidencias?CodigoEmpresa=7`);
    expect(consulta.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    expect(consulta.request.context.get(OMITIR_SPINNER)).toBe(true);
    const datos = [{ CodigoEjecucionPruebaDetalle: 10, Incidencias: [{
      CodigoIncidencia: 25, CodigoExterno: 'INC-25', Titulo: 'Falla', Estado: 3,
      NombreEstado: 'Resuelta', TieneCambiosPendientes: true, UltimoEventoPendiente: 123,
      UsuariosAsignados: [{ CodigoUsuario: 4, NombreUsuario: 'dev1' }],
    }] }];
    consulta.flush({ success: true, data: datos });
    expect(listado).toEqual(datos);
    const lectura = http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/3/incidencias/25/leido?CodigoEmpresa=7`);
    expect(lectura.request.method).toBe('PUT');
    expect(lectura.request.body).toEqual({ HastaEvento: 123 });
    expect(lectura.request.headers.get('Authorization')).toBe('Bearer token-prueba');
    lectura.flush({ success: true, data: { CodigoIncidencia: 25, UltimoEventoLeido: 123 } });
  });

  it('rechaza respuestas inválidas de incidencias o de lectura', () => {
    let errorListado: unknown;
    let errorLectura: unknown;
    servicio.ListadoIncidencias(3, 7).subscribe({ error: (error) => errorListado = error });
    servicio.MarcarIncidenciaLeida(3, 25, 123, 7).subscribe({ error: (error) => errorLectura = error });
    http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/3/incidencias?CodigoEmpresa=7`)
      .flush({ success: true, data: null });
    http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/3/incidencias/25/leido?CodigoEmpresa=7`)
      .flush({ success: true, data: { CodigoIncidencia: 99, UltimoEventoLeido: 123 } });
    expect(errorListado).toBeInstanceOf(Error);
    expect(errorLectura).toBeInstanceOf(Error);
  });

  it('rechaza asignaciones ausentes o malformadas en incidencias', () => {
    for (const usuarios of [undefined, null, [{ CodigoUsuario: 4 }], [{ CodigoUsuario: 0, NombreUsuario: 'dev' }]]) {
      let error: unknown;
      servicio.ListadoIncidencias(3, 7).subscribe({ error: (e) => error = e });
      http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/3/incidencias?CodigoEmpresa=7`)
        .flush({ success: true, data: [{ CodigoEjecucionPruebaDetalle: 10, Incidencias: [{ UsuariosAsignados: usuarios }] }] });
      expect(error).toBeInstanceOf(Error);
    }
  });

  it('envía la selección múltiple con empresa en la query', () => {
    const datos = { CodigosCarpeta: [1, 5], CodigosCasoPrueba: [40], IncluirSubcarpetas: false };
    servicio.AgregarDetallesMultiples(3, datos, 7).subscribe();
    const req = http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/3/detalles/crear-multiple?CodigoEmpresa=7`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);
    req.flush({ success: true, tipo: 'exito', message: 'OK', data: { TotalCreados: 1, TotalOmitidos: 1, CodigosCasoOmitidos: [40], Creados: [] } });
  });

  it('envía las operaciones de comentarios con el detalle y la empresa correctos', () => {
    servicio.AgregarComentario(3, 5, 'Nuevo', 7).subscribe();
    servicio.EditarComentario(3, 5, 9, 'Editado', 7).subscribe();
    servicio.EliminarComentario(3, 5, 9, 7).subscribe();

    const solicitudes = [
      { ruta: 'ejecucionprueba/3/detalles/5/comentarios', metodo: 'POST', body: { Texto: 'Nuevo' } },
      { ruta: 'ejecucionprueba/3/detalles/5/comentarios/9', metodo: 'PUT', body: { Texto: 'Editado' } },
      { ruta: 'ejecucionprueba/3/detalles/5/comentarios/9', metodo: 'DELETE', body: null },
    ];
    for (const solicitud of solicitudes) {
      const req = http.expectOne((request) =>
        request.url === `${Entorno.ApiUrl}${solicitud.ruta}` &&
        request.method === solicitud.metodo && request.params.get('CodigoEmpresa') === '7',
      );
      expect(req.request.body).toEqual(solicitud.body);
      req.flush({ success: true, tipo: 'exito', message: 'OK', data: { Comentarios: [] } });
    }
  });

  it('sube, consulta y elimina imágenes privadas con la empresa', () => {
    const archivo = new File(['imagen'], 'captura.png', { type: 'image/png' });
    servicio.SubirImagenComentario(3, 5, 9, archivo, 7).subscribe();
    servicio.ObtenerImagenComentario(3, 5, 9, 12, 7).subscribe();
    servicio.EliminarImagenComentario(3, 5, 9, 12, 7).subscribe();
    const base = `${Entorno.ApiUrl}ejecucionprueba/3/detalles/5/comentarios/9/imagenes`;
    const subir = http.expectOne(`${base}?CodigoEmpresa=7`);
    expect(subir.request.method).toBe('POST');
    expect(subir.request.body.get('Imagen')).toBe(archivo);
    subir.flush({ data: { Comentarios: [] } });
    const obtener = http.expectOne((req) => req.url === `${base}/12` && req.method === 'GET');
    expect(obtener.request.params.get('CodigoEmpresa')).toBe('7');
    expect(obtener.request.responseType).toBe('blob');
    expect(obtener.request.context.get(OMITIR_SPINNER)).toBe(true);
    obtener.flush(new Blob(['imagen'], { type: 'image/png' }));
    const eliminar = http.expectOne((req) => req.url === `${base}/12` && req.method === 'DELETE');
    expect(eliminar.request.params.get('CodigoEmpresa')).toBe('7');
    eliminar.flush({ data: { Comentarios: [] } });
  });
});
