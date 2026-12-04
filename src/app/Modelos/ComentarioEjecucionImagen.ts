export interface ComentarioEjecucionImagen {
  CodigoComentarioImagen?: number;
  CodigoComentario: number;
  CodigoUsuario: number;
  RutaImagen: string;
  NombreOriginal?: string | null;
  TipoContenido: string;
  TamanoBytes?: number | null;
  Estatus?: number;
  FechaCreacion?: Date;
  FechaUltimaModificacion?: Date;
}
