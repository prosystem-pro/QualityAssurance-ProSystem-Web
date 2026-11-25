export interface EjecucionPruebaDetalle {
  CodigoEjecucionPruebaDetalle?: number;
  CodigoEjecucionPrueba: number;
  CodigoCasoPrueba: number;
  CodigoResultado: number;
  CodigoUsuario: number;
  Comentario?: string | null;
  ResultadoReal?: string | null;
  FechaEjecucion?: Date;
  TiempoEjecucionSegundos?: number | null;
  EnlaceDefecto?: string | null;
  Estatus?: number;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
}
