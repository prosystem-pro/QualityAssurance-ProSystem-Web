import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Entorno } from '../../Entornos/Entorno';
import { LoginServicio } from './LoginServicio';

describe('LoginServicio', () => {
  let servicio: LoginServicio;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(LoginServicio);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUsuario');
  });

  it('cambia empresa enviando solo su código y conserva el rol recibido', () => {
    const usuario = { CodigoUsuario: 1, CodigoEmpresa: 5, CodigoRol: 4, NombreUsuario: 'roberto', Permisos: ['ListadoUsuario'] };
    servicio.CambiarEmpresa(5).subscribe();
    const req = http.expectOne(`${Entorno.ApiUrl}login/cambiar-empresa`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ CodigoEmpresa: 5 });
    req.flush({ success: true, data: { Token: 'token-actualizado', usuario } });

    expect(servicio.ObtenerToken()).toBe('token-actualizado');
    expect(servicio.ObtenerUsuario()).toEqual(usuario);
  });

  it('omite el rol al cambiar de empresa con acceso completo', () => {
    servicio.CambiarEmpresa(9).subscribe();
    const req = http.expectOne(`${Entorno.ApiUrl}login/cambiar-empresa`);
    expect(req.request.body).toEqual({ CodigoEmpresa: 9 });
    req.flush({ success: true, data: { Token: 'token-superadmin', usuario: { NombreUsuario: 'super', CodigoEmpresa: 9, SuperAdmin: 1 } } });
  });
});
