import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { CasoPruebaPaso } from '../../Modelos/CasoPruebaPaso';
import { EjecucionPrueba } from '../../Modelos/EjecucionPrueba';
import { EjecucionPruebaDetalle } from '../../Modelos/EjecucionPruebaDetalle';
import { EjecucionPruebaPaso } from '../../Modelos/EjecucionPruebaPaso';
import { ResultadoEjecucion } from '../../Modelos/ResultadoEjecucion';
import { RespuestaCasosPrueba } from './CasosPruebaServicio';

export type EstadoEjecucion = 1 | 2;

export type ResultadoEjecucionInput = Pick<ResultadoEjecucion, 'Nombre' | 'Descripcion'> & {
  Estatus: 0 | 1;
};

export type EjecucionPruebaInput = Omit<
  Partial<EjecucionPrueba>,
  'CodigoEjecucionPrueba' | 'CodigoUsuario' | 'CodigoEmpresa' | 'CodigoExterno' | 'Estatus'
  | 'FechaCreacion' | 'FechaUltimaModificacion'
> & {
  NombreEjecucionPrueba: string;
  CodigoEstadoEjecucion?: EstadoEjecucion;
};

export type PasoEjecucionInput = Pick<
  EjecucionPruebaPaso,
  'CodigoCasoPruebaPaso' | 'Orden' | 'CodigoResultado'
> & Partial<Pick<EjecucionPruebaPaso, 'AccionRealizada' | 'ResultadoObtenido' | 'Comentario'>>;

export type DetalleEjecucionInput = Omit<
  Partial<EjecucionPruebaDetalle>,
  'CodigoEjecucionPruebaDetalle' | 'CodigoEjecucionPrueba' | 'CodigoUsuario' | 'Estatus'
> & {
  CodigoCasoPrueba: number;
  Pasos?: PasoEjecucionInput[];
};

export interface DetallesMultiplesInput {
  CodigosCarpeta?: number[];
  CodigosCasoPrueba?: number[];
  IncluirSubcarpetas?: boolean;
  CodigoResultado?: number;
}

export interface DetallesMultiplesRespuesta {
  TotalCreados: number;
  TotalOmitidos: number;
  CodigosCasoOmitidos: number[];
  Creados: DetalleEjecucionRespuesta[];
}

export interface CarpetaRelacionada {
  CodigoCarpeta: number;
  NombreCarpeta: string;
  CodigoCarpetaPadre?: number | null;
  CodigoExterno?: string | null;
}

export interface CasoPruebaRelacionada {
  CodigoCasoPrueba?: number;
  CodigoExterno?: string;
  Titulo?: string;
  CodigoCarpeta?: number | null;
  Carpeta?: CarpetaRelacionada | null;
  Pasos?: CasoPruebaPaso[];
}

export interface ResultadoRelacionado {
  CodigoResultado?: number;
  Nombre?: string;
}

export type PasoEjecucionRespuesta = EjecucionPruebaPaso & {
  PasoOriginal?: CasoPruebaPaso;
  Resultado?: ResultadoRelacionado;
};

export type DetalleEjecucionRespuesta = EjecucionPruebaDetalle & {
  CasoPrueba?: CasoPruebaRelacionada;
  Resultado?: ResultadoRelacionado;
  NombreUsuario?: string | null;
  Pasos?: PasoEjecucionRespuesta[];
};

export type EjecucionPruebaRespuesta = EjecucionPrueba & {
  NombreUsuario?: string | null;
  Detalles?: DetalleEjecucionRespuesta[];
};

@Injectable({ providedIn: 'root' })
export class EjecucionesPruebaServicio {
  private readonly url = Entorno.ApiUrl;

  constructor(private readonly http: HttpClient) {}

