export interface ComentarioEjecucionDetalle {
  CodigoComentario?: number;
  CodigoEjecucionPruebaDetalle: number;
  CodigoUsuario: number;
  Texto: string;
  Estatus?: number;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
}
