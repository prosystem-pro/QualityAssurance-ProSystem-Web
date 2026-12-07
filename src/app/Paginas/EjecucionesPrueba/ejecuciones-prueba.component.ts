import { Component, computed, effect, OnDestroy, signal, untracked } from '@angular/core';
import { DatePipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, finalize, Observable, Subscription } from 'rxjs';
import {
  CasoPruebaListado,
  CasosPruebaServicio,
  RespuestaCasosPrueba,
} from '../../Servicios/Api/CasosPruebaServicio';
import {
  DetalleEjecucionInput,
  DetalleEjecucionRespuesta,
  ComentarioEjecucionDetalleRespuesta,
  DetallesMultiplesInput,
  DetallesMultiplesRespuesta,
  EjecucionPruebaInput,
  EjecucionPruebaRespuesta,
  EjecucionesPruebaServicio,
  EstadoEjecucion,
  IncidenciaEnEjecucion,
  IncidenciasPorDetalle,
  PasoEjecucionInput,
} from '../../Servicios/Api/EjecucionesPruebaServicio';
import { Carpeta } from '../../Modelos/Carpeta';
import { ResultadoEjecucion } from '../../Modelos/ResultadoEjecucion';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { LoginServicio, tienePermiso } from '../../Servicios/Api/LoginServicio';
import { EstadoIncidenciaComponent } from '../../Componentes/estado-incidencia/estado-incidencia.component';
import { VisorImagenComponent } from '../../Componentes/visor-imagen/visor-imagen.component';
import { coloresComentarios } from '../../Servicios/Compartidos/colores-comentarios';
import { EstadisticasEjecucionComponent } from './estadisticas-ejecucion.component';

interface FormularioEjecucion {
  NombreEjecucionPrueba: string;
  Descripcion: string;
  CodigoEstadoEjecucion: EstadoEjecucion;
  ObservacionesGenerales: string;
}

interface PasoDetalleFormulario {
  CodigoCasoPruebaPaso: number;
  Orden: number;
  CodigoResultadoEjecucion: number | null;
  AccionRealizada: string;
  ResultadoObtenido: string;
  Comentario: string;
}

interface FormularioDetalle {
  CodigoCasoPrueba: number | null;
  CodigoResultadoEjecucion: number | null;
  ResultadoReal: string;
  TiempoEjecucionSegundos: number | null;
  Pasos: PasoDetalleFormulario[];
}

interface FormularioResultado {
  Nombre: string;
  Estatus: 0 | 1;
}

interface AyudaResultadoEjecucion {
  valor: string;
  significado: string;
}

interface FilaCarpeta {
  codigo: number;
  nombre: string;
  codigoExterno: string | null;
  padre: number | null;
  profundidad: number;
}

interface GrupoDetalles extends FilaCarpeta {
  detalles: DetalleEjecucionRespuesta[];
}

@Component({
  selector: 'app-ejecuciones-prueba',
  imports: [FormsModule, NgClass, NgTemplateOutlet, DatePipe, RouterLink, EstadoIncidenciaComponent, VisorImagenComponent, EstadisticasEjecucionComponent],
  templateUrl: './ejecuciones-prueba.component.html',
  styleUrl: './ejecuciones-prueba.component.css',
})
export class EjecucionesPruebaComponent implements OnDestroy {
  readonly ejecuciones = signal<EjecucionPruebaRespuesta[]>([]);
  readonly ejecucionSeleccionada = signal<EjecucionPruebaRespuesta | null>(null);
  readonly versionEstadisticas = signal(0);
  readonly resultados = signal<ResultadoEjecucion[]>([]);
  readonly casos = signal<CasoPruebaListado[]>([]);
  readonly carpetas = signal<Carpeta[]>([]);
  readonly cargando = signal(false);
  readonly cargandoDetalle = signal(false);
  readonly tiempoEjecucionActual = signal(0);
  readonly seccionEjecucion = signal<'detalles' | 'comentarios'>('detalles');
  readonly estadosDetalleGuardando = signal<Set<number>>(new Set());
  readonly estadosDetallePendientes = signal<Map<number, number>>(new Map());
  readonly incidenciasPorDetalle = signal<Map<number, IncidenciaEnEjecucion[]>>(new Map());
  readonly incidenciasCargadas = signal(false);
  readonly cargandoIncidencias = signal(false);
  readonly errorIncidencias = signal('');
  readonly detalleIncidenciasAbierto = signal<number | null>(null);
  readonly lecturasGuardando = signal<Set<number>>(new Set());
  readonly errorCarga = signal('');
  readonly ejecucionEnEdicion = signal<number | null>(null);
  readonly detalleEnEdicion = signal<number | null>(null);
  readonly modoFormularioDetalle = signal<'ejecucion' | 'edicion'>('ejecucion');
  readonly mostrarFormularioEjecucion = signal(false);
  readonly mostrarFormularioDetalle = signal(false);
  readonly soloLecturaComentarios = signal(false);
  readonly mostrarMenuResultado = signal(false);
  readonly comentarios = signal<ComentarioEjecucionDetalleRespuesta[]>([]);
  readonly coloresAutores = computed(() => coloresComentarios(this.comentarios().map(
    (comentario) => comentario.NombreUsuario || ('Usuario ' + comentario.CodigoUsuario),
  )));
  readonly guardandoComentario = signal(false);
  readonly comentarioEnEdicion = signal<number | null>(null);
  nuevoComentario = '';
  textoComentarioEditado = '';
  readonly imagenesPendientes = signal<File[]>([]);
  readonly comentarioImagenesPendientes = signal<number | null>(null);
  readonly urlsImagenes = signal<Map<number, string>>(new Map());
  readonly imagenesCargando = signal<Set<number>>(new Set());
  readonly imagenesFallidas = signal<Set<number>>(new Set());
  private solicitudesImagenes = new Subscription();
  private solicitudIncidencias: Subscription | null = null;
  private solicitudesLectura = new Subscription();
  private intervaloIncidencias: ReturnType<typeof setInterval> | null = null;
  readonly mostrarCatalogoResultados = signal(false);
  readonly mostrarFormularioResultado = signal(false);
  readonly mostrarAyudaResultado = signal(false);
  readonly resultadoEnEdicion = signal<number | null>(null);
  readonly guardandoResultado = signal(false);
  readonly mostrarSeleccionCasos = signal(false);
  readonly guardandoSeleccion = signal(false);
  readonly casosSeleccionados = signal<Set<number>>(new Set());
  readonly carpetasCerradasSeleccion = signal<Set<number>>(new Set());
  readonly carpetasCerradasEjecucion = signal<Set<number>>(new Set());
  readonly filtroNombreCaso = signal('');
  readonly filtroResultadoCaso = signal<number | 'todos' | 'sin-resultado'>('todos');
  readonly resumenAgregados = signal<DetallesMultiplesRespuesta | null>(null);
  readonly ayudaResultados: AyudaResultadoEjecucion[] = [
    { valor: 'No Ejecutado', significado: 'Aún no se ha realizado esta prueba.' },
    { valor: 'Aprobado', significado: 'La prueba pasó exitosamente según lo esperado.' },
    {
      valor: 'Fallido',
      significado: 'El resultado no coincide con lo esperado: se detectó un problema.',
    },
    {
      valor: 'Bloqueado',
      significado: 'No se puede ejecutar por una dependencia o impedimento externo.',
    },
    {
      valor: 'Omitido',
      significado: 'Se salta intencionalmente, no aplica o no se probará en esta ocasión.',
    },
  ];
  private intervaloEjecucion: ReturnType<typeof setInterval> | null = null;
  private tiempoBaseEjecucion = 0;
  private inicioTemporizador = 0;

