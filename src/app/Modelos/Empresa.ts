export interface Empresa {
  CodigoEmpresa?: number;
  CodigoTipoEmpresa?: number | null;
  NombreEmpresa: string;
  RazonSocial?: string | null;
  NIT?: string | null;
  NombrePropietario?: string | null;
  Correo?: string | null;
  Direccion: string;
  Telefono: string;
  Departamento?: string | null;
  Municipio?: string | null;
  ImagenUrl?: string | null;
  Eslogan?: string | null;
  Estatus?: number;
  FechaCreacion?: Date;
  CodigoExterno?: string | null;
}
