import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { TipoPrueba } from '../../Modelos/TipoPrueba';
import { Prioridad } from '../../Modelos/Prioridad';
import { EstadoCaso } from '../../Modelos/EstadoCaso';
import { Carpeta } from '../../Modelos/Carpeta';
import { CasoPrueba } from '../../Modelos/CasoPrueba';

export interface RespuestaCasosDeUso<T> {
  success: boolean;
  tipo: string;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root',
})
export class CasosDeUsoServicio {
  private readonly url = Entorno.ApiUrl;

  constructor(private readonly http: HttpClient) {}

  ListadoTipoPrueba(): Observable<RespuestaCasosDeUso<TipoPrueba[]>> {
    return this.http.get<RespuestaCasosDeUso<TipoPrueba[]>>(`${this.url}casosdeuso/listado`);
  }

  ObtenerTipoPruebaPorCodigo(codigo: number): Observable<RespuestaCasosDeUso<TipoPrueba>> {
    return this.http.get<RespuestaCasosDeUso<TipoPrueba>>(`${this.url}casosdeuso/${codigo}`);
  }

  CrearTipoPrueba(datos: TipoPrueba): Observable<RespuestaCasosDeUso<TipoPrueba>> {
    return this.http.post<RespuestaCasosDeUso<TipoPrueba>>(`${this.url}casosdeuso/crear`, datos);
  }

  EditarTipoPrueba(codigo: number, datos: Partial<TipoPrueba>): Observable<RespuestaCasosDeUso<TipoPrueba>> {
    return this.http.put<RespuestaCasosDeUso<TipoPrueba>>(`${this.url}casosdeuso/editar/${codigo}`, datos);
  }

  EliminarTipoPrueba(codigo: number): Observable<RespuestaCasosDeUso<TipoPrueba>> {
    return this.http.delete<RespuestaCasosDeUso<TipoPrueba>>(`${this.url}casosdeuso/eliminar/${codigo}`);
  }

  ListadoPrioridad(): Observable<RespuestaCasosDeUso<Prioridad[]>> {
    return this.http.get<RespuestaCasosDeUso<Prioridad[]>>(`${this.url}prioridad/listado`);
  }

  ObtenerPrioridadPorCodigo(codigo: number): Observable<RespuestaCasosDeUso<Prioridad>> {
    return this.http.get<RespuestaCasosDeUso<Prioridad>>(`${this.url}prioridad/${codigo}`);
  }

  CrearPrioridad(datos: Prioridad): Observable<RespuestaCasosDeUso<Prioridad>> {
    return this.http.post<RespuestaCasosDeUso<Prioridad>>(`${this.url}prioridad/crear`, datos);
  }

  EditarPrioridad(codigo: number, datos: Partial<Prioridad>): Observable<RespuestaCasosDeUso<Prioridad>> {
    return this.http.put<RespuestaCasosDeUso<Prioridad>>(`${this.url}prioridad/editar/${codigo}`, datos);
  }

  EliminarPrioridad(codigo: number): Observable<RespuestaCasosDeUso<Prioridad>> {
    return this.http.delete<RespuestaCasosDeUso<Prioridad>>(`${this.url}prioridad/eliminar/${codigo}`);
  }

  ListadoEstadoCaso(): Observable<RespuestaCasosDeUso<EstadoCaso[]>> {
    return this.http.get<RespuestaCasosDeUso<EstadoCaso[]>>(`${this.url}estadocaso/listado`);
  }

  ObtenerEstadoCasoPorCodigo(codigo: number): Observable<RespuestaCasosDeUso<EstadoCaso>> {
    return this.http.get<RespuestaCasosDeUso<EstadoCaso>>(`${this.url}estadocaso/${codigo}`);
  }

  CrearEstadoCaso(datos: EstadoCaso): Observable<RespuestaCasosDeUso<EstadoCaso>> {
    return this.http.post<RespuestaCasosDeUso<EstadoCaso>>(`${this.url}estadocaso/crear`, datos);
  }

  EditarEstadoCaso(codigo: number, datos: Partial<EstadoCaso>): Observable<RespuestaCasosDeUso<EstadoCaso>> {
    return this.http.put<RespuestaCasosDeUso<EstadoCaso>>(`${this.url}estadocaso/editar/${codigo}`, datos);
  }