  readonly detalles = computed(() => this.ejecucionSeleccionada()?.Detalles ?? []);
  readonly incidenciasPendientes = computed(() =>
    [...this.incidenciasPorDetalle().values()].reduce(
      (total, incidencias) => total + incidencias.filter((incidencia) => incidencia.TieneCambiosPendientes).length,
      0,
    ),
  );
  readonly finalizada = computed(() => this.ejecucionSeleccionada()?.CodigoEstadoEjecucion === 2);
  readonly carpetasArbol = computed(() =>
    this.ordenarCarpetas(
      this.carpetas().flatMap((carpeta) =>
        carpeta.CodigoCarpeta === undefined
          ? []
          : [
              {
                codigo: carpeta.CodigoCarpeta,
                nombre: carpeta.NombreCarpeta,
                codigoExterno: carpeta.CodigoExterno ?? null,
                padre: carpeta.CodigoCarpetaPadre ?? null,
              },
            ],
      ),
    ),
  );
  readonly codigosYaAgregados = computed(
    () => new Set(this.detalles().map((detalle) => detalle.CodigoCasoPrueba)),
  );
  readonly detallesFiltrados = computed(() => {
    const texto = this.normalizarResultado(this.filtroNombreCaso());
    const filtroResultado = this.filtroResultadoCaso();
    return this.detalles().filter((detalle) => {
      const titulo = this.normalizarResultado(detalle.CasoPrueba?.Titulo ?? '');
      const codigoExterno = this.normalizarResultado(detalle.CasoPrueba?.CodigoExterno ?? '');
      if (texto && !titulo.includes(texto) && !codigoExterno.includes(texto)) return false;
      const codigoResultado = this.resultadoDetalleActual(detalle);
      if (filtroResultado === 'sin-resultado') return codigoResultado === null;
      if (filtroResultado !== 'todos') return codigoResultado === filtroResultado;
      return true;
    });
  });
  readonly casosDisponibles = computed(() =>
    this.casos().filter(
      (caso) =>
        caso.CodigoCasoPrueba !== undefined &&
        !this.codigosYaAgregados().has(caso.CodigoCasoPrueba),
    ),
  );
  readonly casosSinCarpeta = computed(() => {
    const codigos = new Set(this.carpetasArbol().map((carpeta) => carpeta.codigo));
    return this.casosDisponibles().filter((caso) => !codigos.has(caso.CodigoCarpeta));
  });
  readonly carpetasVisiblesSeleccion = computed(() => {
    const porCodigo = new Map(this.carpetasArbol().map((carpeta) => [carpeta.codigo, carpeta]));
    return this.carpetasArbol().filter((carpeta) => {
      let padre = carpeta.padre;
      const visitadas = new Set<number>([carpeta.codigo]);
      while (padre !== null && !visitadas.has(padre)) {
        if (this.carpetasCerradasSeleccion().has(padre)) return false;
        visitadas.add(padre);
        padre = porCodigo.get(padre)?.padre ?? null;
      }
      return true;
    });
  });
  readonly gruposDetalles = computed(() => {
    const carpetas = new Map(this.carpetasArbol().map((carpeta) => [carpeta.codigo, carpeta]));
    for (const detalle of this.detallesFiltrados()) {
      const carpeta = detalle.CasoPrueba?.Carpeta;
      if (carpeta && !carpetas.has(carpeta.CodigoCarpeta)) {
        carpetas.set(carpeta.CodigoCarpeta, {
          codigo: carpeta.CodigoCarpeta,
          nombre: carpeta.NombreCarpeta,
          codigoExterno: carpeta.CodigoExterno ?? null,
          padre: carpeta.CodigoCarpetaPadre ?? null,
          profundidad: 0,
        });
      }
    }
    const porCarpeta = new Map<number, DetalleEjecucionRespuesta[]>();
    for (const detalle of this.detallesFiltrados()) {
      const codigo =
        detalle.CasoPrueba?.CodigoCarpeta ?? detalle.CasoPrueba?.Carpeta?.CodigoCarpeta;
      if (codigo == null || !carpetas.has(codigo)) continue;
      const grupo = porCarpeta.get(codigo) ?? [];
      grupo.push(detalle);
      porCarpeta.set(codigo, grupo);
    }
    const relevantes = new Set<number>();
    for (const codigo of porCarpeta.keys()) {
      let actual: number | null = codigo;
      while (actual !== null && carpetas.has(actual) && !relevantes.has(actual)) {
        relevantes.add(actual);
        actual = carpetas.get(actual)?.padre ?? null;
      }
    }
    return this.ordenarCarpetas(
      [...carpetas.values()].filter((carpeta) => relevantes.has(carpeta.codigo)),
    ).map((carpeta): GrupoDetalles => ({
      ...carpeta,
      detalles: porCarpeta.get(carpeta.codigo) ?? [],
    }));
  });
  readonly detallesSinCarpeta = computed(() => {
    const agrupados = new Set(this.gruposDetalles().flatMap((grupo) => grupo.detalles));
    return this.detallesFiltrados().filter((detalle) => !agrupados.has(detalle));
  });
  readonly gruposDetallesVisibles = computed(() => {
    const grupos = this.gruposDetalles();
    const porCodigo = new Map(grupos.map((grupo) => [grupo.codigo, grupo]));
    return grupos.filter((grupo) => {
      let padre = grupo.padre;
      const visitadas = new Set<number>([grupo.codigo]);
      while (padre !== null && !visitadas.has(padre)) {
        if (this.carpetasCerradasEjecucion().has(padre)) return false;
        visitadas.add(padre);
        padre = porCodigo.get(padre)?.padre ?? null;
      }
      return true;
    });
  });

  formularioEjecucion: FormularioEjecucion = this.nuevoFormularioEjecucion();
  formularioDetalle: FormularioDetalle = this.nuevoFormularioDetalle();
  formularioResultado: FormularioResultado = { Nombre: '', Estatus: 1 };
  private solicitudDatos = 0;
  private ultimaEmpresaCargada: number | null = null;
  private ejecucionAlRegresar: number | null = null;
  private detalleAlRegresar: number | null = null;

  constructor(
    private readonly ejecucionesServicio: EjecucionesPruebaServicio,
    private readonly casosServicio: CasosPruebaServicio,
    private readonly alertaServicio: AlertaServicio,
    private readonly empresaSeleccionadaServicio: EmpresaSeleccionadaServicio,
    private readonly loginServicio: LoginServicio,
    private readonly ruta: ActivatedRoute,
    private readonly router: Router,
  ) {
    effect(() => {
      const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
      untracked(() => {
        if (codigoEmpresa !== this.ultimaEmpresaCargada) {
          this.limpiarIncidencias();
          if (this.imagenesPendientes().length) {
            this.alertaServicio.MostrarAlerta('Las imágenes pendientes se descartaron al cambiar de empresa.');
          }
          this.limpiarImagenes();
          this.mostrarFormularioDetalle.set(false);
          this.limpiarTemporizador();
          this.ultimaEmpresaCargada = codigoEmpresa;
          this.ejecuciones.set([]);
          this.casos.set([]);
          this.carpetas.set([]);
          this.resultados.set([]);
          this.ejecucionSeleccionada.set(null);
          this.mostrarCatalogoResultados.set(false);
          this.mostrarFormularioResultado.set(false);
          this.mostrarSeleccionCasos.set(false);
          this.casosSeleccionados.set(new Set());
          this.resumenAgregados.set(null);
        }
        if (codigoEmpresa === null) {
          this.solicitudDatos += 1;
          this.ejecuciones.set([]);
          this.casos.set([]);
          this.carpetas.set([]);
          this.resultados.set([]);
          this.ejecucionSeleccionada.set(null);
          this.cargando.set(false);
          return;
        }

        this.cargarDatos(codigoEmpresa);
      });
    });
  }

  ngOnDestroy(): void {
    this.limpiarTemporizador();
    this.limpiarImagenes();
    this.limpiarIncidencias();
  }

  cargarDatos(codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa()): void {
    if (codigoEmpresa === null) return;
    const solicitud = ++this.solicitudDatos;
    this.cargando.set(true);
    this.errorCarga.set('');
    forkJoin({
      ejecuciones: this.ejecucionesServicio.Listado(codigoEmpresa),
      resultados: this.ejecucionesServicio.ListadoResultados(codigoEmpresa),
      casos: this.casosServicio.ListadoCasoPrueba(codigoEmpresa),
      carpetas: this.casosServicio.ListadoCarpeta(codigoEmpresa),
    })
      .pipe(
        finalize(() => {
          if (solicitud === this.solicitudDatos) this.cargando.set(false);
        }),
      )
      .subscribe({
        next: (respuesta) => {
          if (solicitud !== this.solicitudDatos) return;
          this.ejecuciones.set(respuesta.ejecuciones.data);
          this.resultados.set(respuesta.resultados.data);
          this.casos.set(respuesta.casos.data);
          this.carpetas.set(respuesta.carpetas.data);
          const codigoSeleccionado = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
          if (codigoSeleccionado !== undefined) {
            const actualizada = respuesta.ejecuciones.data.find(
              (ejecucion) => ejecucion.CodigoEjecucionPrueba === codigoSeleccionado,
            );
            this.ejecucionSeleccionada.set(actualizada ?? null);
            if (!actualizada) this.limpiarIncidencias();
          } else {
            this.restaurarEjecucionDesdeRuta(respuesta.ejecuciones.data, codigoEmpresa);
          }
        },
        error: (error: unknown) => {
          if (solicitud !== this.solicitudDatos) return;
          this.errorCarga.set('No fue posible cargar las ejecuciones y sus catálogos.');
          this.alertaServicio.MostrarError(error);
        },
      });
  }

  seleccionarEjecucion(ejecucion: EjecucionPruebaRespuesta): void {
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigo = ejecucion.CodigoEjecucionPrueba;
    if (codigoEmpresa === null || codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede consultar la ejecución seleccionada.');
      return;
    }
    if (this.ejecucionAlRegresar !== null && this.ejecucionAlRegresar !== codigo) {
      this.ejecucionAlRegresar = null;
      this.detalleAlRegresar = null;
    }

    this.limpiarIncidencias();
    this.resumenAgregados.set(null);
    this.carpetasCerradasEjecucion.set(new Set());
    this.filtroNombreCaso.set('');
    this.filtroResultadoCaso.set('todos');
    this.ejecucionSeleccionada.set(ejecucion);
    this.iniciarConsultaIncidencias();
    this.cargandoDetalle.set(true);
    this.ejecucionesServicio
      .Obtener(codigo, codigoEmpresa)
      .pipe(finalize(() => this.cargandoDetalle.set(false)))
      .subscribe({
        next: (respuesta) => {
          if (
            this.empresaSeleccionadaServicio.codigoEmpresa() === codigoEmpresa &&
            this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === codigo
          ) {
            this.ejecucionSeleccionada.set(respuesta.data);
            this.carpetasCerradasEjecucion.set(
              new Set(this.gruposDetalles().map((grupo) => grupo.codigo)),
            );
            if (this.ejecucionAlRegresar === codigo && this.detalleAlRegresar !== null) {
              const codigoDetalle = this.detalleAlRegresar;
              if (this.abrirCarpetasDelDetalle(codigoDetalle)) this.desplazarAlDetalle(codigoDetalle);
              this.ejecucionAlRegresar = null;
              this.detalleAlRegresar = null;
            }
          }
        },
        error: (error: unknown) => this.alertaServicio.MostrarError(error),
      });
  }

  private restaurarEjecucionDesdeRuta(ejecuciones: EjecucionPruebaRespuesta[], codigoEmpresa: number): void {
    const params = this.ruta.snapshot.queryParamMap;
    const empresa = Number(params.get('empresa'));
    const codigoEjecucion = Number(params.get('ejecucion'));
    const codigoDetalle = Number(params.get('detalle'));
    if (empresa !== codigoEmpresa ||
      !Number.isInteger(codigoEjecucion) || codigoEjecucion <= 0 ||
      !Number.isInteger(codigoDetalle) || codigoDetalle <= 0) return;

    const ejecucion = ejecuciones.find((item) => item.CodigoEjecucionPrueba === codigoEjecucion);
    if (!ejecucion) {
      this.alertaServicio.MostrarAlerta('No se encontró la ejecución a la que volver.');
      return;
    }

    this.ejecucionAlRegresar = codigoEjecucion;
    this.detalleAlRegresar = codigoDetalle;
    this.seleccionarEjecucion(ejecucion);
    void this.router.navigate([], { relativeTo: this.ruta, queryParams: {}, replaceUrl: true });
  }

