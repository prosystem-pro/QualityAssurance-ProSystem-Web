import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, OnDestroy, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { Prioridad } from '../../Modelos/Prioridad';
import { EjecucionesPruebaServicio } from '../../Servicios/Api/EjecucionesPruebaServicio';
import {
  CrearIncidencia, FiltrosIncidencia, HistorialIncidencia, IncidenciaRespuesta,
  IncidenciasServicio, UsuarioIncidencia,
} from '../../Servicios/Api/IncidenciasServicio';
import { LoginServicio, tienePermiso } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { EstadoIncidenciaComponent } from '../../Componentes/estado-incidencia/estado-incidencia.component';
import { VisorImagenComponent } from '../../Componentes/visor-imagen/visor-imagen.component';
import { EnfoqueModalDirective } from '../../Componentes/modal/enfoque-modal.directive';
import { coloresComentarios } from '../../Servicios/Compartidos/colores-comentarios';

@Component({
  selector: 'app-incidencias',
  imports: [DatePipe, FormsModule, RouterLink, EstadoIncidenciaComponent, VisorImagenComponent, EnfoqueModalDirective],
  templateUrl: './incidencias.component.html',
  styleUrl: './incidencias.component.css',
})
export class IncidenciasComponent implements OnDestroy {
  readonly incidencias = signal<IncidenciaRespuesta[]>([]);
  readonly detalle = signal<IncidenciaRespuesta | null>(null);
  readonly historial = signal<HistorialIncidencia | null>(null);
  readonly historialVisible = signal(false);
  readonly cargandoHistorial = signal(false);
  readonly coloresAutores = computed(() => coloresComentarios(
    (this.detalle()?.Evidencias?.Comentarios ?? []).map((comentario) => comentario.NombreUsuario || 'Usuario'),
  ));
  readonly pasosCaso = computed(() => {
    const incidencia = this.detalle();
    const originales = incidencia?.CasoPrueba?.PasosOriginales ?? [];
    const ejecutados = incidencia?.Detalle?.PasosEjecucion ?? [];
    const porCodigo = new Map(ejecutados.map((paso) => [paso.CodigoCasoPruebaPaso, paso]));
    const codigosOriginales = new Set(originales.map((paso) => paso.CodigoCasoPruebaPaso));
    return [
      ...originales.map((original) => ({ original, ejecutado: porCodigo.get(original.CodigoCasoPruebaPaso) ?? null })),
      ...ejecutados.filter((paso) => !codigosOriginales.has(paso.CodigoCasoPruebaPaso))
        .map((ejecutado) => ({ original: null, ejecutado })),
    ];
  });
  readonly prioridades = signal<Prioridad[]>([]);
  readonly desarrolladores = signal<UsuarioIncidencia[]>([]);
  readonly urls = signal<Map<number, string>>(new Map());
  readonly imagenesFallidas = signal<Set<number>>(new Set());
  readonly cargando = signal(false);
  readonly cargandoCatalogo = signal(false);
  readonly cargandoDesarrolladores = signal(false);
  readonly guardando = signal(false);
  readonly errorListado = signal('');
  readonly errorCatalogo = signal('');
  readonly errorDesarrolladores = signal('');
  readonly origen = signal<{ empresa: number; ejecucion: number; detalle: number; titulo: string } | null>(null);
  readonly estados = [
    { codigo: 1, nombre: 'Abierta' },
    { codigo: 2, nombre: 'En análisis' },
    { codigo: 3, nombre: 'Resuelta' },
    { codigo: 4, nombre: 'Cerrada' },
    { codigo: 5, nombre: 'Reabierta' },
  ];
  filtros: FiltrosIncidencia = { Estado: '', CodigoPrioridad: null, FechaDesde: '', FechaHasta: '' };
  modo: 'todas' | 'mias' = 'todas';
  titulo = '';
  descripcion = '';
  prioridad: number | null = null;
  seleccionados: number[] = [];
  estadoNuevo = 1;
  editando = false;
  private empresa: number | null = null;
  private solicitudes = new Subscription();
  private solicitudesImagen = new Subscription();
  private versionDetalle = 0;
  private versionListado = 0;

