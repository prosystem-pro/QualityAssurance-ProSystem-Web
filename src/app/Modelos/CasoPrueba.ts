export interface CasoPrueba {
  CodigoCasoPrueba?: number;
  CodigoEmpresa: number;
  CodigoCarpeta: number;
  CodigoPrioridad: number;
  CodigoTipoPrueba: number;
  CodigoEstadoCaso: number;
  CodigoUsuario: number;
  Etiquetas?: string | null;
  Titulo: string;
  Descripcion?: string | null;
  Precondiciones?: string | null;
  TipoPlantilla?: number;
  EsAutomatizado?: boolean;
  TiempoEstimadoMinutos?: number | null;
  EscenarioBdd?: string | null;
  CodigoExterno: string;
  Estatus?: number;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
}