  private abrirCarpetasDelDetalle(codigoDetalle: number): boolean {
    const detalle = this.detalles().find((item) => item.CodigoEjecucionPruebaDetalle === codigoDetalle);
    if (!detalle) return false;

    const grupos = this.gruposDetalles();
    const porCodigo = new Map(grupos.map((grupo) => [grupo.codigo, grupo]));
    const abiertas = new Set<number>();
    let carpeta = detalle.CasoPrueba?.CodigoCarpeta ?? detalle.CasoPrueba?.Carpeta?.CodigoCarpeta ?? null;
    const visitadas = new Set<number>();
    while (carpeta !== null && !visitadas.has(carpeta)) {
      abiertas.add(carpeta);
      visitadas.add(carpeta);
      carpeta = porCodigo.get(carpeta)?.padre ?? null;
    }
    this.carpetasCerradasEjecucion.update((cerradas) =>
      new Set([...cerradas].filter((codigo) => !abiertas.has(codigo))),
    );
    return true;
  }

  private desplazarAlDetalle(codigoDetalle: number): void {
    setTimeout(() => {
      document.getElementById(`execution-detail-${codigoDetalle}`)
        ?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    });
  }

  puedeConsultarIncidencias(): boolean {
    return tienePermiso(this.loginServicio.ObtenerUsuario(), 'EjecucionPrueba', 'VerEjecucionPrueba');
  }

  incidenciasDetalle(codigo: number | undefined): IncidenciaEnEjecucion[] {
    return codigo === undefined ? [] : this.incidenciasPorDetalle().get(codigo) ?? [];
  }

  pendientesDetalle(codigo: number | undefined): number {
    return this.incidenciasDetalle(codigo).filter((incidencia) => incidencia.TieneCambiosPendientes).length;
  }

  mostrarCasosConAvisos(): void {
    this.filtroNombreCaso.set('');
    this.filtroResultadoCaso.set('todos');
    this.carpetasCerradasEjecucion.set(new Set());
  }

  alternarIncidencias(codigo: number | undefined): void {
    if (codigo === undefined) return;
    if (this.detalleIncidenciasAbierto() === codigo) {
      this.detalleIncidenciasAbierto.set(null);
    } else {
      this.detalleIncidenciasAbierto.set(codigo);
      this.actualizarIncidencias();
    }
  }

  actualizarIncidencias(): void {
    const empresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const ejecucion = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    if (empresa === null || ejecucion === undefined || !this.puedeConsultarIncidencias()) return;
    this.solicitudIncidencias?.unsubscribe();
    this.cargandoIncidencias.set(true);
    this.solicitudIncidencias = this.ejecucionesServicio.ListadoIncidencias(ejecucion, empresa).subscribe({
      next: (grupos: IncidenciasPorDetalle[]) => {
        if (!this.esContextoIncidenciasActual(ejecucion, empresa)) return;
        this.incidenciasPorDetalle.set(new Map(grupos.map((grupo) => [
          grupo.CodigoEjecucionPruebaDetalle, grupo.Incidencias,
        ])));
        this.incidenciasCargadas.set(true);
        this.cargandoIncidencias.set(false);
        this.errorIncidencias.set('');
      },
      error: () => {
        if (!this.esContextoIncidenciasActual(ejecucion, empresa)) return;
        this.cargandoIncidencias.set(false);
        this.errorIncidencias.set('No se pudieron actualizar las incidencias y sus avisos. Reintenta.');
      },
    });
  }

  marcarIncidenciaLeida(incidencia: IncidenciaEnEjecucion): void {
    const empresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const ejecucion = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    const evento = incidencia.UltimoEventoPendiente;
    if (empresa === null || ejecucion === undefined || !this.puedeConsultarIncidencias() ||
      !incidencia.TieneCambiosPendientes || this.lecturasGuardando().has(incidencia.CodigoIncidencia)) return;
    if (evento === null || !Number.isInteger(evento) || evento <= 0) {
      this.alertaServicio.MostrarAlerta('No se puede confirmar el aviso sin un evento válido. Actualiza las incidencias.');
      return;
    }
    const codigo = incidencia.CodigoIncidencia;
    this.lecturasGuardando.update((codigos) => new Set(codigos).add(codigo));
    this.solicitudesLectura.add(this.ejecucionesServicio.MarcarIncidenciaLeida(
      ejecucion, codigo, evento, empresa,
    ).pipe(finalize(() => {
      if (!this.esContextoIncidenciasActual(ejecucion, empresa)) return;
      this.lecturasGuardando.update((codigos) => {
        const siguientes = new Set(codigos);
        siguientes.delete(codigo);
        return siguientes;
      });
    })).subscribe({
      next: () => {
        if (this.esContextoIncidenciasActual(ejecucion, empresa)) this.actualizarIncidencias();
      },
      error: (error: unknown) => {
        if (this.esContextoIncidenciasActual(ejecucion, empresa)) this.alertaServicio.MostrarError(error);
      },
    }));
  }

  private iniciarConsultaIncidencias(): void {
    if (!this.puedeConsultarIncidencias()) return;
    this.actualizarIncidencias();
    this.intervaloIncidencias = setInterval(() => {
      if (!this.cargandoIncidencias()) this.actualizarIncidencias();
    }, 30_000);
  }

  private esContextoIncidenciasActual(ejecucion: number, empresa: number): boolean {
    return this.empresaSeleccionadaServicio.codigoEmpresa() === empresa &&
      this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === ejecucion;
  }

  private limpiarIncidencias(): void {
    if (this.intervaloIncidencias !== null) clearInterval(this.intervaloIncidencias);
    this.intervaloIncidencias = null;
    this.solicitudIncidencias?.unsubscribe();
    this.solicitudIncidencias = null;
    this.solicitudesLectura.unsubscribe();
    this.solicitudesLectura = new Subscription();
    this.incidenciasPorDetalle.set(new Map());
    this.incidenciasCargadas.set(false);
    this.cargandoIncidencias.set(false);
    this.errorIncidencias.set('');
    this.detalleIncidenciasAbierto.set(null);
    this.lecturasGuardando.set(new Set());
  }

  abrirNuevaEjecucion(): void {
    this.ejecucionEnEdicion.set(null);
    this.formularioEjecucion = this.nuevoFormularioEjecucion();
    this.mostrarFormularioEjecucion.set(true);
  }

  editarEjecucion(ejecucion: EjecucionPruebaRespuesta, event?: Event): void {
    event?.stopPropagation();
    const codigo = ejecucion.CodigoEjecucionPrueba;
    if (codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar una ejecución sin código.');
      return;
    }
    this.ejecucionEnEdicion.set(codigo);
    this.formularioEjecucion = {
      NombreEjecucionPrueba: ejecucion.NombreEjecucionPrueba,
      Descripcion: ejecucion.Descripcion ?? '',
      CodigoEstadoEjecucion: ejecucion.CodigoEstadoEjecucion === 2 ? 2 : 1,
      ObservacionesGenerales: ejecucion.ObservacionesGenerales ?? '',
    };
    this.mostrarFormularioEjecucion.set(true);
  }

  guardarEjecucion(): void {
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const nombre = this.formularioEjecucion.NombreEjecucionPrueba.trim();
    if (codigoEmpresa === null || !nombre) {
      this.alertaServicio.MostrarAlerta(
        'Escribe el nombre de la ejecución y selecciona una empresa.',
      );
      return;
    }

    const datos: EjecucionPruebaInput = {
      NombreEjecucionPrueba: nombre,
      Descripcion: this.formularioEjecucion.Descripcion.trim() || null,
    };
    const codigo = this.ejecucionEnEdicion();
    if (codigo !== null) {
      datos.CodigoEstadoEjecucion = this.formularioEjecucion.CodigoEstadoEjecucion;
      datos.ObservacionesGenerales = this.formularioEjecucion.ObservacionesGenerales.trim() || null;
    }
    const operacion =
      codigo === null
        ? this.ejecucionesServicio.Crear(datos, codigoEmpresa)
        : this.ejecucionesServicio.Editar(codigo, datos, codigoEmpresa);
    this.procesarGuardado(operacion, () => {
      this.mostrarFormularioEjecucion.set(false);
      if (codigo !== null && this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === codigo) {
        this.ejecucionSeleccionada.update((actual) => (actual ? { ...actual, ...datos } : null));
        this.versionEstadisticas.update((valor) => valor + 1);
      }
    });
  }

  eliminarEjecucion(ejecucion: EjecucionPruebaRespuesta, event?: Event): void {
    event?.stopPropagation();
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigo = ejecucion.CodigoEjecucionPrueba;
    if (codigoEmpresa === null || codigo === undefined) {
      this.alertaServicio.MostrarAlerta(
        'No se puede eliminar la ejecución sin código o empresa seleccionada.',
      );
      return;
    }
    void this.alertaServicio
      .Confirmacion(
        '¿Eliminar ejecución?',
        `Se eliminará "${ejecucion.NombreEjecucionPrueba}" y sus resultados asociados.`,
        'Eliminar',
      )
      .then((confirmado) => {
        if (!confirmado) return;
        this.cargando.set(true);
        this.ejecucionesServicio
          .Eliminar(codigo, codigoEmpresa)
          .pipe(finalize(() => this.cargando.set(false)))
          .subscribe({
            next: (respuesta) => {
              if (this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === codigo) {
                this.ejecucionSeleccionada.set(null);
                this.limpiarIncidencias();
              }
              this.alertaServicio.MostrarExito(respuesta.message);
              this.cargarDatos();
            },
            error: (error: unknown) => this.alertaServicio.MostrarError(error),
          });
      });
  }

  abrirNuevoResultado(): void {
    this.resultadoEnEdicion.set(null);
    this.formularioResultado = { Nombre: '', Estatus: 1 };
    this.mostrarAyudaResultado.set(false);
    this.mostrarFormularioResultado.set(true);
  }

  editarResultado(resultado: ResultadoEjecucion): void {
    if (resultado.CodigoResultadoEjecucion === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar un resultado sin código.');
      return;
    }
    this.resultadoEnEdicion.set(resultado.CodigoResultadoEjecucion);
    this.formularioResultado = {
      Nombre: resultado.Nombre,
      Estatus: resultado.Estatus === 0 ? 0 : 1,
    };
    this.mostrarAyudaResultado.set(false);
    this.mostrarFormularioResultado.set(true);
  }

  alternarAyudaResultado(): void {
    this.mostrarAyudaResultado.update((visible) => !visible);
  }

