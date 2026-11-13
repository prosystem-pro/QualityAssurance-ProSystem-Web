export interface Usuario {
  CodigoUsuario?: number;
  CodigoEmpresa?: number;
  CodigoRol?: number;
  NombreUsuario?: string;
  ClaveHash?: string;
  ClaveSalt?: string;
  SuperAdmin?: number | boolean;
  Estatus?: number | boolean;
  FechaCreacion?: Date;
}
