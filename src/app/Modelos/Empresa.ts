export interface Empresa {
  CodigoEmpresa?: number;
  CodigoTipoEmpresa?: number;
  NombreEmpresa?: string;
  RazonSocial?: string;
  NIT?: string;
  NombrePropietario?: string;
  Correo?: string;
  Direccion?: string;
  Telefono?: string;
  Departamento?: string;
  Municipio?: string;
  ImagenUrl?: string;
  Eslogan?: string;
  Estatus?: number | boolean;
  FechaCreacion?: Date;
  CodigoExterno?: string;
}