  guardarResultado(): void {
    if (this.guardandoResultado()) return;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const nombre = this.formularioResultado.Nombre.trim();
    const estatus = this.formularioResultado.Estatus;
    if (
      codigoEmpresa === null ||
      !nombre ||
      nombre.length > 32 ||
      (this.resultadoEnEdicion() !== null && estatus !== 0 && estatus !== 1)
    ) {
      this.alertaServicio.MostrarAlerta(
        'Selecciona una empresa y escribe un nombre válido de hasta 32 caracteres.',
      );
      return;
    }
    const codigo = this.resultadoEnEdicion();
    const operacion =
      codigo === null
        ? this.ejecucionesServicio.CrearResultado({ Nombre: nombre }, codigoEmpresa)
        : this.ejecucionesServicio.EditarResultado(
            codigo,
            { Nombre: nombre, Estatus: estatus },
            codigoEmpresa,
          );
    this.procesarResultado(operacion, codigoEmpresa, () =>
      this.mostrarFormularioResultado.set(false),
    );
  }

  eliminarResultado(resultado: ResultadoEjecucion): void {
    if (this.guardandoResultado()) return;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigo = resultado.CodigoResultadoEjecucion;
    if (codigoEmpresa === null || codigo === undefined) {
      this.alertaServicio.MostrarAlerta(
        'No se puede eliminar el resultado sin código o empresa seleccionada.',
      );
      return;
    }
    void this.alertaServicio
      .Confirmacion(
        '¿Eliminar resultado?',
        `Se eliminará "${resultado.Nombre}" del catálogo.`,
        'Eliminar',
      )
      .then((confirmado) => {
        if (
          !confirmado ||
          this.empresaSeleccionadaServicio.codigoEmpresa() !== codigoEmpresa ||
          this.guardandoResultado()
        )
          return;
        this.procesarResultado(
          this.ejecucionesServicio.EliminarResultado(codigo, codigoEmpresa),
          codigoEmpresa,
        );
      });
  }

  private procesarResultado(
    operacion: Observable<RespuestaCasosPrueba<ResultadoEjecucion>>,
    codigoEmpresa: number,
    alGuardar?: () => void,
  ): void {
    this.guardandoResultado.set(true);
    operacion.pipe(finalize(() => this.guardandoResultado.set(false))).subscribe({
      next: (respuesta) => {
        this.alertaServicio.MostrarExito(respuesta.message);
        if (this.empresaSeleccionadaServicio.codigoEmpresa() !== codigoEmpresa) return;
        alGuardar?.();
        this.versionEstadisticas.update((valor) => valor + 1);
        this.cargarDatos(codigoEmpresa);
      },
      error: (error: unknown) => this.alertaServicio.MostrarError(error),
    });
  }

  abrirSeleccionCasos(): void {
    if (this.validarDetalleEditable()) return;
    this.casosSeleccionados.set(new Set());
    this.carpetasCerradasSeleccion.set(new Set());
    this.mostrarSeleccionCasos.set(true);
  }

  actualizarFiltroNombreCaso(valor: string): void {
    this.filtroNombreCaso.set(valor);
    this.carpetasCerradasEjecucion.set(new Set());
  }

  actualizarFiltroResultadoCaso(valor: number | 'todos' | 'sin-resultado'): void {
    this.filtroResultadoCaso.set(valor);
    this.carpetasCerradasEjecucion.set(new Set());
  }

  alternarCarpetaEjecucion(codigo: number): void {
    const cerradas = new Set(this.carpetasCerradasEjecucion());
    if (cerradas.has(codigo)) cerradas.delete(codigo);
    else cerradas.add(codigo);
    this.carpetasCerradasEjecucion.set(cerradas);
  }

  cantidadDetallesEnCarpeta(codigoCarpeta: number): number {
    const carpetas = new Map(this.gruposDetalles().map((grupo) => [grupo.codigo, grupo]));
    return this.detallesFiltrados().filter((detalle) => {
      let actual =
        detalle.CasoPrueba?.CodigoCarpeta ?? detalle.CasoPrueba?.Carpeta?.CodigoCarpeta ?? null;
      const visitadas = new Set<number>();
      while (actual !== null && !visitadas.has(actual)) {
        if (actual === codigoCarpeta) return true;
        visitadas.add(actual);
        actual = carpetas.get(actual)?.padre ?? null;
      }
      return false;
    }).length;
  }

  casosDirectos(codigoCarpeta: number): CasoPruebaListado[] {
    return this.casosDisponibles().filter((caso) => caso.CodigoCarpeta === codigoCarpeta);
  }

  casosEnCarpeta(codigoCarpeta: number): CasoPruebaListado[] {
    const carpetas = new Map(this.carpetasArbol().map((carpeta) => [carpeta.codigo, carpeta]));
    return this.casosDisponibles().filter((caso) => {
      let actual: number | null = caso.CodigoCarpeta;
      const visitadas = new Set<number>();
      while (actual !== null && !visitadas.has(actual)) {
        if (actual === codigoCarpeta) return true;
        visitadas.add(actual);
        actual = carpetas.get(actual)?.padre ?? null;
      }
      return false;
    });
  }

  cantidadSeleccionada(codigoCarpeta: number): number {
    return this.casosEnCarpeta(codigoCarpeta).filter(
      (caso) =>
        caso.CodigoCasoPrueba !== undefined && this.casosSeleccionados().has(caso.CodigoCasoPrueba),
    ).length;
  }

  seleccionarCarpeta(codigoCarpeta: number, seleccionado: boolean): void {
    const seleccion = new Set(this.casosSeleccionados());
    for (const caso of this.casosEnCarpeta(codigoCarpeta)) {
      if (caso.CodigoCasoPrueba === undefined) continue;
      if (seleccionado) seleccion.add(caso.CodigoCasoPrueba);
      else seleccion.delete(caso.CodigoCasoPrueba);
    }
    this.casosSeleccionados.set(seleccion);
  }

  seleccionarCaso(codigo: number | undefined, seleccionado: boolean): void {
    if (codigo === undefined) return;
    const seleccion = new Set(this.casosSeleccionados());
    if (seleccionado) seleccion.add(codigo);
    else seleccion.delete(codigo);
    this.casosSeleccionados.set(seleccion);
  }

  alternarCarpetaSeleccion(codigo: number): void {
    const cerradas = new Set(this.carpetasCerradasSeleccion());
    if (cerradas.has(codigo)) cerradas.delete(codigo);
    else cerradas.add(codigo);
    this.carpetasCerradasSeleccion.set(cerradas);
  }

  agregarCasosSeleccionados(): void {
    if (this.guardandoSeleccion() || this.validarDetalleEditable()) return;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigoEjecucion = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    if (
      codigoEmpresa === null ||
      codigoEjecucion === undefined ||
      this.casosSeleccionados().size === 0
    ) {
      this.alertaServicio.MostrarAlerta('Selecciona al menos un caso de prueba.');
      return;
    }

    const seleccion = this.casosSeleccionados();
    const codigosCarpeta: number[] = [];
    const cubiertos = new Set<number>();
    for (const carpeta of this.carpetasArbol()) {
      const casos = this.casosDirectos(carpeta.codigo);
      const casosRama = this.casosEnCarpeta(carpeta.codigo);
      if (
        casos.length > 0 &&
        casosRama.every(
          (caso) => caso.CodigoCasoPrueba !== undefined && seleccion.has(caso.CodigoCasoPrueba),
        )
      ) {
        codigosCarpeta.push(carpeta.codigo);
        for (const caso of casos) {
          if (caso.CodigoCasoPrueba !== undefined) cubiertos.add(caso.CodigoCasoPrueba);
        }
      }
    }
    const datos: DetallesMultiplesInput = {
      CodigosCarpeta: codigosCarpeta,
      CodigosCasoPrueba: [...seleccion].filter((codigo) => !cubiertos.has(codigo)),
      IncluirSubcarpetas: false,
    };
    this.guardandoSeleccion.set(true);
    this.ejecucionesServicio
      .AgregarDetallesMultiples(codigoEjecucion, datos, codigoEmpresa)
      .pipe(finalize(() => this.guardandoSeleccion.set(false)))
      .subscribe({
        next: (respuesta) => {
          this.alertaServicio.MostrarExito(respuesta.message);
          if (
            this.empresaSeleccionadaServicio.codigoEmpresa() !== codigoEmpresa ||
            this.ejecucionSeleccionada()?.CodigoEjecucionPrueba !== codigoEjecucion
          )
            return;
          this.mostrarSeleccionCasos.set(false);
          this.resumenAgregados.set(respuesta.data);
          this.cargarEjecucionSeleccionada(codigoEjecucion, codigoEmpresa);
        },
        error: (error: unknown) => this.alertaServicio.MostrarError(error),
      });
  }

  iniciarEjecucion(detalle: DetalleEjecucionRespuesta): void {
    if (!this.esResultadoSinEjecutar(detalle)) {
      this.alertaServicio.MostrarAlerta(
        'Solo puedes iniciar una prueba sin resultado o marcada como no ejecutada.',
      );
      return;
    }
    this.abrirDetalle(detalle, 'ejecucion');
  }

  editarDetalle(detalle: DetalleEjecucionRespuesta): void {
    this.abrirDetalle(detalle, 'edicion');
  }

  verComentarios(detalle: DetalleEjecucionRespuesta): void {
    if (detalle.CodigoEjecucionPruebaDetalle === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede consultar el detalle sin código.');
      return;
    }
    this.limpiarImagenes();
    this.detalleEnEdicion.set(detalle.CodigoEjecucionPruebaDetalle);
    this.formularioDetalle = this.nuevoFormularioDetalle();
    this.formularioDetalle.CodigoCasoPrueba = detalle.CodigoCasoPrueba;
    this.comentarios.set(detalle.Comentarios ?? []);
    this.comentarioEnEdicion.set(null);
    this.nuevoComentario = '';
    this.textoComentarioEditado = '';
    this.soloLecturaComentarios.set(true);
    this.seccionEjecucion.set('comentarios');
    this.limpiarTemporizador();
    this.mostrarFormularioDetalle.set(true);
    this.cargarImagenesComentarios();
  }

  esResultadoSinEjecutar(detalle: DetalleEjecucionRespuesta): boolean {
    const codigo = this.resultadoDetalleActual(detalle);
    if (codigo === null) return true;
    const nombre = this.normalizarResultado(this.nombreResultado(codigo));
    return nombre.includes('NO EJECUT') || nombre.includes('PENDIENT');
  }

