import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Entorno } from '../../Entornos/Entorno';
import { AdministracionServicio } from './AdministracionServicio';

describe('AdministracionServicio', () => {
  let servicio: AdministracionServicio;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(AdministracionServicio);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('usa las rutas necesarias para usuarios, asociaciones, empresas y roles de acceso', () => {
    servicio.ListarUsuarios().subscribe();
    servicio.CrearUsuario({ NombreUsuario: 'ana', Clave: 'clave', CodigoRol: 7 }).subscribe();
    servicio.EditarUsuario(1, { NombreUsuario: 'ana', CodigoRol: 8 }).subscribe();
    servicio.CrearAsociacion({ CodigoUsuario: 1, CodigoEmpresa: 5 }).subscribe();
    servicio.ListarEmpresas().subscribe();
    servicio.CrearEmpresa({ CodigoTipoEmpresa: null, NombreEmpresa: 'Norte', Direccion: 'Centro', Telefono: '555' }).subscribe();
    servicio.ListarRoles().subscribe();
    servicio.ObtenerRol(12).subscribe();
    servicio.CrearRol({
      NombreRol: 'Administrador',
      NombresRecurso: ['Dashboard', 'CasosDePrueba', 'EjecucionPrueba'],
    }).subscribe();
    servicio.EditarRol(12, {
      NombreRol: 'Administrador',
      NombresRecurso: ['Dashboard', 'CasosDePrueba'],
    }).subscribe();

    const solicitudes = [
      ['usuario/listado', 'GET'],
      ['usuario/crear', 'POST'],
      ['usuario/editar/1', 'PUT'],
      ['usuarioempresa/crear', 'POST'],
      ['empresa/listado', 'GET'],
      ['empresa/crear', 'POST'],
      ['rol/listado', 'GET'],
    ] as const;
    for (const [ruta, metodo] of solicitudes) {
      const req = http.expectOne(`${Entorno.ApiUrl}${ruta}`);
      expect(req.request.method).toBe(metodo);
      if (ruta === 'empresa/crear') expect(req.request.body.CodigoTipoEmpresa).toBeNull();
      if (ruta === 'usuario/crear') {
        expect(req.request.body).toEqual({ NombreUsuario: 'ana', Clave: 'clave', CodigoRol: 7 });
      }
      if (ruta === 'usuario/editar/1') {
        expect(req.request.body).toEqual({ NombreUsuario: 'ana', CodigoRol: 8 });
      }
      if (ruta === 'usuarioempresa/crear') {
        expect(req.request.body).toEqual({ CodigoUsuario: 1, CodigoEmpresa: 5 });
      }
      req.flush({ success: true, message: 'OK', data: [] });
    }

    const obtenerRol = http.expectOne(`${Entorno.ApiUrl}rol/12`);
    expect(obtenerRol.request.method).toBe('GET');
    obtenerRol.flush({
      success: true,
      message: 'OK',
      data: { CodigoRol: 12, NombreRol: 'Administrador', NombresRecurso: ['Dashboard'] },
    });

    const crearRol = http.expectOne(`${Entorno.ApiUrl}rol/crear`);
    expect(crearRol.request.method).toBe('POST');
    expect(crearRol.request.body).toEqual({
      NombreRol: 'Administrador',
      NombresRecurso: ['Dashboard', 'CasosDePrueba', 'EjecucionPrueba'],
    });
    crearRol.flush({ success: true, message: 'Rol creado', data: null });

    const editarRol = http.expectOne(`${Entorno.ApiUrl}rol/editar/12`);
    expect(editarRol.request.method).toBe('PUT');
    expect(editarRol.request.body).toEqual({
      NombreRol: 'Administrador',
      NombresRecurso: ['Dashboard', 'CasosDePrueba'],
    });
    editarRol.flush({ success: true, message: 'Rol actualizado', data: null });
  });

});
