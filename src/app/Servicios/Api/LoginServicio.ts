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
  SuperAdmin?: number | null;
  Permisos?: string[];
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

@Injectable({
  providedIn: 'root',
})
export class LoginServicio {
  private readonly url = Entorno.ApiUrl;

  constructor(private readonly http: HttpClient) {}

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

  CambiarEmpresa(codigoEmpresa: number): Observable<RespuestaCambioContexto> {
    return this.http.post<RespuestaCambioContexto>(
      `${this.url}login/cambiar-empresa`,
      { CodigoEmpresa: codigoEmpresa },
    ).pipe(
      tap((respuesta) => {
        if (!respuesta.data) {
          throw new Error('La respuesta del servidor no contiene el contexto de la sesión.');
        }
        this.guardarContexto(respuesta.data);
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
    }
  }

  ObtenerUsuario(): UsuarioSesion | null {
    const datos = localStorage.getItem('authUsuario');
    return datos ? JSON.parse(datos) : null;
  }

  EliminarUsuario(): void {
    localStorage.removeItem('authUsuario');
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
}
