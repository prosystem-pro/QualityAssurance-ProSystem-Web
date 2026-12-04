import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { Prioridad } from '../../Modelos/Prioridad';
import { ImagenComentarioRespuesta } from './EjecucionesPruebaServicio';
import { OMITIR_SPINNER } from '../Compartidos/Spinner-Global-Interceptor';

export interface UsuarioIncidencia {
  CodigoUsuario: number;
  NombreUsuario: string;
  NombreCompleto: string | null;
  ApellidoCompleto: string | null;
}

export interface PrioridadIncidencia {
  CodigoPrioridad: number;
  NombrePrioridad: string;
}

export interface CasoIncidencia {
  CodigoCasoPrueba: number;
  CodigoExterno: string;
  Titulo: string;
  Carpeta: { NombreCarpeta: string; CodigoExterno: string | null } | null;
  Precondiciones?: string | null;
  PasosOriginales?: PasoOriginalIncidencia[];
}

export interface PasoOriginalIncidencia {
  CodigoCasoPruebaPaso: number;
  Orden: number;
  Accion: string;
  ResultadoEsperado: string | null;
}

export interface PasoEjecucionIncidencia {
  CodigoEjecucionPruebaPaso: number;
  CodigoCasoPruebaPaso: number;
  Orden: number;
  CodigoResultadoEjecucion: number | null;
  Resultado: { CodigoResultadoEjecucion: number; Nombre: string } | null;
  AccionRealizada: string | null;
  ResultadoObtenido: string | null;
  Comentario: string | null;
}

export interface EjecucionIncidencia {
  CodigoEjecucionPrueba: number;
  CodigoExterno: string;
  NombreEjecucionPrueba: string;
}

export interface ComentarioEvidencia {
  CodigoComentario: number;
  Texto: string;
  NombreUsuario: string | null;
  FechaCreacion: string;
  Imagenes: ImagenComentarioRespuesta[];
}

export interface IncidenciaRespuesta {
  CodigoIncidencia: number;
  CodigoExterno: string;
  Titulo: string;
  Descripcion: string | null;
  Estado: number;
  NombreEstado: string;
  FechaCreacion: string;
  Prioridad: PrioridadIncidencia | null;
  CasoPrueba: CasoIncidencia | null;
  Ejecucion: EjecucionIncidencia | null;
  Detalle: {
    CodigoEjecucionPruebaDetalle: number;
    ResultadoReal: string | null;
    FechaEjecucion: string | null;
    EnlaceDefecto: string | null;
    Resultado: { Nombre: string } | null;
    UsuarioCua: UsuarioIncidencia | null;
    PasosEjecucion?: PasoEjecucionIncidencia[];
  } | null;
  UsuariosAsignados: { Usuario: UsuarioIncidencia | null; FechaAsignacion: string }[];
  Evidencias?: { EnlaceDefecto: string | null; Comentarios: ComentarioEvidencia[] };
}

export interface HistorialIncidencia {
  CasoPrueba: CasoIncidencia | null;
  Ejecuciones: {
    CodigoEjecucionPruebaDetalle: number;
    FechaEjecucion: string | null;
    ResultadoReal: string | null;
    Ejecucion: EjecucionIncidencia | null;
    Resultado: { Nombre: string } | null;
    Incidencias: Pick<IncidenciaRespuesta, 'CodigoIncidencia' | 'CodigoExterno' | 'Titulo' | 'Estado' | 'NombreEstado'>[];
  }[];
}

export interface FiltrosIncidencia {
  Estado?: string;
  CodigoPrioridad?: number | null;
  FechaDesde?: string;
  FechaHasta?: string;
}

export interface CrearIncidencia {
  CodigoEjecucionPruebaDetalle: number;
  CodigoPrioridad: number;
  Titulo: string;
  Descripcion?: string;
  CodigoUsuarios?: number[];
}

type Respuesta<T> =
  | { success: boolean; message: string; data: T }
  | { ok: boolean; mensaje: string; datos: T };

@Injectable({ providedIn: 'root' })
export class IncidenciasServicio {
  private readonly url = `${Entorno.ApiUrl}incidencia`;

  constructor(private readonly http: HttpClient) {}

