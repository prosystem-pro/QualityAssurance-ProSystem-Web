export interface IncidenciaEvento {
  CodigoEvento?: number;
  CodigoIncidencia: number;
  EstadoAnterior?: number | null;
  EstadoNuevo: number;
  CodigoUsuario: number;
  FechaCreacion?: Date;
}