  resultadosFormularioDetalle(): ResultadoEjecucion[] {
    return this.modoFormularioDetalle() === 'edicion'
      ? this.resultados()
      : this.resultadosParaEjecucion();
  }

  alternarMenuResultado(): void {
    this.mostrarMenuResultado.update((abierto) => !abierto);
  }

  seleccionarResultadoPrincipal(codigo: number | undefined): void {
    if (codigo === undefined) return;
    this.formularioDetalle.CodigoResultadoEjecucion = codigo;
    this.mostrarMenuResultado.set(false);
  }

  claseResultadoSelector(codigo: number | null): string {
    const clase = this.claseResultadoCodigo(codigo);
    if (clase === 'status-approved') return 'execution-result-approved';
    if (clase === 'status-failed') return 'execution-result-failed';
    if (clase === 'status-blocked') return 'execution-result-blocked';
    if (clase === 'status-omitted') return 'execution-result-omitted';
    if (clase === 'status-not-executed') return 'execution-result-not-executed';
    return 'execution-result-neutral';
  }

  claseIconoResultado(nombre: string): string {
    const clase = this.claseResultado(nombre);
    if (clase === 'status-approved') return 'result-icon-approved';
    if (clase === 'status-failed') return 'result-icon-failed';
    if (clase === 'status-blocked') return 'result-icon-blocked';
    if (clase === 'status-omitted') return 'result-icon-omitted';
    if (clase === 'status-not-executed') return 'result-icon-not-executed';
    return 'result-icon-neutral';
  }

  private abrirDetalle(
    detalle: DetalleEjecucionRespuesta,
    modo: 'ejecucion' | 'edicion',
  ): void {
    if (this.validarDetalleEditable()) return;
    const codigo = detalle.CodigoEjecucionPruebaDetalle;
    if (codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede abrir un resultado sin código.');
      return;
    }
    const caso = this.casos().find(
      (elemento) => elemento.CodigoCasoPrueba === detalle.CodigoCasoPrueba,
    );
    if (!caso) {
      this.alertaServicio.MostrarAlerta('No se encontró el caso de prueba para cargar sus pasos.');
      return;
    }
    this.limpiarImagenes();
    this.soloLecturaComentarios.set(false);
    this.detalleEnEdicion.set(codigo);
    this.comentarios.set(detalle.Comentarios ?? []);
    this.comentarioEnEdicion.set(null);
    this.nuevoComentario = '';
    this.textoComentarioEditado = '';
    this.modoFormularioDetalle.set(modo);
    this.mostrarMenuResultado.set(false);
    this.formularioDetalle = {
      CodigoCasoPrueba: detalle.CodigoCasoPrueba,
      CodigoResultadoEjecucion: this.resultadoEjecucionFormulario(
        detalle.CodigoResultadoEjecucion,
        modo,
      ),
      ResultadoReal: detalle.ResultadoReal ?? '',
      TiempoEjecucionSegundos: detalle.TiempoEjecucionSegundos ?? null,
      Pasos: (detalle.Pasos ?? []).map((paso) => ({
        CodigoCasoPruebaPaso: paso.CodigoCasoPruebaPaso,
        Orden: paso.Orden,
        CodigoResultadoEjecucion: this.resultadoEjecucionFormulario(
          paso.CodigoResultadoEjecucion,
          modo,
        ),
        AccionRealizada: paso.AccionRealizada ?? '',
        ResultadoObtenido: paso.ResultadoObtenido ?? '',
        Comentario: paso.Comentario ?? '',
      })),
    };
    const codigosGuardados = new Set(
      this.formularioDetalle.Pasos.map((paso) => paso.CodigoCasoPruebaPaso),
    );
    const pasosFaltantes = this.crearPasosCaso(caso).filter(
      (paso) => !codigosGuardados.has(paso.CodigoCasoPruebaPaso),
    );
    this.formularioDetalle.Pasos = [...this.formularioDetalle.Pasos, ...pasosFaltantes].sort(
      (a, b) => a.Orden - b.Orden,
    );
    this.seccionEjecucion.set('detalles');
    if (modo === 'ejecucion') {
      this.iniciarTemporizador(0);
    } else {
      this.limpiarTemporizador();
      this.tiempoEjecucionActual.set(this.formularioDetalle.TiempoEjecucionSegundos ?? 0);
    }
    this.mostrarFormularioDetalle.set(true);
  }

  cancelarEjecucion(): void {
    if (this.guardandoComentario()) return;
    if (this.imagenesPendientes().length) {
      this.alertaServicio.MostrarAlerta('Sube o descarta las imágenes pendientes antes de cerrar.');
      return;
    }
    this.limpiarImagenes();
    this.limpiarTemporizador();
    this.mostrarMenuResultado.set(false);
    this.tiempoEjecucionActual.set(this.formularioDetalle.TiempoEjecucionSegundos ?? 0);
    this.seccionEjecucion.set('detalles');
    this.mostrarFormularioDetalle.set(false);
  }

  formatoTiempo(segundos: number): string {
    const total = Math.max(0, Math.floor(segundos));
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const restantes = total % 60;
    return [horas, minutos, restantes].map((parte) => String(parte).padStart(2, '0')).join(':');
  }

  guardarDetalle(): void {
    if (this.guardandoComentario() || this.soloLecturaComentarios()) return;
    if (this.imagenesPendientes().length) {
      this.alertaServicio.MostrarAlerta('Agrega el comentario y sube o descarta las imágenes pendientes antes de guardar.');
      return;
    }
    if (this.comentarioEnEdicion() !== null) {
      this.alertaServicio.MostrarAlerta('Guarda o cancela la edición del comentario antes de continuar.');
      return;
    }
    if (this.validarDetalleEditable()) return;
    const ejecucion = this.ejecucionSeleccionada();
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigoEjecucion = ejecucion?.CodigoEjecucionPrueba;
    const codigoCaso = this.formularioDetalle.CodigoCasoPrueba;
    const codigoResultado = this.formularioDetalle.CodigoResultadoEjecucion;
    const tiempoEjecucion =
      this.modoFormularioDetalle() === 'ejecucion'
        ? this.tiempoTranscurrido()
        : Math.max(0, Math.floor(this.formularioDetalle.TiempoEjecucionSegundos ?? 0));
    if (
      codigoEmpresa === null ||
      codigoEjecucion === undefined ||
      codigoCaso === null ||
      codigoResultado === null
    ) {
      this.alertaServicio.MostrarAlerta('Selecciona el caso y el resultado para guardar.');
      return;
    }
    const caso = this.casos().find((elemento) => elemento.CodigoCasoPrueba === codigoCaso);
    if (!caso) {
      this.alertaServicio.MostrarAlerta('No se encontró el caso de prueba seleccionado.');
      return;
    }
    if (this.formularioDetalle.Pasos.some((paso) => paso.CodigoResultadoEjecucion === null)) {
      this.alertaServicio.MostrarAlerta('Selecciona un resultado para cada paso.');
      return;
    }
    if (
      this.formularioDetalle.Pasos.some(
        (paso) => !Number.isInteger(paso.CodigoCasoPruebaPaso) || paso.CodigoCasoPruebaPaso <= 0,
      )
    ) {
      this.alertaServicio.MostrarAlerta(
        'Uno o más pasos no tienen un código válido para registrar su resultado.',
      );
      return;
    }

    const pasos: PasoEjecucionInput[] = this.formularioDetalle.Pasos.map((paso) => ({
      CodigoCasoPruebaPaso: paso.CodigoCasoPruebaPaso,
      Orden: paso.Orden,
      CodigoResultadoEjecucion: paso.CodigoResultadoEjecucion!,
      AccionRealizada: paso.AccionRealizada.trim() || null,
      ResultadoObtenido: paso.ResultadoObtenido.trim() || null,
      Comentario: paso.Comentario.trim() || null,
    }));
    const datos: DetalleEjecucionInput = {
      CodigoCasoPrueba: codigoCaso,
      CodigoResultadoEjecucion: codigoResultado,
      ResultadoReal: this.formularioDetalle.ResultadoReal.trim() || null,
      TiempoEjecucionSegundos: tiempoEjecucion,
    };
    if (pasos.length > 0) datos.Pasos = pasos;
    const comentarioPendiente = this.nuevoComentario.trim();
    if (comentarioPendiente) datos.Comentarios = [comentarioPendiente];

    const codigoDetalle = this.detalleEnEdicion();
    const operacion =
      codigoDetalle === null
        ? this.ejecucionesServicio.AgregarDetalle(codigoEjecucion, datos, codigoEmpresa)
        : this.ejecucionesServicio.EditarDetalle(
            codigoEjecucion,
            codigoDetalle,
            datos,
            codigoEmpresa,
          );
    this.procesarGuardado(
      operacion,
      () => {
        this.formularioDetalle.TiempoEjecucionSegundos = tiempoEjecucion;
        this.limpiarTemporizador();
        this.limpiarImagenes();
        this.mostrarFormularioDetalle.set(false);
        this.seccionEjecucion.set('detalles');
        this.cargarEjecucionSeleccionada(codigoEjecucion, codigoEmpresa);
      },
      false,
    );
  }

  puedeModificarComentario(comentario: ComentarioEjecucionDetalleRespuesta): boolean {
    const usuario = this.loginServicio.ObtenerUsuario();
    return !this.finalizada() && !this.soloLecturaComentarios() && comentario.CodigoComentario !== undefined &&
      (usuario?.SuperAdmin === 1 ||
        (usuario?.CodigoUsuario != null && usuario.CodigoUsuario === comentario.CodigoUsuario));
  }

  editarComentario(comentario: ComentarioEjecucionDetalleRespuesta): void {
    if (!this.puedeModificarComentario(comentario) || this.guardandoComentario() ||
        this.comentarioEnEdicion() !== null) return;
    this.comentarioEnEdicion.set(comentario.CodigoComentario!);
    this.textoComentarioEditado = comentario.Texto;
  }

  cancelarEdicionComentario(): void {
    this.comentarioEnEdicion.set(null);
    this.textoComentarioEditado = '';
  }

