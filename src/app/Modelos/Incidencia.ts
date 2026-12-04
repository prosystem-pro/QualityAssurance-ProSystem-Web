export interface Incidencia {
  CodigoIncidencia?: number;
  CodigoEjecucionPruebaDetalle: number;
  CodigoPrioridad: number;
  Titulo: string;
  Descripcion?: string | null;
  Estado?: number;
  Estatus?: number;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
  CodigoExterno?: string | null;
}
