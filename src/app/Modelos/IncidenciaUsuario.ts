export interface IncidenciaUsuario {
  CodigoIncidenciaUsuario?: number;
  CodigoIncidencia: number;
  CodigoUsuario: number;
  CodigoUsuarioAsignador?: number | null;
  FechaAsignacion?: Date;
  Estatus?: number;
}
