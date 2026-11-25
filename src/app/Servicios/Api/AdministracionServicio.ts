import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { Empresa } from '../../Modelos/Empresa';
import { Rol } from '../../Modelos/Rol';
import { UsuarioEmpresa } from '../../Modelos/UsuarioEmpresa';

export interface RespuestaAdministracion<T> {
  success: boolean;
  tipo?: string;
  message: string;
  data: T;
}

export interface UsuarioAdministracion {
  CodigoUsuario: number;
  CodigoRol?: number | null;
  NombreUsuario: string;
  NombreCompleto?: string | null;
  ApellidoCompleto?: string | null;
  Correo?: string | null;
  Telefono?: string | null;
  Direccion?: string | null;
  SuperAdmin?: number | null;
}

export interface UsuarioAdministracionInput {
  NombreUsuario: string;
  CodigoRol?: number;
  NombreCompleto?: string | null;
  ApellidoCompleto?: string | null;
  Clave?: string;
  Correo?: string | null;
  Telefono?: string | null;
  Direccion?: string | null;
}

export type UsuarioEmpresaInput = Pick<UsuarioEmpresa, 'CodigoUsuario' | 'CodigoEmpresa'>;

export interface RolCrearInput {
  NombreRol: string;
  NombresRecurso: string[];
}

export interface RolDetalle extends Rol {
  NombresRecurso: string[];
}

export type EmpresaAdministracionInput = Partial<Omit<Empresa,
  'CodigoEmpresa' | 'NombreEmpresa' | 'Direccion' | 'Telefono' | 'FechaCreacion' | 'CodigoExterno'
>> & {
  NombreEmpresa: string;
  Direccion: string;
  Telefono: string;
};

@Injectable({
  providedIn: 'root',
})
export class AdministracionServicio {
  private readonly url = Entorno.ApiUrl;

  constructor(private readonly http: HttpClient) {}

  ListarUsuarios(): Observable<RespuestaAdministracion<UsuarioAdministracion[]>> {
    return this.http.get<RespuestaAdministracion<UsuarioAdministracion[]>>(`${this.url}usuario/listado`);
  }

  CrearUsuario(datos: UsuarioAdministracionInput): Observable<RespuestaAdministracion<UsuarioAdministracion>> {
    return this.http.post<RespuestaAdministracion<UsuarioAdministracion>>(`${this.url}usuario/crear`, datos);
  }

  EditarUsuario(codigo: number, datos: UsuarioAdministracionInput): Observable<RespuestaAdministracion<UsuarioAdministracion>> {
    return this.http.put<RespuestaAdministracion<UsuarioAdministracion>>(`${this.url}usuario/editar/${codigo}`, datos);
  }

  EliminarUsuario(codigo: number): Observable<RespuestaAdministracion<unknown>> {
    return this.http.delete<RespuestaAdministracion<unknown>>(`${this.url}usuario/eliminar/${codigo}`);
  }

  ListarAsociaciones(): Observable<RespuestaAdministracion<UsuarioEmpresa[]>> {
    return this.http.get<RespuestaAdministracion<UsuarioEmpresa[]>>(`${this.url}usuarioempresa/listado`);
  }

  ObtenerAsociacion(codigo: number): Observable<RespuestaAdministracion<UsuarioEmpresa>> {
    return this.http.get<RespuestaAdministracion<UsuarioEmpresa>>(`${this.url}usuarioempresa/${codigo}`);
  }

  CrearAsociacion(datos: UsuarioEmpresaInput): Observable<RespuestaAdministracion<UsuarioEmpresa>> {
    return this.http.post<RespuestaAdministracion<UsuarioEmpresa>>(`${this.url}usuarioempresa/crear`, datos);
  }

  EditarAsociacion(codigo: number, datos: UsuarioEmpresaInput): Observable<RespuestaAdministracion<UsuarioEmpresa>> {
    return this.http.put<RespuestaAdministracion<UsuarioEmpresa>>(`${this.url}usuarioempresa/editar/${codigo}`, datos);
  }

  EliminarAsociacion(codigo: number): Observable<RespuestaAdministracion<unknown>> {
    return this.http.delete<RespuestaAdministracion<unknown>>(`${this.url}usuarioempresa/eliminar/${codigo}`);
  }

  ListarEmpresas(): Observable<RespuestaAdministracion<Empresa[]>> {
    return this.http.get<RespuestaAdministracion<Empresa[]>>(`${this.url}empresa/listado`);
  }

  CrearEmpresa(datos: EmpresaAdministracionInput): Observable<RespuestaAdministracion<Empresa>> {
    return this.http.post<RespuestaAdministracion<Empresa>>(`${this.url}empresa/crear`, datos);
  }

  EditarEmpresa(codigo: number, datos: EmpresaAdministracionInput): Observable<RespuestaAdministracion<Empresa>> {
    return this.http.put<RespuestaAdministracion<Empresa>>(`${this.url}empresa/editar/${codigo}`, datos);
  }

  EliminarEmpresa(codigo: number): Observable<RespuestaAdministracion<unknown>> {
    return this.http.delete<RespuestaAdministracion<unknown>>(`${this.url}empresa/eliminar/${codigo}`);
  }

  ListarRoles(): Observable<RespuestaAdministracion<Rol[]>> {
    return this.http.get<RespuestaAdministracion<Rol[]>>(`${this.url}rol/listado`);
  }

  ObtenerRol(codigo: number): Observable<RespuestaAdministracion<RolDetalle>> {
    return this.http.get<RespuestaAdministracion<RolDetalle>>(`${this.url}rol/${codigo}`);
  }

  CrearRol(datos: RolCrearInput): Observable<RespuestaAdministracion<unknown>> {
    return this.http.post<RespuestaAdministracion<unknown>>(`${this.url}rol/crear`, datos);
  }

  EditarRol(codigo: number, datos: RolCrearInput): Observable<RespuestaAdministracion<unknown>> {
    return this.http.put<RespuestaAdministracion<unknown>>(`${this.url}rol/editar/${codigo}`, datos);
  }

}
