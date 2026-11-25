import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { TipoPrueba } from '../../Modelos/TipoPrueba';
import { Prioridad } from '../../Modelos/Prioridad';
import { EstadoCaso } from '../../Modelos/EstadoCaso';
import { Carpeta } from '../../Modelos/Carpeta';
import { CasoPrueba } from '../../Modelos/CasoPrueba';
import { CasoPruebaPaso } from '../../Modelos/CasoPruebaPaso';

export interface RespuestaCasosPrueba<T> {
  success: boolean;
  tipo: string;
  message: string;
  data: T;
}

export type CasoPruebaPasoInput = Pick<CasoPruebaPaso, 'Orden' | 'Accion'> &
  Partial<Pick<CasoPruebaPaso, 'ResultadoEsperado'>>;

export type CasoPruebaRespuesta = CasoPrueba & {
  Pasos: CasoPruebaPaso[];
};

export type CasoPruebaListado = CasoPruebaRespuesta & {
  NombreUsuario: string | null;
};

export type DatosCasoPrueba = Omit<Partial<CasoPrueba>, 'Estatus' | 'Etiquetas' | 'Descripcion' | 'EsAutomatizado'> & {
  Pasos?: CasoPruebaPasoInput[];
};

@Injectable({
  providedIn: 'root',
})
export class CasosPruebaServicio {
  private readonly url = Entorno.ApiUrl;

  constructor(private readonly http: HttpClient) {}

  ListadoTipoPrueba(): Observable<RespuestaCasosPrueba<TipoPrueba[]>> {
    return this.http.get<RespuestaCasosPrueba<TipoPrueba[]>>(`${this.url}tipoprueba/listado`);
  }

  ObtenerTipoPruebaPorCodigo(codigo: number): Observable<RespuestaCasosPrueba<TipoPrueba>> {
    return this.http.get<RespuestaCasosPrueba<TipoPrueba>>(`${this.url}tipoprueba/${codigo}`);
  }

  CrearTipoPrueba(datos: TipoPrueba): Observable<RespuestaCasosPrueba<TipoPrueba>> {
    return this.http.post<RespuestaCasosPrueba<TipoPrueba>>(`${this.url}tipoprueba/crear`, datos);
  }

  EditarTipoPrueba(codigo: number, datos: Partial<TipoPrueba>): Observable<RespuestaCasosPrueba<TipoPrueba>> {
    return this.http.put<RespuestaCasosPrueba<TipoPrueba>>(`${this.url}tipoprueba/editar/${codigo}`, datos);
  }

  EliminarTipoPrueba(codigo: number): Observable<RespuestaCasosPrueba<TipoPrueba>> {
    return this.http.delete<RespuestaCasosPrueba<TipoPrueba>>(`${this.url}tipoprueba/eliminar/${codigo}`);
  }

  ListadoPrioridad(): Observable<RespuestaCasosPrueba<Prioridad[]>> {
    return this.http.get<RespuestaCasosPrueba<Prioridad[]>>(`${this.url}prioridad/listado`);
  }

  ObtenerPrioridadPorCodigo(codigo: number): Observable<RespuestaCasosPrueba<Prioridad>> {
    return this.http.get<RespuestaCasosPrueba<Prioridad>>(`${this.url}prioridad/${codigo}`);
  }

  CrearPrioridad(datos: Prioridad): Observable<RespuestaCasosPrueba<Prioridad>> {
    return this.http.post<RespuestaCasosPrueba<Prioridad>>(`${this.url}prioridad/crear`, datos);
  }

  EditarPrioridad(codigo: number, datos: Partial<Prioridad>): Observable<RespuestaCasosPrueba<Prioridad>> {
    return this.http.put<RespuestaCasosPrueba<Prioridad>>(`${this.url}prioridad/editar/${codigo}`, datos);
  }

  EliminarPrioridad(codigo: number): Observable<RespuestaCasosPrueba<Prioridad>> {
    return this.http.delete<RespuestaCasosPrueba<Prioridad>>(`${this.url}prioridad/eliminar/${codigo}`);
  }

  ListadoEstadoCaso(): Observable<RespuestaCasosPrueba<EstadoCaso[]>> {
    return this.http.get<RespuestaCasosPrueba<EstadoCaso[]>>(`${this.url}estadocaso/listado`);
  }

