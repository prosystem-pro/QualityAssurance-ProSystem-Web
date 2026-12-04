export interface EjecucionPruebaDetalle {
  CodigoEjecucionPruebaDetalle?: number;
  CodigoEjecucionPrueba: number;
  CodigoCasoPrueba: number;
  CodigoResultadoEjecucion?: number | null;
  CodigoUsuario: number;
  ResultadoReal?: string | null;
  FechaEjecucion?: Date;
  TiempoEjecucionSegundos?: number | null;
  EnlaceDefecto?: string | null;
  Estatus?: number;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
}