  constructor(
    private readonly api: IncidenciasServicio,
    private readonly ejecuciones: EjecucionesPruebaServicio,
    private readonly sesion: LoginServicio,
    private readonly alerta: AlertaServicio,
    private readonly empresaSeleccionada: EmpresaSeleccionadaServicio,
    private readonly ruta: ActivatedRoute,
    private readonly router: Router,
  ) {
    effect(() => {
      const empresa = this.empresaSeleccionada.codigoEmpresa();
      untracked(() => this.cambiarEmpresa(empresa));
    });
  }

  ngOnDestroy(): void {
    this.solicitudes.unsubscribe();
    this.limpiarImagenes();
  }

  permiso(nombre: string, recurso = 'Incidencia'): boolean {
    return tienePermiso(this.sesion.ObtenerUsuario(), recurso, nombre);
  }

  puedeConsultarPrioridades(): boolean {
    return this.permiso('ListadoPrioridad') ||
      (this.origen() !== null && this.permiso('CrearIncidencia', 'EjecucionPrueba'));
  }

  puedeConsultarDesarrolladores(): boolean {
    return this.permiso('CrearIncidencia') || this.permiso('AsignarIncidencia') ||
      this.puedeConsultarDesarrolladoresDesdeEjecucion();
  }

  cargarPrioridades(): void {
    if (this.empresa === null || !this.puedeConsultarPrioridades() || this.cargandoCatalogo()) return;
    this.errorCatalogo.set('');
    this.cargandoCatalogo.set(true);
    this.agregar(this.api.ListadoPrioridad(), (respuesta) => {
      const prioridades = respuesta.filter((p) => p.Estatus === undefined || p.Estatus === 1 || p.Estatus === 2);
      this.prioridades.set(prioridades);
      if (!prioridades.length) this.errorCatalogo.set('No hay prioridades disponibles; solicita su configuración.');
      this.cargandoCatalogo.set(false);
    }, () => {
      this.cargandoCatalogo.set(false);
      this.errorCatalogo.set('No se pudieron cargar las prioridades.');
    });
  }

  cargarDesarrolladores(): void {
    if (this.empresa === null || this.cargandoDesarrolladores() || !this.puedeConsultarDesarrolladores()) return;
    this.errorDesarrolladores.set('');
    this.cargandoDesarrolladores.set(true);
    this.agregar(this.api.Desarrolladores(this.empresa), (usuarios) => {
      this.desarrolladores.set(usuarios);
      this.cargandoDesarrolladores.set(false);
    }, () => {
      this.cargandoDesarrolladores.set(false);
      this.errorDesarrolladores.set('No se pudieron cargar los desarrolladores.');
    });
  }

  cargarListado(): void {
    const empresa = this.empresa;
    if (empresa === null || !this.permiso(this.modo === 'todas' ? 'ListadoIncidencia' : 'ListadoMisIncidencias')) return;
    if (this.filtros.FechaDesde && this.filtros.FechaHasta && this.filtros.FechaDesde > this.filtros.FechaHasta) {
      this.alerta.MostrarAlerta('La fecha inicial no puede ser posterior a la final.');
      return;
    }
    this.cargando.set(true);
    this.errorListado.set('');
    const version = ++this.versionListado;
    this.agregar(this.api.Listado(empresa, this.modo === 'mias', this.filtros), (datos) => {
      if (version !== this.versionListado) return;
      this.incidencias.set(datos);
      this.cargando.set(false);
    }, () => {
      this.cargando.set(false);
      this.errorListado.set('No se pudo cargar el listado de incidencias.');
    }, () => version === this.versionListado);
  }

