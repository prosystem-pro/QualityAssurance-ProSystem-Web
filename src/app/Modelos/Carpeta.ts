export interface Carpeta {
  CodigoCarpeta?: number;
  CodigoEmpresa: number;
  NombreCarpeta: string;
  CodigoCarpetaPadre?: number | null;
  Descripcion?: string | null;
  Orden?: number;
  CodigoExterno: string;
  Estatus?: number;
  FechaCreacion?: Date;
}