  Listado(codigoEmpresa: number): Observable<RespuestaCasosPrueba<EjecucionPruebaRespuesta[]>> {
    return this.http.get<RespuestaCasosPrueba<EjecucionPruebaRespuesta[]>>(
      `${this.url}ejecucionprueba/listado`,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  Obtener(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosPrueba<EjecucionPruebaRespuesta>> {
    return this.http.get<RespuestaCasosPrueba<EjecucionPruebaRespuesta>>(
      `${this.url}ejecucionprueba/${codigo}`,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  Crear(datos: EjecucionPruebaInput, codigoEmpresa: number): Observable<RespuestaCasosPrueba<EjecucionPruebaRespuesta>> {
    return this.http.post<RespuestaCasosPrueba<EjecucionPruebaRespuesta>>(
      `${this.url}ejecucionprueba/crear`,
      datos,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  Editar(
    codigo: number,
    datos: Partial<EjecucionPruebaInput>,
    codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<EjecucionPruebaRespuesta>> {
    return this.http.put<RespuestaCasosPrueba<EjecucionPruebaRespuesta>>(
      `${this.url}ejecucionprueba/editar/${codigo}`,
      datos,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  Eliminar(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosPrueba<EjecucionPruebaRespuesta>> {
    return this.http.delete<RespuestaCasosPrueba<EjecucionPruebaRespuesta>>(
      `${this.url}ejecucionprueba/eliminar/${codigo}`,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  ListadoResultados(codigoEmpresa: number): Observable<RespuestaCasosPrueba<ResultadoEjecucion[]>> {
    return this.http.get<RespuestaCasosPrueba<ResultadoEjecucion[]>>(
      `${this.url}resultadoejecucion/listado`,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  ObtenerResultado(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosPrueba<ResultadoEjecucion>> {
    return this.http.get<RespuestaCasosPrueba<ResultadoEjecucion>>(
      `${this.url}resultadoejecucion/${codigo}`,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  CrearResultado(datos: ResultadoEjecucionInput, codigoEmpresa: number): Observable<RespuestaCasosPrueba<ResultadoEjecucion>> {
    return this.http.post<RespuestaCasosPrueba<ResultadoEjecucion>>(
      `${this.url}resultadoejecucion/crear`, datos,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EditarResultado(codigo: number, datos: Partial<ResultadoEjecucionInput>, codigoEmpresa: number): Observable<RespuestaCasosPrueba<ResultadoEjecucion>> {
    return this.http.put<RespuestaCasosPrueba<ResultadoEjecucion>>(
      `${this.url}resultadoejecucion/editar/${codigo}`, datos,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EliminarResultado(codigo: number, codigoEmpresa: number): Observable<RespuestaCasosPrueba<ResultadoEjecucion>> {
    return this.http.delete<RespuestaCasosPrueba<ResultadoEjecucion>>(
      `${this.url}resultadoejecucion/eliminar/${codigo}`,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  AgregarDetalle(
    codigoEjecucion: number,
    datos: DetalleEjecucionInput,
    codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>> {
    return this.http.post<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>(
      `${this.url}ejecucionprueba/${codigoEjecucion}/detalles/crear`,
      datos,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  AgregarDetallesMultiples(
    codigoEjecucion: number,
    datos: DetallesMultiplesInput,
    codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<DetallesMultiplesRespuesta>> {
    return this.http.post<RespuestaCasosPrueba<DetallesMultiplesRespuesta>>(
      `${this.url}ejecucionprueba/${codigoEjecucion}/detalles/crear-multiple`,
      datos,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EditarDetalle(
    codigoEjecucion: number,
    codigoDetalle: number,
    datos: Partial<DetalleEjecucionInput>,
    codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>> {
    return this.http.put<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>(
      `${this.url}ejecucionprueba/${codigoEjecucion}/detalles/${codigoDetalle}`,
      datos,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EliminarDetalle(
    codigoEjecucion: number,
    codigoDetalle: number,
    codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>> {
    return this.http.delete<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>(
      `${this.url}ejecucionprueba/${codigoEjecucion}/detalles/${codigoDetalle}`,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  private parametrosEmpresa(codigoEmpresa: number): HttpParams {
    return new HttpParams().set('CodigoEmpresa', codigoEmpresa);
  }

}
