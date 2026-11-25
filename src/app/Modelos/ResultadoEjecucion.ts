export interface ResultadoEjecucion {
  CodigoResultado?: number;
  Nombre: string;
  Descripcion?: string | null;
  Estatus?: number;
  FechaCreacion?: Date;
}