  Listado(empresa: number, misAsignadas: boolean, filtros: FiltrosIncidencia): Observable<IncidenciaRespuesta[]> {
    let params = this.parametros(empresa);
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== null && valor !== undefined && valor !== '') params = params.set(clave, String(valor));
    }
    return this.obtenerLista(this.http.get<Respuesta<IncidenciaRespuesta[]>>(
      `${this.url}/${misAsignadas ? 'mis-asignadas' : 'listado'}`, { params },
    ));
  }

  ListadoPrioridad(): Observable<Prioridad[]> {
    return this.obtenerLista(this.http.get<Respuesta<Prioridad[]>>(`${this.url}/prioridades`));
  }

  Desarrolladores(empresa: number): Observable<UsuarioIncidencia[]> {
    return this.obtenerLista(this.http.get<Respuesta<UsuarioIncidencia[]>>(
      `${this.url}/desarrolladores`, { params: this.parametros(empresa) },
    ));
  }

  Obtener(codigo: number, empresa: number): Observable<IncidenciaRespuesta> {
    return this.obtenerDatos(this.http.get<Respuesta<IncidenciaRespuesta>>(
      `${this.url}/${codigo}`, { params: this.parametros(empresa) },
    ));
  }

  ObtenerImagenComentario(codigo: number, comentario: number, imagen: number, empresa: number): Observable<Blob> {
    return this.http.get(
      `${this.url}/${codigo}/comentarios/${comentario}/imagenes/${imagen}`,
      { params: this.parametros(empresa), responseType: 'blob', context: new HttpContext().set(OMITIR_SPINNER, true) },
    );
  }

  Historial(codigo: number, empresa: number): Observable<HistorialIncidencia> {
    return this.obtenerDatos(this.http.get<Respuesta<HistorialIncidencia>>(
      `${this.url}/${codigo}/historial-caso`, { params: this.parametros(empresa) },
    ));
  }

  Crear(datos: CrearIncidencia, empresa: number): Observable<IncidenciaRespuesta> {
    return this.obtenerDatos(this.http.post<Respuesta<IncidenciaRespuesta>>(
      `${this.url}/crear`, datos, { params: this.parametros(empresa) },
    ));
  }

  Editar(codigo: number, datos: Partial<Pick<CrearIncidencia, 'Titulo' | 'Descripcion' | 'CodigoPrioridad'>>, empresa: number): Observable<IncidenciaRespuesta> {
    return this.obtenerDatos(this.http.put<Respuesta<IncidenciaRespuesta>>(
      `${this.url}/editar/${codigo}`, datos, { params: this.parametros(empresa) },
    ));
  }

  CambiarEstado(codigo: number, estado: number, empresa: number): Observable<IncidenciaRespuesta> {
    return this.obtenerDatos(this.http.put<Respuesta<IncidenciaRespuesta>>(
      `${this.url}/${codigo}/estado`, { Estado: estado }, { params: this.parametros(empresa) },
    ));
  }

  Asignar(codigo: number, usuarios: number[], empresa: number): Observable<IncidenciaRespuesta> {
    return this.obtenerDatos(this.http.post<Respuesta<IncidenciaRespuesta>>(
      `${this.url}/${codigo}/asignaciones`, { CodigoUsuarios: usuarios }, { params: this.parametros(empresa) },
    ));
  }

  Retirar(codigo: number, usuario: number, empresa: number): Observable<IncidenciaRespuesta> {
    return this.obtenerDatos(this.http.delete<Respuesta<IncidenciaRespuesta>>(
      `${this.url}/${codigo}/asignaciones/${usuario}`, { params: this.parametros(empresa) },
    ));
  }

  private parametros(empresa: number): HttpParams {
    return new HttpParams().set('CodigoEmpresa', empresa);
  }

  private obtenerDatos<T>(solicitud: Observable<Respuesta<T>>): Observable<T> {
    return solicitud.pipe(map((respuesta) => {
      if (respuesta && 'success' in respuesta && respuesta.success === true && respuesta.data !== undefined) {
        return respuesta.data;
      }
      if (respuesta && 'ok' in respuesta && respuesta.ok === true && respuesta.datos !== undefined) {
        return respuesta.datos;
      }
      if (respuesta && 'message' in respuesta && typeof respuesta.message === 'string') {
        throw new Error(respuesta.message);
      }
      if (respuesta && 'mensaje' in respuesta && typeof respuesta.mensaje === 'string') {
        throw new Error(respuesta.mensaje);
      }
      throw new Error('La respuesta de incidencias no contiene los datos esperados.');
    }));
  }

  private obtenerLista<T>(solicitud: Observable<Respuesta<T[]>>): Observable<T[]> {
    return this.obtenerDatos(solicitud).pipe(map((datos) => {
      if (!Array.isArray(datos)) throw new Error('El servidor no devolvió una lista válida.');
      return datos;
    }));
  }
}
