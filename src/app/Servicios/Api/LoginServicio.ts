import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';

export interface UsuarioSesion {
  CodigoUsuario?: number;
  CodigoEmpresa?: number;
  CodigoRol?: number | null;
  NombreUsuario: string;
  NombreCompleto?: string | null;
  ApellidoCompleto?: string | null;
  Correo?: string | null;
  Telefono?: string | null;
  Direccion?: string | null;
  TemaOscuro?: boolean;
  SuperAdmin?: number | null;
  Permisos?: (string | PermisosRecursoSesion)[];
}

export interface PermisosRecursoSesion {
  NombreRecurso: string;
  Permisos: { NombrePermiso: string }[];
}

export function tienePermiso(
  usuario: UsuarioSesion | null,
  recurso: string,
  permiso: string,
): boolean {
  if (usuario?.SuperAdmin === 1) return true;
  return usuario?.Permisos?.some((item) =>
    typeof item === 'string'
      ? item === permiso
      : item.NombreRecurso === recurso && item.Permisos?.some((p) => p.NombrePermiso === permiso),
  ) ?? false;
}

interface RespuestaLogin {
  message?: string;
  data?: {
    Token?: string;
    usuario?: UsuarioSesion;
  };
}

interface RespuestaCambioContexto {
  success: boolean;
  message?: string;
  data?: {
    Token?: string;
    usuario?: UsuarioSesion;
  };
}

interface RespuestaTemaOscuro {
  success?: boolean;
  message?: string;
  data?: unknown;
}

@Injectable({
  providedIn: 'root',
})
export class LoginServicio {
  private readonly url = Entorno.ApiUrl;

  constructor(private readonly http: HttpClient) {
    this.aplicarTemaOscuro(this.ObtenerUsuario()?.TemaOscuro === true);
  }

  Login(NombreUsuario: string, Clave: string): Observable<RespuestaLogin> {
    const datos = { NombreUsuario, Clave };
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });

    return this.http.post<RespuestaLogin>(`${this.url}login`, datos, { headers }).pipe(
      tap((respuesta) => {
        const token = respuesta?.data?.Token;
        const usuario = respuesta?.data?.usuario;
        if (!token || !usuario) {
          throw new Error('La respuesta del servidor no contiene el token y usuario de la sesión.');
        }

        this.GuardarToken('authToken', token);
        this.GuardarUsuario(usuario);
      }),
    );
  }

  ActualizarTemaOscuro(temaOscuro: boolean): Observable<RespuestaTemaOscuro> {
    return this.http
      .put<RespuestaTemaOscuro>(`${this.url}usuario/tema-oscuro`, { TemaOscuro: temaOscuro })
      .pipe(
        tap(() => {
          const usuario = this.ObtenerUsuario();
          if (usuario) this.GuardarUsuario({ ...usuario, TemaOscuro: temaOscuro });
        }),
      );
  }

  CambiarEmpresa(codigoEmpresa: number): Observable<RespuestaCambioContexto> {
    return this.http.post<RespuestaCambioContexto>(
      `${this.url}login/cambiar-empresa`,
      { CodigoEmpresa: codigoEmpresa },
    ).pipe(
      tap((respuesta) => {
        if (!respuesta.data?.usuario || !respuesta.data.Token) {
          throw new Error('La respuesta del servidor no contiene el contexto de la sesión.');
        }
        this.guardarContexto({
          ...respuesta.data,
          usuario: { ...respuesta.data.usuario, CodigoEmpresa: codigoEmpresa },
        });
      }),
    );
  }

  ObtenerToken(): string | null {
    return localStorage.getItem('authToken');
  }

  ObtenerPayloadToken() {
    const token = this.ObtenerToken();
    if (!token) return null;
    try {
      return JSON.parse(atob(token.split('.')[1]));
    } catch {
      return null;
    }
  }

  ObtenerRol(): string | undefined {
    return this.ObtenerPayloadToken()?.NombreRol;
  }

  ValidarToken(): boolean {
    const token = this.ObtenerToken();
    if (!token) return false;

    const payload = this.ObtenerPayloadToken();
    if (!payload?.exp) {
      this.EliminarToken();
      return false;
    }

    const fechaExpiracion = payload.exp * 1000;
    if (fechaExpiracion < Date.now()) {
      this.EliminarToken();
      return false;
    }

    return true;
  }

  GuardarToken(nombre: string, valor?: string): void {
    if (valor) {
      localStorage.setItem(nombre, valor);
    }
  }

  EliminarToken(): void {
    localStorage.removeItem('authToken');
  }

  GuardarUsuario(usuario?: UsuarioSesion): void {
    if (usuario) {
      localStorage.setItem('authUsuario', JSON.stringify(usuario));
      this.aplicarTemaOscuro(usuario.TemaOscuro === true);
    }
  }

  ObtenerUsuario(): UsuarioSesion | null {
    const datos = localStorage.getItem('authUsuario');
    return datos ? JSON.parse(datos) : null;
  }

  ObtenerCodigoEmpresa(): number | null {
    const payload = this.ObtenerPayloadToken();
    const codigoEmpresaToken = Number(payload?.CodigoEmpresa ?? payload?.codigoEmpresa);
    if (Number.isInteger(codigoEmpresaToken) && codigoEmpresaToken > 0) {
      return codigoEmpresaToken;
    }

    const codigoEmpresaUsuario = this.ObtenerUsuario()?.CodigoEmpresa;
    return codigoEmpresaUsuario != null &&
      Number.isInteger(codigoEmpresaUsuario) &&
      codigoEmpresaUsuario > 0
      ? codigoEmpresaUsuario
      : null;
  }

  EliminarUsuario(): void {
    localStorage.removeItem('authUsuario');
    this.aplicarTemaOscuro(false);
  }

  CerrarSesion(): void {
    this.EliminarToken();
    this.EliminarUsuario();
  }

  private guardarContexto(datos: { Token?: string; usuario?: UsuarioSesion }): void {
    if (!datos.Token || !datos.usuario) {
      throw new Error('La respuesta del servidor no contiene el token y usuario del contexto activo.');
    }
    this.GuardarToken('authToken', datos.Token);
    this.GuardarUsuario(datos.usuario);
  }

  private aplicarTemaOscuro(activado: boolean): void {
    const tema = activado ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', tema);
    document.documentElement.setAttribute('data-bs-theme', tema);
  }
}
