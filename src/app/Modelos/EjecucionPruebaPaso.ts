export interface EjecucionPruebaPaso {
  CodigoEjecucionPruebaPaso?: number;
  CodigoEjecucionPruebaDetalle: number;
  CodigoCasoPruebaPaso: number;
  CodigoResultadoEjecucion?: number | null;
  Orden: number;
  AccionRealizada?: string | null;
  ResultadoObtenido?: string | null;
  Comentario?: string | null;
  Estatus?: number;
}