  agregarComentario(): void {
    if (this.comentarioImagenesPendientes() !== null) {
      this.alertaServicio.MostrarAlerta('Sube o descarta las imágenes pendientes antes de agregar otro comentario.');
      return;
    }
    const texto = this.nuevoComentario.trim();
    if (!texto) {
      this.alertaServicio.MostrarAlerta('Escribe un comentario antes de agregarlo.');
      return;
    }
    const codigosAnteriores = new Set(this.comentarios().map((comentario) => comentario.CodigoComentario));
    this.procesarComentario(
      (ejecucion, detalle, empresa) =>
        this.ejecucionesServicio.AgregarComentario(ejecucion, detalle, texto, empresa),
      (comentarios) => {
        this.nuevoComentario = '';
        if (!this.imagenesPendientes().length) return;
        const usuario = this.loginServicio.ObtenerUsuario();
        const creados = comentarios.filter((comentario) =>
          comentario.CodigoComentario !== undefined &&
          !codigosAnteriores.has(comentario.CodigoComentario) &&
          comentario.CodigoUsuario === usuario?.CodigoUsuario && comentario.Texto === texto);
        if (creados.length !== 1) {
          this.comentarioImagenesPendientes.set(-1);
          this.alertaServicio.MostrarError(new Error('Se guardó el comentario, pero no se pudo identificar. Selecciona su botón para adjuntar las imágenes pendientes.'));
          return;
        }
        this.comentarioImagenesPendientes.set(creados[0].CodigoComentario!);
        this.subirImagenesPendientes();
      },
      () => {
        this.nuevoComentario = '';
        if (this.imagenesPendientes().length) this.comentarioImagenesPendientes.set(-1);
      },
    );
  }

  seleccionarImagenes(evento: Event, comentario: ComentarioEjecucionDetalleRespuesta | null = null): void {
    const input = evento.target as HTMLInputElement;
    this.agregarImagenes(Array.from(input.files ?? []), comentario);
    input.value = '';
  }