  abrirDetalle(codigo: number): void {
    if (this.empresa === null || !this.permiso('VerIncidencia')) return;
    const version = ++this.versionDetalle;
    this.limpiarImagenes();
    this.detalle.set(null);
    this.historial.set(null);
    this.historialVisible.set(false);
    this.cargandoHistorial.set(false);
    this.editando = false;
    this.agregar(this.api.Obtener(codigo, this.empresa), (dato) => {
      if (version !== this.versionDetalle) return;
      this.detalle.set(dato);
      this.estadoNuevo = dato.Estado;
      this.seleccionados = [];
      this.cargarImagenes(dato);
    }, undefined, () => version === this.versionDetalle);
  }

  cerrarDetalle(): void {
    this.versionDetalle++;
    this.detalle.set(null);
    this.historial.set(null);
    this.historialVisible.set(false);
    this.cargandoHistorial.set(false);
    this.editando = false;
    this.limpiarImagenes();
  }

  verHistorial(): void {
    const dato = this.detalle();
    if (!dato || this.empresa === null) return;
    if (this.historialVisible()) {
      this.historialVisible.set(false);
      return;
    }
    this.historialVisible.set(true);
    if (this.historial() || this.cargandoHistorial()) return;
    const version = this.versionDetalle;
    this.cargandoHistorial.set(true);
    this.agregar(this.api.Historial(dato.CodigoIncidencia, this.empresa),
      (historial) => {
        if (version !== this.versionDetalle) return;
        this.historial.set(historial);
        this.cargandoHistorial.set(false);
      },
      () => {
        this.cargandoHistorial.set(false);
        this.historialVisible.set(false);
      }, () => version === this.versionDetalle);
  }

  editarIncidencia(dato: IncidenciaRespuesta): void {
    if (!this.permiso('EditarIncidencia') || this.guardando()) return;
    this.cerrarDetalle();
    this.detalle.set(dato);
    this.titulo = dato.Titulo;
    this.descripcion = dato.Descripcion ?? '';
    this.prioridad = dato.Prioridad?.CodigoPrioridad ?? null;
    this.editando = true;
  }

  guardar(): void {
    const empresa = this.empresa;
    const detalle = this.detalle();
    const origen = this.origen();
    if (empresa === null || this.guardando()) return;
    if (!this.titulo.trim() || this.titulo.trim().length > 256 || (!this.editando && !this.prioridad)) {
      this.alerta.MostrarAlerta('Indica un título de hasta 256 caracteres y una prioridad.');
      return;
    }
    const titulo = this.titulo.trim();
    const descripcion = this.descripcion.trim();
    let solicitud: Observable<IncidenciaRespuesta>;
    if (this.editando && detalle && this.permiso('EditarIncidencia')) {
      const cambios: Partial<Pick<CrearIncidencia, 'Titulo' | 'Descripcion' | 'CodigoPrioridad'>> = {};
      if (titulo !== detalle.Titulo) cambios.Titulo = titulo;
      if (descripcion !== (detalle.Descripcion ?? '')) cambios.Descripcion = descripcion;
      if (this.prioridad !== null && this.prioridad !== detalle.Prioridad?.CodigoPrioridad) cambios.CodigoPrioridad = this.prioridad;
      if (!Object.keys(cambios).length) { this.cerrarDetalle(); return; }
      solicitud = this.api.Editar(detalle.CodigoIncidencia, cambios, empresa);
    } else if (origen && this.prioridad && this.puedeCrearIncidencia()) {
      const datos: CrearIncidencia = {
        CodigoEjecucionPruebaDetalle: origen.detalle, CodigoPrioridad: this.prioridad,
        Titulo: titulo, Descripcion: descripcion,
      };
      if (this.seleccionados.length) datos.CodigoUsuarios = [...this.seleccionados];
      solicitud = this.api.Crear(datos, empresa);
    } else return;
    this.guardando.set(true);
    const version = this.versionDetalle;
    const eraEdicion = this.editando;
    this.agregar(solicitud, (dato) => {
      this.guardando.set(false);
      const vigente = version === this.versionDetalle;
      if (vigente) this.cerrarDetalle();
      this.origen.set(null);
      this.alerta.MostrarToast('Incidencia guardada.');
      if (!eraEdicion && origen) {
        this.regresarAOrigen(origen);
        return;
      }
      this.limpiarOrigenRuta();
      this.cargarListado();
      if (!eraEdicion && vigente && this.permiso('VerIncidencia')) this.abrirDetalle(dato.CodigoIncidencia);
    }, () => this.guardando.set(false));
  }

