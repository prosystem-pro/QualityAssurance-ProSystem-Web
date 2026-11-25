export interface CasoPruebaPaso {
  CodigoCasoPruebaPaso?: number;
  CodigoCasoPrueba: number;
  Orden: number;
  Accion: string;
  ResultadoEsperado?: string | null;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
}