  EliminarEstadoCaso(codigo: number): Observable<RespuestaCasosDeUso<EstadoCaso>> {
    return this.http.delete<RespuestaCasosDeUso<EstadoCaso>>(`${this.url}estadocaso/eliminar/${codigo}`);
  }

  ListadoCarpeta(codigoEmpresa: number): Observable<RespuestaCasosDeUso<Carpeta[]>> {
    return this.http.get<RespuestaCasosDeUso<Carpeta[]>>(`${this.url}carpeta/listado`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  ObtenerCarpetaPorCodigo(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosDeUso<Carpeta>> {
    return this.http.get<RespuestaCasosDeUso<Carpeta>>(`${this.url}carpeta/${codigo}`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  CrearCarpeta(datos: Partial<Carpeta>, codigoEmpresa: number): Observable<RespuestaCasosDeUso<Carpeta>> {
    return this.http.post<RespuestaCasosDeUso<Carpeta>>(
      `${this.url}carpeta/crear`,
      this.datosCrearCarpeta(datos),
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EditarCarpeta(codigo: number, datos: Partial<Carpeta>, codigoEmpresa: number): Observable<RespuestaCasosDeUso<Carpeta>> {
    return this.http.put<RespuestaCasosDeUso<Carpeta>>(
      `${this.url}carpeta/editar/${codigo}`,
      this.sinCodigoEmpresa(datos),
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EliminarCarpeta(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosDeUso<Carpeta>> {
    return this.http.delete<RespuestaCasosDeUso<Carpeta>>(`${this.url}carpeta/eliminar/${codigo}`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  ListadoCasoPrueba(codigoEmpresa: number): Observable<RespuestaCasosDeUso<CasoPrueba[]>> {
    return this.http.get<RespuestaCasosDeUso<CasoPrueba[]>>(`${this.url}casoprueba/listado`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  ObtenerCasoPruebaPorCodigo(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosDeUso<CasoPrueba>> {
    return this.http.get<RespuestaCasosDeUso<CasoPrueba>>(`${this.url}casoprueba/${codigo}`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  CrearCasoPrueba(datos: Partial<CasoPrueba>, codigoEmpresa: number): Observable<RespuestaCasosDeUso<CasoPrueba>> {
    return this.http.post<RespuestaCasosDeUso<CasoPrueba>>(
      `${this.url}casoprueba/crear`,
      this.sinDatosDeSesion(datos),
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EditarCasoPrueba(codigo: number, datos: Partial<CasoPrueba>, codigoEmpresa: number): Observable<RespuestaCasosDeUso<CasoPrueba>> {
    return this.http.put<RespuestaCasosDeUso<CasoPrueba>>(
      `${this.url}casoprueba/editar/${codigo}`,
      this.sinDatosDeSesion(datos),
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EliminarCasoPrueba(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosDeUso<CasoPrueba>> {
    return this.http.delete<RespuestaCasosDeUso<CasoPrueba>>(`${this.url}casoprueba/eliminar/${codigo}`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  private parametrosEmpresa(codigoEmpresa: number): HttpParams {
    return new HttpParams().set('CodigoEmpresa', codigoEmpresa);
  }

  private sinCodigoEmpresa<T extends Partial<Carpeta>>(datos: T): Omit<T, 'CodigoEmpresa'> {
    const cuerpo = { ...datos };
    delete cuerpo.CodigoEmpresa;
    return cuerpo;
  }

  private datosCrearCarpeta(
    datos: Partial<Carpeta>,
  ): Omit<Partial<Carpeta>, 'CodigoEmpresa' | 'Orden' | 'Estatus' | 'CodigoCarpeta' | 'FechaCreacion'> {
    const cuerpo = { ...datos };
    delete cuerpo.CodigoEmpresa;
    delete cuerpo.Orden;
    delete cuerpo.Estatus;
    delete cuerpo.CodigoCarpeta;
    delete cuerpo.FechaCreacion;
    return cuerpo;
  }

  private sinDatosDeSesion<T extends Partial<CasoPrueba>>(
    datos: T,
  ): Omit<T, 'CodigoEmpresa' | 'CodigoUsuario' | 'CodigoCasoPrueba'> {
    const cuerpo = { ...datos };
    delete cuerpo.CodigoEmpresa;
    delete cuerpo.CodigoUsuario;
    delete cuerpo.CodigoCasoPrueba;
    return cuerpo;
  }
}