  cambiarEstado(estado: number): void {
    const dato = this.detalle();
    if (!dato || this.empresa === null || !this.permiso('CambiarEstadoIncidencia') || this.guardando()) return;
    this.estadoNuevo = Number(estado);
    if (this.estadoNuevo === dato.Estado) return;
    this.operar(this.api.CambiarEstado(dato.CodigoIncidencia, this.estadoNuevo, this.empresa), () => {
      this.estadoNuevo = dato.Estado;
    });
  }

  cambiarAsignacion(usuario: UsuarioIncidencia, evento: Event): void {
    const dato = this.detalle();
    const control = evento.target as HTMLInputElement;
    const asignado = this.estaAsignado(usuario.CodigoUsuario);
    const asignar = control.checked;
    control.checked = asignado;
    const empresa = this.empresa;
    if (!dato || empresa === null || this.guardando() || asignar === asignado ||
        !this.permiso(asignar ? 'AsignarIncidencia' : 'RetirarAsignacionIncidencia')) return;
    const solicitud = asignar
      ? this.api.Asignar(dato.CodigoIncidencia, [usuario.CodigoUsuario], empresa)
      : this.api.Retirar(dato.CodigoIncidencia, usuario.CodigoUsuario, empresa);
    this.operar(solicitud, (error) => {
      if (!asignar && usuario.CodigoUsuario === this.sesion.ObtenerUsuario()?.CodigoUsuario &&
          error instanceof HttpErrorResponse && error.status === 403) {
        this.cerrarDetalle();
        this.cargarListado();
      }
    });
  }

  estaAsignado(codigo: number): boolean {
    return this.detalle()?.UsuariosAsignados.some((asignacion) => asignacion.Usuario?.CodigoUsuario === codigo) ?? false;
  }

  usuariosParaAsignacion(): UsuarioIncidencia[] {
    const usuarios = new Map<number, UsuarioIncidencia>();
    for (const asignacion of this.detalle()?.UsuariosAsignados ?? []) {
      if (asignacion.Usuario) usuarios.set(asignacion.Usuario.CodigoUsuario, asignacion.Usuario);
    }
    for (const usuario of this.desarrolladores()) {
      if (!usuarios.has(usuario.CodigoUsuario)) usuarios.set(usuario.CodigoUsuario, usuario);
    }
    return [...usuarios.values()];
  }

  prioridadActualFueraDeCatalogo() {
    const prioridad = this.editando ? this.detalle()?.Prioridad : null;
    return prioridad && !this.prioridades().some((p) => p.CodigoPrioridad === prioridad.CodigoPrioridad)
      ? prioridad : null;
  }

  alternarUsuario(codigo: number, evento: Event): void {
    const marcado = (evento.target as HTMLInputElement).checked;
    this.seleccionados = marcado
      ? [...new Set([...this.seleccionados, codigo])]
      : this.seleccionados.filter((id) => id !== codigo);
  }

  cancelarFormulario(): void {
    const origen = this.origen();
    if (this.editando) this.cerrarDetalle();
    this.origen.set(null);
    this.seleccionados = [];
    if (origen) this.regresarAOrigen(origen);
    else this.limpiarOrigenRuta();
  }

