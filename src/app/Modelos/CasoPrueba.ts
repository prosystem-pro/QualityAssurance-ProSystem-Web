export interface CasoPrueba {
  CodigoCasoPrueba?: number;
  CodigoEmpresa: number;
  CodigoCarpeta: number;
  CodigoPrioridad: number;
  CodigoTipoPrueba: number;
  CodigoEstadoCaso: number;
  CodigoUsuario: number;
  Titulo: string;
  Descripcion?: string | null;
  Precondiciones?: string | null;
  Pasos: string;
  ResultadoEsperado: string;
  Etiquetas?: string | null;
  Estatus?: number;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
}
