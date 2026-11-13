import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Entorno } from '../../Entornos/Entorno';
import { Empresa } from '../../Modelos/Empresa';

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

@Injectable({
  providedIn: 'root',
})
export class DashboardServicio {
  private readonly url = Entorno.ApiUrl;

  constructor(private readonly http: HttpClient) {}

  ObtenerEmpresas(): Observable<RespuestaApi<EmpresaDashboard[]>> {
    return this.http.get<RespuestaApi<EmpresaDashboard[]>>(`${this.url}dashboard/empresas`);
  }
}
