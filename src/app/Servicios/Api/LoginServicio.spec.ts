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
    servicio.CerrarSesion();
  });

  it('cambia empresa enviando solo su código y conserva el rol recibido', () => {
    const usuario = {
      CodigoUsuario: 1,
      CodigoEmpresa: 5,
      CodigoRol: 4,
      NombreUsuario: 'roberto',
      TemaOscuro: true,
      Permisos: ['ListadoUsuario'],
    };
    servicio.CambiarEmpresa(5).subscribe();
    const req = http.expectOne(`${Entorno.ApiUrl}login/cambiar-empresa`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ CodigoEmpresa: 5 });
    req.flush({ success: true, data: { Token: 'token-actualizado', usuario } });

    expect(servicio.ObtenerToken()).toBe('token-actualizado');
    expect(servicio.ObtenerUsuario()).toEqual(usuario);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('omite el rol al cambiar de empresa con acceso completo', () => {
    servicio.CambiarEmpresa(9).subscribe();
    const req = http.expectOne(`${Entorno.ApiUrl}login/cambiar-empresa`);
    expect(req.request.body).toEqual({ CodigoEmpresa: 9 });
    req.flush({
      success: true,
      data: { Token: 'token-superadmin', usuario: { NombreUsuario: 'super', SuperAdmin: 1 } },
    });

    expect(servicio.ObtenerUsuario()?.CodigoEmpresa).toBe(9);
    expect(servicio.ObtenerCodigoEmpresa()).toBe(9);
  });

  it('prefiere la empresa activa del token a la empresa guardada en el usuario', () => {
    const payload = btoa(JSON.stringify({ CodigoEmpresa: 5 }));
    servicio.GuardarToken('authToken', `header.${payload}.signature`);
    servicio.GuardarUsuario({ NombreUsuario: 'roberto', CodigoEmpresa: 3 });

    expect(servicio.ObtenerCodigoEmpresa()).toBe(5);
  });

  it('guarda TemaOscuro del usuario autenticado mediante el endpoint dedicado', () => {
    servicio.GuardarUsuario({ NombreUsuario: 'roberto', TemaOscuro: false });

    servicio.ActualizarTemaOscuro(true).subscribe();

    const req = http.expectOne(`${Entorno.ApiUrl}usuario/tema-oscuro`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ TemaOscuro: true });
    req.flush({ success: true, message: 'Tema actualizado.' });

    expect(servicio.ObtenerUsuario()?.TemaOscuro).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
  });
});
