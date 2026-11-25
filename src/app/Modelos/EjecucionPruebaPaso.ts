export interface EjecucionPruebaPaso {
  CodigoEjecucionPruebaPaso?: number;
  CodigoEjecucionPruebaDetalle: number;
  CodigoCasoPruebaPaso: number;
  Orden: number;
  AccionRealizada?: string | null;
  ResultadoObtenido?: string | null;
  CodigoResultado: number;
  Comentario?: string | null;
  Estatus?: number;
}
