export interface Usuario {
  CodigoUsuario?: number;
  CodigoRol?: number | null;
  NombreUsuario: string;
  NombreCompleto?: string | null;
  ApellidoCompleto?: string | null;
  ClaveHash: string;
  ClaveSalt: string;
  Correo?: string | null;
  Telefono?: string | null;
  Direccion?: string | null;
  TemaOscuro?: boolean;
  SuperAdmin?: number | null;
  Estatus?: number;
  FechaCreacion?: Date;
}
