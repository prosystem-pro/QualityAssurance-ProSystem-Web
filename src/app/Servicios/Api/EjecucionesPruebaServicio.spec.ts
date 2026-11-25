import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Entorno } from '../../Entornos/Entorno';
import { EjecucionesPruebaServicio } from './EjecucionesPruebaServicio';

describe('EjecucionesPruebaServicio', () => {
  let servicio: EjecucionesPruebaServicio;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(EjecucionesPruebaServicio);
    http = TestBed.inject(HttpTestingController);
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

  it('envía la selección múltiple con empresa en la query', () => {
    const datos = { CodigosCarpeta: [1, 5], CodigosCasoPrueba: [40], IncluirSubcarpetas: false };
    servicio.AgregarDetallesMultiples(3, datos, 7).subscribe();
    const req = http.expectOne(`${Entorno.ApiUrl}ejecucionprueba/3/detalles/crear-multiple?CodigoEmpresa=7`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);
    req.flush({ success: true, tipo: 'exito', message: 'OK', data: { TotalCreados: 1, TotalOmitidos: 1, CodigosCasoOmitidos: [40], Creados: [] } });
  });
});
