export interface Usuario {
  CodigoUsuario?: number;
  CodigoEmpresa?: number | null;
  CodigoRol?: number | null;
  NombreUsuario: string;
  NombreCompleto?: string | null;
  ApellidoCompleto?: string | null;
  ClaveHash: string;
  ClaveSalt: string;
  Correo?: string | null;
  Telefono?: string | null;
  Direccion?: string | null;
  SuperAdmin?: number | null;
  Estatus?: number;
  FechaCreacion?: Date;
}
