export interface Carpeta {
  CodigoCarpeta?: number;
  CodigoEmpresa: number;
  NombreCarpeta: string;
  CodigoCarpetaPadre?: number | null;
  Descripcion?: string | null;
  Orden?: number;
  Estatus?: number;
  FechaCreacion?: Date;
}