  reintentarImagen(comentario: number, imagen: number): void {
    const dato = this.detalle();
    if (dato) this.cargarImagen(dato, comentario, imagen, this.versionDetalle);
  }

  private cambiarEmpresa(empresa: number | null): void {
    if (this.empresa === empresa) return;
    this.empresa = empresa;
    this.solicitudes.unsubscribe();
    this.solicitudes = new Subscription();
    this.versionListado++;
    this.cerrarDetalle();
    this.incidencias.set([]);
    this.prioridades.set([]);
    this.desarrolladores.set([]);
    this.origen.set(null);
    this.errorListado.set('');
    this.errorCatalogo.set('');
    this.errorDesarrolladores.set('');
    this.cargando.set(false);
    this.cargandoCatalogo.set(false);
    this.cargandoDesarrolladores.set(false);
    this.guardando.set(false);
    this.seleccionados = [];
    if (empresa === null) return;
    this.modo = this.permiso('ListadoIncidencia') ? 'todas' : 'mias';
    this.cargarListado();
    if (this.permiso('ListadoPrioridad')) {
      this.cargarPrioridades();
    } else if (!this.permiso('CrearIncidencia', 'EjecucionPrueba') ||
      !this.tieneRutaCreacionEjecucion(empresa)) {
      this.errorCatalogo.set('Se necesita el permiso ListadoPrioridad de Incidencias para elegir una prioridad.');
    }
    if (this.permiso('CrearIncidencia') || this.permiso('AsignarIncidencia')) {
      this.cargarDesarrolladores();
    }
    this.cargarOrigen(empresa);
  }

  private cargarOrigen(empresa: number): void {
    const params = this.ruta.snapshot.queryParamMap;
    const codigoEmpresa = Number(params.get('empresa'));
    const codigoEjecucion = Number(params.get('ejecucion'));
    const codigoDetalle = Number(params.get('detalle'));
    if ((!this.permiso('CrearIncidencia') &&
      (!this.permiso('CrearIncidencia', 'EjecucionPrueba') || !this.tieneRutaCreacionEjecucion(empresa))) ||
      codigoEmpresa !== empresa ||
      !Number.isInteger(codigoEjecucion) || codigoEjecucion <= 0 ||
      !Number.isInteger(codigoDetalle) || codigoDetalle <= 0) return;
    this.agregar(this.ejecuciones.Obtener(codigoEjecucion, empresa), (respuesta) => {
      const detalle = respuesta.data.Detalles?.find((item) => item.CodigoEjecucionPruebaDetalle === codigoDetalle);
      const resultado = detalle?.Resultado?.Nombre?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase() ?? '';
      if (!detalle || (!resultado.includes('FALL') && !resultado.includes('ERROR'))) {
        this.alerta.MostrarAlerta('Solo se puede crear una incidencia desde un resultado fallido guardado.');
        return;
      }
      this.titulo = '';
      this.descripcion = '';
      this.prioridad = null;
      this.origen.set({
        empresa: codigoEmpresa,
        ejecucion: codigoEjecucion,
        detalle: codigoDetalle,
        titulo: detalle.CasoPrueba?.Titulo ?? 'Caso de prueba',
      });
      if (this.puedeConsultarDesarrolladoresDesdeEjecucion() &&
        !this.permiso('CrearIncidencia') && !this.permiso('AsignarIncidencia')) {
        this.cargarDesarrolladores();
      }
      if (!this.permiso('ListadoPrioridad') && this.permiso('CrearIncidencia', 'EjecucionPrueba')) {
        this.cargarPrioridades();
      }
    });
  }

  private puedeCrearIncidencia(): boolean {
    return this.permiso('CrearIncidencia') || this.puedeCrearIncidenciaDesdeEjecucion();
  }

  private puedeCrearIncidenciaDesdeEjecucion(): boolean {
    return this.permiso('CrearIncidencia', 'EjecucionPrueba') && this.origen() !== null;
  }

