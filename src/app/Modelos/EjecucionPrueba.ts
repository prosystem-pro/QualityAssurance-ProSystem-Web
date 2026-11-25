export interface EjecucionPrueba {
  CodigoEjecucionPrueba?: number;
  CodigoEmpresa: number;
  CodigoUsuario: number;
  NombreEjecucionPrueba: string;
  Descripcion?: string | null;
  CodigoEstadoEjecucion?: number;
  ObservacionesGenerales?: string | null;
  Estatus?: number;
  FechaEjecucion?: Date | null;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
  CodigoExterno?: string | null;
}
