import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { CasoPruebaPaso } from '../../Modelos/CasoPruebaPaso';
import { ComentarioEjecucionDetalle } from '../../Modelos/ComentarioEjecucionDetalle';
import { EjecucionPrueba } from '../../Modelos/EjecucionPrueba';
import { EjecucionPruebaDetalle } from '../../Modelos/EjecucionPruebaDetalle';
import { EjecucionPruebaPaso } from '../../Modelos/EjecucionPruebaPaso';
import { ResultadoEjecucion } from '../../Modelos/ResultadoEjecucion';
import { RespuestaCasosPrueba } from './CasosPruebaServicio';
import { OMITIR_SPINNER } from '../Compartidos/Spinner-Global-Interceptor';
import { esConteo, esPorcentaje } from '../Compartidos/validar-estadisticas';

export type EstadoEjecucion = 1 | 2;

export type ResultadoEjecucionInput = Pick<ResultadoEjecucion, 'Nombre'> &
  Partial<Pick<ResultadoEjecucion, 'Descripcion'>> & {
    Estatus?: 0 | 1;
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
  'CodigoCasoPruebaPaso' | 'Orden' | 'CodigoResultadoEjecucion'
> & Partial<Pick<EjecucionPruebaPaso, 'AccionRealizada' | 'ResultadoObtenido' | 'Comentario'>>;

export type DetalleEjecucionInput = Omit<
  Partial<EjecucionPruebaDetalle>,
  'CodigoEjecucionPruebaDetalle' | 'CodigoEjecucionPrueba' | 'CodigoUsuario' | 'Estatus'
> & {
  CodigoCasoPrueba: number;
  Pasos?: PasoEjecucionInput[];
  Comentarios?: string[];
};

export interface DetallesMultiplesInput {
  CodigosCarpeta?: number[];
  CodigosCasoPrueba?: number[];
  IncluirSubcarpetas?: boolean;
  CodigoResultadoEjecucion?: number;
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
  CodigoResultadoEjecucion?: number;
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
  Comentarios?: ComentarioEjecucionDetalleRespuesta[];
};

export type ComentarioEjecucionDetalleRespuesta = ComentarioEjecucionDetalle & {
  NombreUsuario?: string | null;
  Imagenes?: ImagenComentarioRespuesta[];
};

export interface ImagenComentarioRespuesta {
  CodigoComentarioImagen: number;
  NombreOriginal: string | null;
  TipoContenido: string;
  TamanoBytes: number | null;
  FechaCreacion?: string | Date;
}

export type EjecucionPruebaRespuesta = EjecucionPrueba & {
  NombreUsuario?: string | null;
  Detalles?: DetalleEjecucionRespuesta[];
};

export interface IncidenciaEnEjecucion {
  CodigoIncidencia: number;
  CodigoExterno: string | null;
  Titulo: string;
  Estado: number;
  NombreEstado: string | null;
  TieneCambiosPendientes: boolean;
  UltimoEventoPendiente: number | null;
  UsuariosAsignados: { CodigoUsuario: number; NombreUsuario: string }[];
}

export interface IncidenciasPorDetalle {
  CodigoEjecucionPruebaDetalle: number;
  Incidencias: IncidenciaEnEjecucion[];
}

export interface LecturaIncidencia {
  CodigoIncidencia: number;
  UltimoEventoLeido: number;
}

export interface CategoriaEstadisticaEjecucion {
  CodigoResultadoEjecucion: number | null;
  Nombre: string;
  Estatus?: number;
  CantidadCasos: number;
  Porcentaje: number;
  CasosCompletados?: number;
}

export interface EstadisticasEjecucion {
  CodigoEjecucionPrueba: number;
  EstadoEjecucion: { CodigoEstadoEjecucion: number; Nombre: string | null };
  TotalCasos: number;
  CasosCompletados: number;
  PorcentajeCompletado: number;
  CriterioCompletado: string;
  ResultadosNoCompletados: { CodigoResultadoEjecucion: number; Nombre: string }[];
  Resultados: CategoriaEstadisticaEjecucion[];
  SinResultadoRegistrado: CategoriaEstadisticaEjecucion;
  Incidencias: {
    Autorizado: boolean;
    Motivo?: string;
    Total: number | null;
    PorEstado: { Codigo: number; Nombre: string; Cantidad: number }[] | null;
  };
}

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

  Estadisticas(codigo: number, codigoEmpresa: number): Observable<EstadisticasEjecucion> {
    return this.http.get<RespuestaCasosPrueba<EstadisticasEjecucion>>(
      `${this.url}ejecucionprueba/${codigo}/estadisticas`,
      { params: this.parametrosEmpresa(codigoEmpresa), context: new HttpContext().set(OMITIR_SPINNER, true) },
    ).pipe(map((respuesta) => {
      const datos = respuesta?.data;
      const categoriaValida = (categoria: CategoriaEstadisticaEjecucion) =>
        categoria && typeof categoria.Nombre === 'string' &&
        (categoria.CodigoResultadoEjecucion === null || esConteo(categoria.CodigoResultadoEjecucion)) &&
        esConteo(categoria.CantidadCasos) && esPorcentaje(categoria.Porcentaje);
      if (respuesta?.success !== true || !datos || datos.CodigoEjecucionPrueba !== codigo ||
          !esConteo(datos.TotalCasos) || !esConteo(datos.CasosCompletados) ||
          datos.CasosCompletados > datos.TotalCasos || !esPorcentaje(datos.PorcentajeCompletado) ||
          typeof datos.CriterioCompletado !== 'string' || !Array.isArray(datos.Resultados) ||
          !datos.Resultados.every(categoriaValida) || !categoriaValida(datos.SinResultadoRegistrado) ||
          datos.SinResultadoRegistrado.CodigoResultadoEjecucion !== null ||
          datos.Resultados.reduce((total, resultado) => total + resultado.CantidadCasos, datos.SinResultadoRegistrado.CantidadCasos) !== datos.TotalCasos ||
          !datos.Incidencias || typeof datos.Incidencias.Autorizado !== 'boolean' ||
          (datos.Incidencias.Autorizado && (!esConteo(datos.Incidencias.Total) ||
            !Array.isArray(datos.Incidencias.PorEstado) || datos.Incidencias.PorEstado.some((estado) =>
              !estado || typeof estado.Nombre !== 'string' || !esConteo(estado.Cantidad)))) ||
          (!datos.Incidencias.Autorizado && typeof datos.Incidencias.Motivo !== 'string')) {
        throw new Error('La respuesta de estadísticas de la ejecución no es válida.');
      }
      return datos;
    }));
  }

  ListadoIncidencias(codigo: number, codigoEmpresa: number): Observable<IncidenciasPorDetalle[]> {
    return this.http.get<RespuestaCasosPrueba<IncidenciasPorDetalle[]>>(
      `${this.url}ejecucionprueba/${codigo}/incidencias`,
      { params: this.parametrosEmpresa(codigoEmpresa), context: new HttpContext().set(OMITIR_SPINNER, true) },
    ).pipe(map((respuesta) => {
      if (!respuesta || respuesta.success !== true || !Array.isArray(respuesta.data) ||
        respuesta.data.some((grupo) => !grupo || !Array.isArray(grupo.Incidencias) ||
          grupo.Incidencias.some((incidencia) => !incidencia || !Array.isArray(incidencia.UsuariosAsignados) ||
            incidencia.UsuariosAsignados.some((usuario) => !usuario ||
              !Number.isInteger(usuario.CodigoUsuario) || usuario.CodigoUsuario <= 0 ||
              typeof usuario.NombreUsuario !== 'string')))) {
        throw new Error('La respuesta de incidencias de la ejecución no es válida.');
      }
      return respuesta.data;
    }));
  }

  MarcarIncidenciaLeida(
    codigo: number, incidencia: number, hastaEvento: number, codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<LecturaIncidencia>> {
    return this.http.put<RespuestaCasosPrueba<LecturaIncidencia>>(
      `${this.url}ejecucionprueba/${codigo}/incidencias/${incidencia}/leido`,
      { HastaEvento: hastaEvento },
      { params: this.parametrosEmpresa(codigoEmpresa), context: new HttpContext().set(OMITIR_SPINNER, true) },
    ).pipe(map((respuesta) => {
      if (!respuesta || respuesta.success !== true || respuesta.data?.CodigoIncidencia !== incidencia ||
        !Number.isInteger(respuesta.data.UltimoEventoLeido)) {
        throw new Error('La respuesta de lectura de la incidencia no es válida.');
      }
      return respuesta;
    }));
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

  AgregarComentario(
    codigoEjecucion: number,
    codigoDetalle: number,
    texto: string,
    codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>> {
    return this.http.post<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>(
      `${this.url}ejecucionprueba/${codigoEjecucion}/detalles/${codigoDetalle}/comentarios`,
      { Texto: texto },
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EditarComentario(
    codigoEjecucion: number,
    codigoDetalle: number,
    codigoComentario: number,
    texto: string,
    codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>> {
    return this.http.put<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>(
      `${this.url}ejecucionprueba/${codigoEjecucion}/detalles/${codigoDetalle}/comentarios/${codigoComentario}`,
      { Texto: texto },
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  EliminarComentario(
    codigoEjecucion: number,
    codigoDetalle: number,
    codigoComentario: number,
    codigoEmpresa: number,
  ): Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>> {
    return this.http.delete<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>(
      `${this.url}ejecucionprueba/${codigoEjecucion}/detalles/${codigoDetalle}/comentarios/${codigoComentario}`,
      { params: this.parametrosEmpresa(codigoEmpresa) },
    );
  }

  SubirImagenComentario(
    ejecucion: number, detalle: number, comentario: number, imagen: File, empresa: number,
  ): Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>> {
    const datos = new FormData();
    datos.append('Imagen', imagen);
    return this.http.post<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>(
      `${this.url}ejecucionprueba/${ejecucion}/detalles/${detalle}/comentarios/${comentario}/imagenes`,
      datos, { params: this.parametrosEmpresa(empresa) },
    );
  }

  ObtenerImagenComentario(
    ejecucion: number, detalle: number, comentario: number, imagen: number, empresa: number,
  ): Observable<Blob> {
    return this.http.get(
      `${this.url}ejecucionprueba/${ejecucion}/detalles/${detalle}/comentarios/${comentario}/imagenes/${imagen}`,
      { params: this.parametrosEmpresa(empresa), responseType: 'blob', context: new HttpContext().set(OMITIR_SPINNER, true) },
    );
  }

  EliminarImagenComentario(
    ejecucion: number, detalle: number, comentario: number, imagen: number, empresa: number,
  ): Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>> {
    return this.http.delete<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>(
      `${this.url}ejecucionprueba/${ejecucion}/detalles/${detalle}/comentarios/${comentario}/imagenes/${imagen}`,
      { params: this.parametrosEmpresa(empresa) },
    );
  }

  private parametrosEmpresa(codigoEmpresa: number): HttpParams {
    return new HttpParams().set('CodigoEmpresa', codigoEmpresa);
  }

}
