export interface Pagos {
  CodigoPagos?: number;
  CodigoEmpresa: number;
  FechaDeposito: Date;
  FechaVencimientoPago: Date;
  FechaRegistro?: Date;
  Monto?: number | null;
  NumeroBoleta?: string | null;
  UrlComprobante?: string | null;
  Observaciones?: string | null;
  Estatus?: number;
  FechaCreacion?: Date;
}