  ObtenerEstadoCasoPorCodigo(codigo: number): Observable<RespuestaCasosPrueba<EstadoCaso>> {
    return this.http.get<RespuestaCasosPrueba<EstadoCaso>>(`${this.url}estadocaso/${codigo}`);
  }

  CrearEstadoCaso(datos: EstadoCaso): Observable<RespuestaCasosPrueba<EstadoCaso>> {
    return this.http.post<RespuestaCasosPrueba<EstadoCaso>>(`${this.url}estadocaso/crear`, datos);
  }

  EditarEstadoCaso(codigo: number, datos: Partial<EstadoCaso>): Observable<RespuestaCasosPrueba<EstadoCaso>> {
    return this.http.put<RespuestaCasosPrueba<EstadoCaso>>(`${this.url}estadocaso/editar/${codigo}`, datos);
  }

  EliminarEstadoCaso(codigo: number): Observable<RespuestaCasosPrueba<EstadoCaso>> {
    return this.http.delete<RespuestaCasosPrueba<EstadoCaso>>(`${this.url}estadocaso/eliminar/${codigo}`);
  }

  ListadoCarpeta(codigoEmpresa: number): Observable<RespuestaCasosPrueba<Carpeta[]>> {
    return this.http.get<RespuestaCasosPrueba<Carpeta[]>>(`${this.url}carpeta/listado`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  ObtenerCarpetaPorCodigo(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosPrueba<Carpeta>> {
    return this.http.get<RespuestaCasosPrueba<Carpeta>>(`${this.url}carpeta/${codigo}`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  CrearCarpeta(datos: Partial<Carpeta>, codigoEmpresa: number): Observable<RespuestaCasosPrueba<Carpeta>> {
    return this.http.post<RespuestaCasosPrueba<Carpeta>>(
      `${this.url}carpeta/crear`,
      this.datosCrearCarpeta(datos),
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EditarCarpeta(codigo: number, datos: Partial<Carpeta>, codigoEmpresa: number): Observable<RespuestaCasosPrueba<Carpeta>> {
    return this.http.put<RespuestaCasosPrueba<Carpeta>>(
      `${this.url}carpeta/editar/${codigo}`,
      this.sinCodigoEmpresa(datos),
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EliminarCarpeta(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosPrueba<Carpeta>> {
    return this.http.delete<RespuestaCasosPrueba<Carpeta>>(`${this.url}carpeta/eliminar/${codigo}`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  ListadoCasoPrueba(codigoEmpresa: number): Observable<RespuestaCasosPrueba<CasoPruebaListado[]>> {
    return this.http.get<RespuestaCasosPrueba<CasoPruebaListado[]>>(`${this.url}casoprueba/listado`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  ObtenerCasoPruebaPorCodigo(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosPrueba<CasoPruebaRespuesta>> {
    return this.http.get<RespuestaCasosPrueba<CasoPruebaRespuesta>>(`${this.url}casoprueba/${codigo}`, {
      params: this.parametrosEmpresa(codigoEmpresa),
    });
  }

  CrearCasoPrueba(datos: DatosCasoPrueba, codigoEmpresa: number): Observable<RespuestaCasosPrueba<CasoPrueba>> {
    return this.http.post<RespuestaCasosPrueba<CasoPrueba>>(
      `${this.url}casoprueba/crear`,
      this.sinDatosDeSesion(datos),
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EditarCasoPrueba(codigo: number, datos: DatosCasoPrueba, codigoEmpresa: number): Observable<RespuestaCasosPrueba<CasoPrueba>> {
    return this.http.put<RespuestaCasosPrueba<CasoPrueba>>(
      `${this.url}casoprueba/editar/${codigo}`,
      this.sinDatosDeSesion(datos),
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EliminarCasoPrueba(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosPrueba<CasoPrueba>> {
    return this.http.delete<RespuestaCasosPrueba<CasoPrueba>>(`${this.url}casoprueba/eliminar/${codigo}`, {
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

  private sinDatosDeSesion(
    datos: DatosCasoPrueba,
  ): Omit<DatosCasoPrueba, 'CodigoEmpresa' | 'CodigoUsuario' | 'CodigoCasoPrueba'> {
    const cuerpo = { ...datos };
    delete cuerpo.CodigoEmpresa;
    delete cuerpo.CodigoUsuario;
    delete cuerpo.CodigoCasoPrueba;
    return cuerpo;
  }
}
