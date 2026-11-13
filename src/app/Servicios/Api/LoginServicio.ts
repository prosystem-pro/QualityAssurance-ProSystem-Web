import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { Usuario } from '../../Modelos/Usuario';

interface RespuestaLogin {
  data?: {
    Token?: string;
    usuario?: Usuario;
    message: string;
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
        if (!token) {
          throw new Error('La respuesta del servidor no contiene un token de acceso.');
        }

        this.GuardarToken('authToken', token);
        this.GuardarUsuario(respuesta.data?.usuario);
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

  GuardarUsuario(usuario?: Usuario): void {
    if (usuario) {
      localStorage.setItem('authUsuario', JSON.stringify(usuario));
    }
  }

  ObtenerUsuario(): Usuario | null {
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
}
