import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { Empresa } from '../../Modelos/Empresa';
import { OMITIR_SPINNER } from '../Compartidos/Spinner-Global-Interceptor';
import { esConteo } from '../Compartidos/validar-estadisticas';

export interface EmpresaDashboard extends Empresa {
  CodigoTipoEmpresa?: number;
  CodigoExterno?: string;
  EsEmpresaPrincipal: boolean;
  TipoEmpresa_CodigoTipoEmpresa?: {
    CodigoTipoEmpresa?: number;
    NombreTipoEmpresa?: string;
  };
}

interface RespuestaApi<T> {
  success: boolean;
  tipo: string;
  message: string;
  data: T;
}

export interface ResultadoDashboard {
  CodigoResultadoEjecucion: number | null;
  Nombre: string;
  Estatus?: number;
  ResultadosRegistrados: number;
  CasosDistintos: number;
}

export interface EstadisticasDashboard {
  CodigoEmpresa: number;
  Casos: { Autorizado: boolean; Motivo?: string; Total: number | null };
  Ejecuciones: {
    Autorizado: boolean; Motivo?: string; Total: number | null;
    EnProgreso: number | null; Finalizadas: number | null;
    OtrosEstados: { CodigoEstadoEjecucion: number; Cantidad: number }[] | null;
  };
  ResultadosEjecucion: {
    Autorizado: boolean; Motivo?: string; ResultadosRegistrados: number | null;
    CasosDistintosConResultados: number | null; PorResultado: ResultadoDashboard[] | null;
    SinResultadoRegistrado: ResultadoDashboard | null;
  };
  Incidencias: {
    Autorizado: boolean; Motivo?: string; Total: number | null;
    PorEstado: { Codigo: number; Nombre: string; Cantidad: number }[] | null;
    PorPrioridad: { CodigoPrioridad: number; Nombre: string; Estatus: number; Cantidad: number }[] | null;
  };
}

@Injectable({
  providedIn: 'root',
})
export class DashboardServicio {
  private readonly url = Entorno.ApiUrl;

  constructor(private readonly http: HttpClient) {}

  ObtenerEmpresas(): Observable<RespuestaApi<EmpresaDashboard[]>> {
    return this.http.get<RespuestaApi<EmpresaDashboard[]>>(`${this.url}dashboard/empresas`);
  }

  Estadisticas(codigoEmpresa: number): Observable<EstadisticasDashboard> {
    return this.http.get<RespuestaApi<EstadisticasDashboard>>(`${this.url}dashboard/estadisticas`, {
      params: new HttpParams().set('CodigoEmpresa', codigoEmpresa),
      context: new HttpContext().set(OMITIR_SPINNER, true),
    }).pipe(map((respuesta) => {
      const datos = respuesta?.data;
      const resultadoValido = (resultado: ResultadoDashboard | null | undefined) => resultado &&
        (resultado.CodigoResultadoEjecucion === null || esConteo(resultado.CodigoResultadoEjecucion)) &&
        typeof resultado.Nombre === 'string' && esConteo(resultado.ResultadosRegistrados) &&
        esConteo(resultado.CasosDistintos);
      if (respuesta?.success !== true || !datos || datos.CodigoEmpresa !== codigoEmpresa ||
          !datos.Casos || !datos.Ejecuciones || !datos.ResultadosEjecucion || !datos.Incidencias ||
          [datos.Casos, datos.Ejecuciones, datos.ResultadosEjecucion, datos.Incidencias]
            .some((seccion) => typeof seccion.Autorizado !== 'boolean' ||
              (!seccion.Autorizado && typeof seccion.Motivo !== 'string')) ||
          (datos.Casos.Autorizado && !esConteo(datos.Casos.Total)) ||
          (datos.Ejecuciones.Autorizado && (!esConteo(datos.Ejecuciones.Total) ||
            !esConteo(datos.Ejecuciones.EnProgreso) || !esConteo(datos.Ejecuciones.Finalizadas) ||
            !Array.isArray(datos.Ejecuciones.OtrosEstados) ||
            datos.Ejecuciones.OtrosEstados.some((estado) => !estado || !esConteo(estado.CodigoEstadoEjecucion) || !esConteo(estado.Cantidad)))) ||
          (datos.ResultadosEjecucion.Autorizado &&
            (!esConteo(datos.ResultadosEjecucion.ResultadosRegistrados) || !esConteo(datos.ResultadosEjecucion.CasosDistintosConResultados) ||
              !Array.isArray(datos.ResultadosEjecucion.PorResultado) || !datos.ResultadosEjecucion.PorResultado.every(resultadoValido) ||
              !resultadoValido(datos.ResultadosEjecucion.SinResultadoRegistrado) ||
              datos.ResultadosEjecucion.SinResultadoRegistrado?.CodigoResultadoEjecucion !== null ||
              datos.ResultadosEjecucion.PorResultado.reduce((total, resultado) => total + resultado.ResultadosRegistrados, 0) !==
                datos.ResultadosEjecucion.ResultadosRegistrados)) ||
          (datos.Incidencias.Autorizado &&
            (!esConteo(datos.Incidencias.Total) || !Array.isArray(datos.Incidencias.PorEstado) ||
              datos.Incidencias.PorEstado.some((estado) => !estado || !esConteo(estado.Codigo) ||
                typeof estado.Nombre !== 'string' || !esConteo(estado.Cantidad)) ||
              !Array.isArray(datos.Incidencias.PorPrioridad) ||
              datos.Incidencias.PorPrioridad.some((prioridad) => !prioridad || !esConteo(prioridad.CodigoPrioridad) ||
                typeof prioridad.Nombre !== 'string' || !esConteo(prioridad.Cantidad))))) {
        throw new Error('La respuesta de estadísticas del dashboard no es válida.');
      }
      return datos;
    }));
  }
}