  pegarImagenes(evento: ClipboardEvent, comentario: ComentarioEjecucionDetalleRespuesta | null = null): void {
    const archivos = Array.from(evento.clipboardData?.items ?? [])
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile()).filter((archivo): archivo is File => archivo !== null);
    if (archivos.length) {
      evento.preventDefault();
      this.agregarImagenes(archivos, comentario);
    }
  }

  private agregarImagenes(archivos: File[], comentario: ComentarioEjecucionDetalleRespuesta | null): void {
    if (this.guardandoComentario() || this.finalizada() || this.soloLecturaComentarios()) return;
    if (comentario && !this.puedeModificarComentario(comentario)) return;
    const codigo = comentario?.CodigoComentario ?? null;
    const pendiente = this.comentarioImagenesPendientes();
    if ((pendiente !== null && pendiente !== codigo) ||
        (this.imagenesPendientes().length > 0 && pendiente === null && codigo !== null)) {
      this.alertaServicio.MostrarAlerta('Termina o descarta las imágenes pendientes antes de adjuntar otras.');
      return;
    }
    const permitidos = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const validos = archivos.filter((archivo) => permitidos.includes(archivo.type) && archivo.size <= 5 * 1024 * 1024 && archivo.size > 0);
    if (validos.length !== archivos.length) {
      this.alertaServicio.MostrarAlerta('Solo se permiten imágenes JPEG, PNG, GIF o WebP de hasta 5 MB.');
    }
    if (!validos.length) return;
    this.imagenesPendientes.update((actuales) => [...actuales, ...validos]);
    if (codigo !== null) {
      this.comentarioImagenesPendientes.set(codigo);
      this.subirImagenesPendientes();
    }
  }

  asignarImagenesPendientes(comentario: ComentarioEjecucionDetalleRespuesta): void {
    if (this.comentarioImagenesPendientes() !== -1 || !this.puedeModificarComentario(comentario)) return;
    this.comentarioImagenesPendientes.set(comentario.CodigoComentario!);
    this.subirImagenesPendientes();
  }

  descartarImagenesPendientes(): void {
    if (this.guardandoComentario()) return;
    this.imagenesPendientes.set([]);
    this.comentarioImagenesPendientes.set(null);
  }

  subirImagenesPendientes(): void {
    const codigo = this.comentarioImagenesPendientes();
    const archivo = this.imagenesPendientes()[0];
    if (codigo === null || codigo < 0 || !archivo || this.guardandoComentario()) return;
    this.procesarComentario(
      (ejecucion, detalle, empresa) =>
        this.ejecucionesServicio.SubirImagenComentario(ejecucion, detalle, codigo, archivo, empresa),
      () => {
        this.imagenesPendientes.update((actuales) => actuales.slice(1));
        if (this.imagenesPendientes().length) this.subirImagenesPendientes();
        else this.comentarioImagenesPendientes.set(null);
      },
    );
  }

  verImagen(comentario: ComentarioEjecucionDetalleRespuesta, imagen: number): void {
    const ejecucion = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    const detalle = this.detalleEnEdicion();
    const empresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigo = comentario.CodigoComentario;
    if (ejecucion === undefined || detalle === null || empresa === null || codigo === undefined ||
        this.imagenesCargando().has(imagen) || this.urlsImagenes().has(imagen)) return;
    this.imagenesFallidas.update((actual) => {
      const siguiente = new Set(actual); siguiente.delete(imagen); return siguiente;
    });
    this.imagenesCargando.update((actual) => new Set(actual).add(imagen));
    const solicitud = this.ejecucionesServicio.ObtenerImagenComentario(ejecucion, detalle, codigo, imagen, empresa)
      .pipe(finalize(() => this.imagenesCargando.update((actual) => {
        const siguiente = new Set(actual); siguiente.delete(imagen); return siguiente;
      })))
      .subscribe({
        next: (blob) => {
          if (!this.mostrarFormularioDetalle() || this.detalleEnEdicion() !== detalle ||
              this.empresaSeleccionadaServicio.codigoEmpresa() !== empresa ||
              this.ejecucionSeleccionada()?.CodigoEjecucionPrueba !== ejecucion ||
              !this.comentarios().some((c) => c.CodigoComentario === codigo &&
                c.Imagenes?.some((i) => i.CodigoComentarioImagen === imagen))) return;
          const url = URL.createObjectURL(blob);
          this.urlsImagenes.update((actual) => new Map(actual).set(imagen, url));
        },
        error: (error: unknown) => {
          this.imagenesFallidas.update((actual) => new Set(actual).add(imagen));
          this.alertaServicio.MostrarError(error, 'No se pudo cargar la imagen');
        },
      });
    this.solicitudesImagenes.add(solicitud);
  }

  eliminarImagen(comentario: ComentarioEjecucionDetalleRespuesta, imagen: number): void {
    if (!this.puedeModificarComentario(comentario) || this.guardandoComentario()) return;
    const codigo = comentario.CodigoComentario!;
    const detalle = this.detalleEnEdicion();
    const ejecucion = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    const empresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    void this.alertaServicio.Confirmacion('¿Eliminar imagen?', 'La imagen dejará de aparecer en el comentario.', 'Eliminar')
      .then((confirmado) => {
        if (!confirmado || !this.mostrarFormularioDetalle() || this.detalleEnEdicion() !== detalle ||
            this.ejecucionSeleccionada()?.CodigoEjecucionPrueba !== ejecucion ||
            this.empresaSeleccionadaServicio.codigoEmpresa() !== empresa ||
            !this.puedeModificarComentario(comentario)) return;
        this.procesarComentario(
          (e, d, emp) => this.ejecucionesServicio.EliminarImagenComentario(e, d, codigo, imagen, emp),
          () => {},
        );
      });
  }

  private limpiarImagenes(): void {
    this.solicitudesImagenes.unsubscribe();
    this.solicitudesImagenes = new Subscription();
    this.urlsImagenes().forEach((url) => URL.revokeObjectURL(url));
    this.urlsImagenes.set(new Map());
    this.imagenesCargando.set(new Set());
    this.imagenesFallidas.set(new Set());
    this.imagenesPendientes.set([]);
    this.comentarioImagenesPendientes.set(null);
  }

  mostrarComentarios(): void {
    this.mostrarMenuResultado.set(false);
    this.seccionEjecucion.set('comentarios');
    this.cargarImagenesComentarios();
  }

  private cargarImagenesComentarios(): void {
    for (const comentario of this.comentarios()) {
      for (const imagen of comentario.Imagenes ?? []) {
        if (!this.imagenesFallidas().has(imagen.CodigoComentarioImagen)) {
          this.verImagen(comentario, imagen.CodigoComentarioImagen);
        }
      }
    }
  }

  private actualizarImagenes(comentarios: ComentarioEjecucionDetalleRespuesta[]): void {
    const existentes = new Set(comentarios.flatMap((comentario) =>
      (comentario.Imagenes ?? []).map((imagen) => imagen.CodigoComentarioImagen)));
    const urls = new Map(this.urlsImagenes());
    urls.forEach((url, codigo) => {
      if (!existentes.has(codigo)) { URL.revokeObjectURL(url); urls.delete(codigo); }
    });
    this.urlsImagenes.set(urls);
  }

  guardarComentarioEditado(comentario: ComentarioEjecucionDetalleRespuesta): void {
    if (!this.puedeModificarComentario(comentario) ||
        this.comentarioEnEdicion() !== comentario.CodigoComentario) return;
    const texto = this.textoComentarioEditado.trim();
    if (!texto) {
      this.alertaServicio.MostrarAlerta('El comentario no puede estar vacío.');
      return;
    }
    const codigo = comentario.CodigoComentario;
    if (codigo === undefined) return;
    this.procesarComentario(
      (ejecucion, detalle, empresa) =>
        this.ejecucionesServicio.EditarComentario(ejecucion, detalle, codigo, texto, empresa),
      () => this.cancelarEdicionComentario(),
    );
  }

  eliminarComentario(comentario: ComentarioEjecucionDetalleRespuesta): void {
    if (!this.puedeModificarComentario(comentario) || this.guardandoComentario()) return;
    const codigo = comentario.CodigoComentario;
    if (this.comentarioImagenesPendientes() === codigo) {
      this.alertaServicio.MostrarAlerta('Sube o descarta las imágenes pendientes antes de eliminar el comentario.');
      return;
    }
    const detalleActual = this.detalleEnEdicion();
    const ejecucionActual = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    const empresaActual = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (codigo === undefined) return;
    void this.alertaServicio.Confirmacion(
      '¿Eliminar comentario?', 'Esta acción quitará el comentario del historial.', 'Eliminar',
    ).then((confirmado) => {
      if (!confirmado || this.detalleEnEdicion() !== detalleActual ||
          this.ejecucionSeleccionada()?.CodigoEjecucionPrueba !== ejecucionActual ||
          this.empresaSeleccionadaServicio.codigoEmpresa() !== empresaActual ||
          !this.mostrarFormularioDetalle() || !this.puedeModificarComentario(comentario)) return;
      this.procesarComentario(
        (ejecucion, detalle, empresa) =>
          this.ejecucionesServicio.EliminarComentario(ejecucion, detalle, codigo, empresa),
        () => {
          if (this.comentarioEnEdicion() === codigo) this.cancelarEdicionComentario();
        },
      );
    });
  }

  private procesarComentario(
    crearOperacion: (ejecucion: number, detalle: number, empresa: number) =>
      Observable<RespuestaCasosPrueba<DetalleEjecucionRespuesta>>,
    alGuardar: (comentarios: ComentarioEjecucionDetalleRespuesta[]) => void,
    respuestaInvalida?: () => void,
  ): void {
    if (this.guardandoComentario() || this.cargando() || this.soloLecturaComentarios() || this.validarDetalleEditable()) return;
    const ejecucion = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    const detalle = this.detalleEnEdicion();
    const empresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (ejecucion === undefined || detalle === null || empresa === null) {
      this.alertaServicio.MostrarAlerta('No se puede guardar el comentario sin el contexto de ejecución.');
      return;
    }
    this.guardandoComentario.set(true);
    let guardados: ComentarioEjecucionDetalleRespuesta[] | null = null;
    crearOperacion(ejecucion, detalle, empresa)
      .pipe(finalize(() => {
        this.guardandoComentario.set(false);
        if (guardados !== null) alGuardar(guardados);
      }))
      .subscribe({
        next: (respuesta) => {
          if (this.empresaSeleccionadaServicio.codigoEmpresa() !== empresa ||
              this.ejecucionSeleccionada()?.CodigoEjecucionPrueba !== ejecucion ||
              this.detalleEnEdicion() !== detalle || !this.mostrarFormularioDetalle()) return;
          if (!Array.isArray(respuesta.data?.Comentarios)) {
            respuestaInvalida?.();
            this.alertaServicio.MostrarError(new Error('La respuesta no incluye los comentarios actualizados.'));
            return;
          }
          this.comentarios.set(respuesta.data.Comentarios);
          this.actualizarImagenes(respuesta.data.Comentarios);
          if (this.seccionEjecucion() === 'comentarios') this.cargarImagenesComentarios();
          this.ejecucionSeleccionada.update((actual) => actual ? {
            ...actual,
            Detalles: actual.Detalles?.map((elemento) =>
              elemento.CodigoEjecucionPruebaDetalle === detalle
                ? { ...elemento, Comentarios: respuesta.data.Comentarios }
                : elemento),
          } : actual);
          guardados = respuesta.data.Comentarios;
        },
        error: (error: unknown) => this.alertaServicio.MostrarError(error),
      });
  }

  eliminarDetalle(detalle: DetalleEjecucionRespuesta): void {
    if (this.validarDetalleEditable()) return;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigoEjecucion = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    const codigoDetalle = detalle.CodigoEjecucionPruebaDetalle;
    if (codigoEmpresa === null || codigoEjecucion === undefined || codigoDetalle === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede eliminar el resultado sin sus códigos.');
      return;
    }
    void this.alertaServicio
      .Confirmacion(
        '¿Quitar resultado?',
        `Se quitará "${detalle.CasoPrueba?.Titulo ?? 'el caso'}" de esta ejecución.`,
        'Quitar',
      )
      .then((confirmado) => {
        if (!confirmado) return;
        this.cargandoDetalle.set(true);
        this.ejecucionesServicio
          .EliminarDetalle(codigoEjecucion, codigoDetalle, codigoEmpresa)
          .pipe(finalize(() => this.cargandoDetalle.set(false)))
          .subscribe({
            next: (respuesta) => {
              this.alertaServicio.MostrarExito(respuesta.message);
              this.cargarEjecucionSeleccionada(codigoEjecucion, codigoEmpresa);
            },
            error: (error: unknown) => this.alertaServicio.MostrarError(error),
          });
      });
  }

  resultadoDetalleActual(detalle: DetalleEjecucionRespuesta): number | null {
    const codigo = detalle.CodigoEjecucionPruebaDetalle;
    if (codigo !== undefined && this.estadosDetallePendientes().has(codigo)) {
      return this.estadosDetallePendientes().get(codigo) ?? null;
    }
    const codigoGuardado =
      detalle.CodigoResultadoEjecucion ?? detalle.Resultado?.CodigoResultadoEjecucion;
    if (codigoGuardado !== undefined) return codigoGuardado;
    const nombreGuardado = detalle.Resultado?.Nombre;
    return (
      this.resultados().find((resultado) => resultado.Nombre === nombreGuardado)
        ?.CodigoResultadoEjecucion ?? null
    );
  }

  estadoDetalleGuardando(detalle: DetalleEjecucionRespuesta): boolean {
    const codigo = detalle.CodigoEjecucionPruebaDetalle;
    return codigo !== undefined && this.estadosDetalleGuardando().has(codigo);
  }

  puedeCrearIncidencia(detalle: DetalleEjecucionRespuesta): boolean {
    const usuario = this.loginServicio.ObtenerUsuario();
    return (tienePermiso(usuario, 'EjecucionPrueba', 'CrearIncidencia') ||
      tienePermiso(usuario, 'Incidencia', 'CrearIncidencia')) &&
      detalle.CodigoEjecucionPruebaDetalle !== undefined &&
      !this.estadoDetalleGuardando(detalle) &&
      this.claseResultado(detalle.Resultado?.Nombre ?? this.nombreResultado(detalle.CodigoResultadoEjecucion ?? undefined)) === 'status-failed';
  }

  parametrosIncidencia(detalle: DetalleEjecucionRespuesta): object {
    return {
      empresa: this.empresaSeleccionadaServicio.codigoEmpresa(),
      ejecucion: this.ejecucionSeleccionada()?.CodigoEjecucionPrueba,
      detalle: detalle.CodigoEjecucionPruebaDetalle,
    };
  }

  cambiarEstadoDetalle(detalle: DetalleEjecucionRespuesta, codigoResultado: number | null): void {
    if (
      codigoResultado === null ||
      !Number.isInteger(codigoResultado) ||
      this.validarDetalleEditable()
    )
      return;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigoEjecucion = this.ejecucionSeleccionada()?.CodigoEjecucionPrueba;
    const codigoDetalle = detalle.CodigoEjecucionPruebaDetalle;
    if (codigoEmpresa === null || codigoEjecucion === undefined || codigoDetalle === undefined) {
      this.alertaServicio.MostrarAlerta(
        'No se puede actualizar el estado sin los códigos de ejecución, detalle y empresa.',
      );
      return;
    }
    if (
      this.estadosDetalleGuardando().has(codigoDetalle) ||
      this.resultadoDetalleActual(detalle) === codigoResultado
    )
      return;

    this.estadosDetallePendientes.update((estados) =>
      new Map(estados).set(codigoDetalle, codigoResultado),
    );
    this.estadosDetalleGuardando.update((codigos) => new Set(codigos).add(codigoDetalle));
    this.ejecucionesServicio
      .EditarDetalle(
        codigoEjecucion,
        codigoDetalle,
        { CodigoResultadoEjecucion: codigoResultado },
        codigoEmpresa,
      )
      .pipe(
        finalize(() => {
          this.estadosDetalleGuardando.update((codigos) => {
            const siguientes = new Set(codigos);
            siguientes.delete(codigoDetalle);
            return siguientes;
          });
          this.estadosDetallePendientes.update((estados) => {
            const siguientes = new Map(estados);
            siguientes.delete(codigoDetalle);
            return siguientes;
          });
        }),
      )
      .subscribe({
        next: () => {
          if (
            this.empresaSeleccionadaServicio.codigoEmpresa() === codigoEmpresa &&
            this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === codigoEjecucion
          ) {
            this.actualizarResultadoDetalleEnVista(codigoEjecucion, codigoDetalle, codigoResultado);
            this.versionEstadisticas.update((valor) => valor + 1);
          }
        },
        error: (error: unknown) => this.alertaServicio.MostrarError(error),
      });
  }

  nombreResultado(codigo: number | undefined): string {
    if (codigo === undefined) return 'Sin resultado';
    return (
      this.resultados().find((resultado) => resultado.CodigoResultadoEjecucion === codigo)
        ?.Nombre ?? 'Sin resultado'
    );
  }

  iconoResultado(nombre: string): string {
    const normalizado = this.normalizarResultado(nombre);
    if (normalizado.includes('APROB') || normalizado.includes('PASA')) return '✓';
    if (normalizado.includes('FALL') || normalizado.includes('ERROR')) return '×';
    if (normalizado.includes('BLOQUE')) return '!';
    if (normalizado.includes('OMIT')) return '↗';
    return '◌';
  }

  resultadosParaEjecucion(): ResultadoEjecucion[] {
    return this.resultados().filter((resultado) => this.esResultadoCapturable(resultado.Nombre));
  }

  claseResultado(nombre: string | null | undefined): string {
    const normalizado = this.normalizarResultado(nombre ?? '');
    if (normalizado.includes('APROB') || normalizado.includes('PASA')) return 'status-approved';
    if (normalizado.includes('FALL') || normalizado.includes('ERROR')) return 'status-failed';
    if (normalizado.includes('BLOQUE')) return 'status-blocked';
    if (normalizado.includes('NO EJECUT') || normalizado.includes('PENDIENT')) {
      return 'status-not-executed';
    }
    if (normalizado.includes('OMIT')) return 'status-omitted';
    return 'status-neutral';
  }

  claseTextoResultado(nombre: string | null | undefined): string {
    const clase = this.claseResultado(nombre);
    if (clase === 'status-approved') return 'status-text-approved';
    if (clase === 'status-failed') return 'status-text-failed';
    return 'status-text-neutral';
  }

  claseResultadoCodigo(codigo: number | null): string {
    const nombre = this.resultados().find(
      (resultado) => resultado.CodigoResultadoEjecucion === codigo,
    )?.Nombre;
    return this.claseResultado(nombre);
  }

  private esResultadoCapturable(nombre: string): boolean {
    const normalizado = this.normalizarResultado(nombre);
    return (
      normalizado.includes('APROB') ||
      normalizado.includes('PASA') ||
      normalizado.includes('FALL') ||
      normalizado.includes('ERROR')
    );
  }

  private resultadoEjecucionFormulario(
    codigo: number | null | undefined,
    modo: 'ejecucion' | 'edicion',
  ): number | null {
    if (codigo == null) return null;
    const resultado = this.resultados().find(
      (elemento) => elemento.CodigoResultadoEjecucion === codigo,
    );
    if (!resultado) return null;
    return modo === 'edicion' || this.esResultadoCapturable(resultado.Nombre) ? codigo : null;
  }

  private normalizarResultado(nombre: string): string {
    return nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLocaleUpperCase();
  }

  pasoCompletado(paso: PasoDetalleFormulario): boolean {
    const nombreResultado = this.normalizarResultado(
      this.nombreResultado(paso.CodigoResultadoEjecucion ?? undefined),
    );
    const sinEjecutar =
      nombreResultado.includes('NO EJECUT') || nombreResultado.includes('PENDIENT');
    return (
      (paso.CodigoResultadoEjecucion !== null && !sinEjecutar) ||
      Boolean(
        paso.AccionRealizada.trim() || paso.ResultadoObtenido.trim() || paso.Comentario.trim(),
      )
    );
  }

  pasosCompletados(): number {
    return this.formularioDetalle.Pasos.filter((paso) => this.pasoCompletado(paso)).length;
  }

  progresoPasos(): number {
    const total = this.formularioDetalle.Pasos.length;
    return total === 0 ? 0 : Math.round((this.pasosCompletados() / total) * 100);
  }

  nombreAccionPaso(codigoCaso: number | null, codigoPaso: number): string {
    const caso = this.casos().find((elemento) => elemento.CodigoCasoPrueba === codigoCaso);
    return caso?.Pasos?.find((paso) => paso.CodigoCasoPruebaPaso === codigoPaso)?.Accion ?? 'Paso';
  }

  nombreCasoSeleccionado(): string {
    return (
      this.casos().find((caso) => caso.CodigoCasoPrueba === this.formularioDetalle.CodigoCasoPrueba)
        ?.Titulo ?? 'Caso de prueba'
    );
  }

  precondicionesCasoSeleccionado(): string | null | undefined {
    return this.casos().find((caso) => caso.CodigoCasoPrueba === this.formularioDetalle.CodigoCasoPrueba)
      ?.Precondiciones;
  }

  nombreEstadoEjecucion(codigo: number | undefined): string {
    return codigo === 2 ? 'Finalizada' : 'En progreso';
  }

  textoFecha(fecha: Date | string | null | undefined): string {
    if (!fecha) return '—';
    const fechaValida = new Date(fecha);
    return Number.isNaN(fechaValida.getTime()) ? '—' : fechaValida.toLocaleString();
  }

  private ordenarCarpetas(carpetas: Omit<FilaCarpeta, 'profundidad'>[]): FilaCarpeta[] {
    const porPadre = new Map<number | null, Omit<FilaCarpeta, 'profundidad'>[]>();
    for (const carpeta of carpetas) {
      const hermanas = porPadre.get(carpeta.padre) ?? [];
      hermanas.push(carpeta);
      porPadre.set(carpeta.padre, hermanas);
    }
    const ordenadas: FilaCarpeta[] = [];
    const visitadas = new Set<number>();
    const agregar = (carpeta: Omit<FilaCarpeta, 'profundidad'>, profundidad: number): void => {
      if (visitadas.has(carpeta.codigo)) return;
      visitadas.add(carpeta.codigo);
      ordenadas.push({ ...carpeta, profundidad });
      for (const hija of porPadre.get(carpeta.codigo) ?? []) agregar(hija, profundidad + 1);
    };
    for (const raiz of porPadre.get(null) ?? []) agregar(raiz, 0);
    for (const carpeta of carpetas) agregar(carpeta, 0);
    return ordenadas;
  }

  private crearPasosCaso(caso: CasoPruebaListado): PasoDetalleFormulario[] {
    return (caso.Pasos ?? []).map((paso) => ({
      CodigoCasoPruebaPaso: paso.CodigoCasoPruebaPaso ?? 0,
      Orden: paso.Orden,
      CodigoResultadoEjecucion: null,
      AccionRealizada: '',
      ResultadoObtenido: '',
      Comentario: '',
    }));
  }

  private validarDetalleEditable(): boolean {
    if (!this.ejecucionSeleccionada()) {
      this.alertaServicio.MostrarAlerta(
        'Selecciona una ejecución antes de administrar sus resultados.',
      );
      return true;
    }
    if (this.finalizada()) {
      this.alertaServicio.MostrarAlerta(
        'No se pueden modificar resultados de una ejecución finalizada.',
      );
      return true;
    }
    if (this.resultados().length === 0) {
      if (this.errorCarga()) {
        this.alertaServicio.MostrarAlerta(
          'No se pudieron cargar las ejecuciones y sus catálogos. Reintenta la carga.',
        );
        return true;
      }
      if (this.cargando()) {
        this.alertaServicio.MostrarAlerta('Espera a que termine la carga de los resultados.');
        return true;
      }
      this.alertaServicio.MostrarAlerta(
        'El catálogo de resultados está vacío. Agrega resultados desde Administrar resultados.',
      );
      return true;
    }
    return false;
  }

  private cargarEjecucionSeleccionada(codigo: number, codigoEmpresa: number): void {
    if (this.empresaSeleccionadaServicio.codigoEmpresa() === codigoEmpresa &&
        this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === codigo) {
      this.versionEstadisticas.update((valor) => valor + 1);
    }
    this.cargandoDetalle.set(true);
    this.ejecucionesServicio
      .Obtener(codigo, codigoEmpresa)
      .pipe(finalize(() => this.cargandoDetalle.set(false)))
      .subscribe({
        next: (respuesta) => {
          if (
            this.empresaSeleccionadaServicio.codigoEmpresa() !== codigoEmpresa ||
            this.ejecucionSeleccionada()?.CodigoEjecucionPrueba !== codigo
          )
            return;
          this.ejecucionSeleccionada.set(respuesta.data);
          this.ejecuciones.update((elementos) =>
            elementos.map((elemento) =>
              elemento.CodigoEjecucionPrueba === codigo ? respuesta.data : elemento,
            ),
          );
        },
        error: (error: unknown) => this.alertaServicio.MostrarError(error),
      });
  }

  private actualizarResultadoDetalleEnVista(
    codigoEjecucion: number,
    codigoDetalle: number,
    codigoResultado: number,
  ): void {
    const resultado = this.resultados().find(
      (elemento) => elemento.CodigoResultadoEjecucion === codigoResultado,
    );
    const actualizar = (elemento: EjecucionPruebaRespuesta): EjecucionPruebaRespuesta => ({
      ...elemento,
      Detalles: (elemento.Detalles ?? []).map((detalle) =>
        detalle.CodigoEjecucionPruebaDetalle === codigoDetalle
          ? {
              ...detalle,
              CodigoResultadoEjecucion: codigoResultado,
              ...(resultado
                ? {
                    Resultado: {
                      CodigoResultadoEjecucion: codigoResultado,
                      Nombre: resultado.Nombre,
                    },
                  }
                : {}),
            }
          : detalle,
      ),
    });
    this.ejecucionSeleccionada.update((elemento) =>
      elemento?.CodigoEjecucionPrueba === codigoEjecucion ? actualizar(elemento) : elemento,
    );
    this.ejecuciones.update((elementos) =>
      elementos.map((elemento) =>
        elemento.CodigoEjecucionPrueba === codigoEjecucion ? actualizar(elemento) : elemento,
      ),
    );
  }

  private procesarGuardado<T>(
    operacion: Observable<RespuestaCasosPrueba<T>>,
    alGuardar: () => void,
    recargarListado = true,
  ): void {
    this.cargando.set(true);
    operacion.pipe(finalize(() => this.cargando.set(false))).subscribe({
      next: (respuesta) => {
        this.alertaServicio.MostrarExito(respuesta.message);
        alGuardar();
        if (recargarListado) this.cargarDatos();
      },
      error: (error: unknown) => this.alertaServicio.MostrarError(error),
    });
  }

  private nuevoFormularioEjecucion(): FormularioEjecucion {
    return {
      NombreEjecucionPrueba: '',
      Descripcion: '',
      CodigoEstadoEjecucion: 1,
      ObservacionesGenerales: '',
    };
  }

  private nuevoFormularioDetalle(): FormularioDetalle {
    return {
      CodigoCasoPrueba: null,
      CodigoResultadoEjecucion: null,
      ResultadoReal: '',
      TiempoEjecucionSegundos: null,
      Pasos: [],
    };
  }

  private iniciarTemporizador(segundosGuardados: number | null | undefined): void {
    this.limpiarTemporizador();
    this.tiempoBaseEjecucion = Math.max(0, Math.floor(segundosGuardados ?? 0));
    this.inicioTemporizador = Date.now();
    this.tiempoEjecucionActual.set(this.tiempoBaseEjecucion);
    this.intervaloEjecucion = setInterval(() => {
      this.tiempoEjecucionActual.set(this.tiempoTranscurrido());
    }, 1000);
  }

  private tiempoTranscurrido(): number {
    if (this.inicioTemporizador === 0) return this.tiempoEjecucionActual();
    return (
      this.tiempoBaseEjecucion +
      Math.max(0, Math.floor((Date.now() - this.inicioTemporizador) / 1000))
    );
  }

  private limpiarTemporizador(): void {
    if (this.intervaloEjecucion !== null) {
      clearInterval(this.intervaloEjecucion);
      this.intervaloEjecucion = null;
    }
    if (this.inicioTemporizador !== 0) {
      this.tiempoEjecucionActual.set(this.tiempoTranscurrido());
      this.inicioTemporizador = 0;
    }
  }
}