  private puedeConsultarDesarrolladoresDesdeEjecucion(): boolean {
    return this.origen() !== null && this.permiso('CrearIncidencia', 'EjecucionPrueba');
  }

  private regresarAOrigen(origen: { empresa: number; ejecucion: number; detalle: number }): void {
    void this.router.navigate(['/ejecuciones-de-prueba'], {
      queryParams: {
        empresa: origen.empresa,
        ejecucion: origen.ejecucion,
        detalle: origen.detalle,
      },
      replaceUrl: true,
    });
  }

  private tieneRutaCreacionEjecucion(empresa: number | null): boolean {
    if (empresa === null) return false;
    const params = this.ruta.snapshot.queryParamMap;
    const codigoEmpresa = Number(params.get('empresa'));
    const codigoEjecucion = Number(params.get('ejecucion'));
    const codigoDetalle = Number(params.get('detalle'));
    return codigoEmpresa === empresa &&
      Number.isInteger(codigoEjecucion) && codigoEjecucion > 0 &&
      Number.isInteger(codigoDetalle) && codigoDetalle > 0;
  }

  private operar(solicitud: Observable<IncidenciaRespuesta>, fallo?: (error: unknown) => void): void {
    this.guardando.set(true);
    const version = this.versionDetalle;
    this.agregar(solicitud, (dato) => {
      this.guardando.set(false);
      this.alerta.MostrarToast('Incidencia actualizada.');
      this.cargarListado();
      if (version === this.versionDetalle) {
        this.detalle.set(dato);
        this.estadoNuevo = dato.Estado;
      }
    }, (error) => {
      this.guardando.set(false);
      fallo?.(error);
    });
  }

  private agregar<T>(solicitud: Observable<T>, siguiente: (valor: T) => void, fallo?: (error: unknown) => void, vigente?: () => boolean): void {
    this.solicitudes.add(solicitud.subscribe({
      next: siguiente,
      error: (error: unknown) => {
        if (vigente && !vigente()) return;
        fallo?.(error);
        this.alerta.MostrarError(error);
      },
    }));
  }

  private cargarImagenes(dato: IncidenciaRespuesta): void {
    for (const comentario of dato.Evidencias?.Comentarios ?? []) {
      for (const imagen of comentario.Imagenes ?? []) {
        this.cargarImagen(dato, comentario.CodigoComentario, imagen.CodigoComentarioImagen, this.versionDetalle);
      }
    }
  }

  private cargarImagen(dato: IncidenciaRespuesta, comentario: number, imagen: number, version: number): void {
    const empresa = this.empresa;
    if (empresa === null) return;
    this.imagenesFallidas.update((ids) => { const siguientes = new Set(ids); siguientes.delete(imagen); return siguientes; });
    this.solicitudesImagen.add(this.api.ObtenerImagenComentario(
      dato.CodigoIncidencia, comentario, imagen, empresa,
    ).subscribe({
      next: (blob) => {
        if (version !== this.versionDetalle) return;
        const anterior = this.urls().get(imagen);
        if (anterior) URL.revokeObjectURL(anterior);
        this.urls.update((urls) => new Map(urls).set(imagen, URL.createObjectURL(blob)));
      },
      error: (error: unknown) => {
        if (version !== this.versionDetalle) return;
        this.imagenesFallidas.update((ids) => new Set(ids).add(imagen));
        this.alerta.MostrarError(error);
      },
    }));
  }

  private limpiarImagenes(): void {
    this.solicitudesImagen.unsubscribe();
    this.solicitudesImagen = new Subscription();
    this.urls().forEach((url) => URL.revokeObjectURL(url));
    this.urls.set(new Map());
    this.imagenesFallidas.set(new Set());
  }

  private limpiarOrigenRuta(): void {
    if (this.ruta.snapshot.queryParamMap.has('detalle')) {
      void this.router.navigate([], { relativeTo: this.ruta, queryParams: {}, replaceUrl: true });
    }
  }
}
