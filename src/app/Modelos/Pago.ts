export interface Pago {
  CodigoPago?: number;
  FechaDeposito?: Date | null;
  FechaVencimientoPago?: Date | null;
  FechaRegistro?: Date;
  Monto?: number | null;
  NumeroBoleta?: string | null;
  UrlComprobante?: string | null;
  Observaciones?: string | null;
  Estatus?: number;
}
