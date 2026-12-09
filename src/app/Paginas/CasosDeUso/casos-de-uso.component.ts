import { Component, computed, effect, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  finalize,
  forkJoin,
  from,
  map,
  mergeMap,
  Observable,
  of,
  switchMap,
  toArray,
} from 'rxjs';
import {
  CasosPruebaServicio,
  CasoPruebaListado,
  CasoPruebaPasoInput,
  CasoPruebaRespuesta,
  DatosCasoPrueba,
  RespuestaCasosPrueba,
} from '../../Servicios/Api/CasosPruebaServicio';
import { Carpeta } from '../../Modelos/Carpeta';
import { CasoPrueba } from '../../Modelos/CasoPrueba';
import { EstadoCaso } from '../../Modelos/EstadoCaso';
import { Prioridad } from '../../Modelos/Prioridad';
import { TipoPrueba } from '../../Modelos/TipoPrueba';
import {
  DetalleEjecucionRespuesta,
  EjecucionPruebaRespuesta,
  EjecucionesPruebaServicio,
} from '../../Servicios/Api/EjecucionesPruebaServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';

type VistaCasos = 'casos' | 'carpetas' | 'catalogos';
type CatalogoActivo = 'tipos' | 'prioridades' | 'estados';
interface FormularioCatalogo {
  nombre: string;
  orden: number;
  estatus: number;
}

interface OpcionAyudaCatalogo {
  valor: string;
  significado: string;
}

interface AyudaCatalogo {
  titulo: string;
  pregunta: string;
  opciones: OpcionAyudaCatalogo[];
}

type FormularioCasoPrueba = Omit<
  Partial<CasoPrueba>,
  'Estatus' | 'Etiquetas' | 'Descripcion' | 'EsAutomatizado'
> & {
  Pasos: CasoPruebaPasoInput[];
};

@Component({
  selector: 'app-casos-de-prueba',
  imports: [FormsModule],
  templateUrl: './casos-de-uso.component.html',
  styleUrls: ['./casos-de-uso.component.css', './casos-de-uso.responsive.css'],
})
export class CasosPruebaComponent {
  readonly TipoPlantilla = { Tradicional: 1, Bdd: 2 } as const;
  readonly vistaActual = signal<VistaCasos>('casos');
  readonly catalogoActivo = signal<CatalogoActivo>('tipos');
  readonly carpetas = signal<Carpeta[]>([]);
  readonly carpetasOrdenadas = computed(() => this.ordenarCarpetas(this.carpetas()));
  readonly carpetasCerradas = signal<Set<number>>(new Set());
  readonly carpetasPorCodigo = computed(
    () =>
      new Map(
        this.carpetas()
          .filter((carpeta) => carpeta.CodigoCarpeta !== undefined)
          .map((carpeta) => [carpeta.CodigoCarpeta!, carpeta]),
      ),
  );
  readonly codigosConHijos = computed(
    () =>
      new Set(
        this.carpetas()
          .map((carpeta) => carpeta.CodigoCarpetaPadre)
          .filter((codigo): codigo is number => codigo != null),
      ),
  );
  readonly carpetasVisibles = computed(() =>
    this.carpetasOrdenadas().filter((carpeta) => {
      let padre = carpeta.CodigoCarpetaPadre ?? null;
      const visitadas = new Set<number>();
      while (padre !== null && !visitadas.has(padre)) {
        if (this.carpetasCerradas().has(padre)) return false;
        visitadas.add(padre);
        padre = this.carpetasPorCodigo().get(padre)?.CodigoCarpetaPadre ?? null;
      }
      return true;
    }),
  );
  readonly casos = signal<CasoPruebaListado[]>([]);
  readonly tiposPrueba = signal<TipoPrueba[]>([]);
  readonly prioridades = signal<Prioridad[]>([]);
  readonly estadosCaso = signal<EstadoCaso[]>([]);
  readonly carpetaSeleccionada = signal<number | null>(null);
  readonly mostrarCarpetasMovil = signal(false);
  readonly carpetaSeleccionadaActual = computed(() =>
    this.carpetas().find((carpeta) => carpeta.CodigoCarpeta === this.carpetaSeleccionada()),
  );
  readonly carpetaArrastrada = signal<Carpeta | null>(null);
  readonly carpetaSobrevolada = signal<number | null>(null);
  readonly busqueda = signal('');
  readonly cargando = signal(false);
  readonly errorCarga = signal('');
  readonly casoResumen = signal<CasoPruebaListado | null>(null);
  readonly resultadosEjecucionPorCaso = signal<Map<number, string>>(new Map());
  readonly cargandoResultadosEjecucion = signal(false);
  readonly errorResultadosEjecucion = signal(false);
  readonly casoEnEdicion = signal<number | null>(null);
  readonly carpetaEnEdicion = signal<number | null>(null);
  readonly catalogoEnEdicion = signal<number | null>(null);
  readonly mostrarFormularioCaso = signal(false);
  readonly mostrarFormularioCarpeta = signal(false);
  readonly mostrarFormularioCatalogo = signal(false);
  readonly mostrarAyudaCatalogo = signal(false);

  readonly casosFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    const carpeta = this.carpetaSeleccionada();
    return this.casos().filter((caso) => {
      const coincideCarpeta = carpeta === null || caso.CodigoCarpeta === carpeta;
      const coincideTexto = !texto || (caso.Titulo ?? '').toLocaleLowerCase().includes(texto);
      return coincideCarpeta && coincideTexto;
    });
  });

  formularioCaso: FormularioCasoPrueba = this.nuevoFormularioCaso();
  formularioCarpeta: Omit<Partial<Carpeta>, 'Estatus'> = this.nuevoFormularioCarpeta();
  formularioCatalogo: FormularioCatalogo = this.nuevoFormularioCatalogo();
  private solicitudDatos = 0;
  private solicitudResultadosEjecucion = 0;
  private ultimaEmpresaCargada: number | null = null;

  constructor(
    private readonly casosPruebaServicio: CasosPruebaServicio,
    private readonly ejecucionesPruebaServicio: EjecucionesPruebaServicio,
    private readonly alertaServicio: AlertaServicio,
    private readonly empresaSeleccionadaServicio: EmpresaSeleccionadaServicio,
  ) {
    effect(() => {
      const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
      if (codigoEmpresa === null) {
        this.solicitudDatos += 1;
        this.cargando.set(false);
        this.carpetas.set([]);
        this.casos.set([]);
        this.casoResumen.set(null);
        this.solicitudResultadosEjecucion += 1;
        this.resultadosEjecucionPorCaso.set(new Map());
        this.cargandoResultadosEjecucion.set(false);
        this.errorResultadosEjecucion.set(false);
        return;
      }

      if (codigoEmpresa !== this.ultimaEmpresaCargada) {
        this.ultimaEmpresaCargada = codigoEmpresa;
        this.carpetaSeleccionada.set(null);
        this.carpetasCerradas.set(new Set());
        this.casoResumen.set(null);
        this.resultadosEjecucionPorCaso.set(new Map());
      }
      this.cargarDatos(codigoEmpresa);
    });
  }

  agregarPasoConEnter(evento: Event): void {
    if (!(evento instanceof KeyboardEvent) || evento.key !== 'Enter' || evento.isComposing) return;
    evento.preventDefault();
    const siguienteIndice = this.formularioCaso.Pasos.length;
    this.agregarPasoCaso();
    setTimeout(() => document.getElementById(`accion-paso-${siguienteIndice}`)?.focus());
  }

  abrirResumen(caso: CasoPruebaListado): void {
    this.casoResumen.set(caso);
  }

  nombreResultadoEjecucionCaso(codigoCaso: number | undefined): string {
    if (this.cargandoResultadosEjecucion()) return 'Cargando…';
    if (this.errorResultadosEjecucion()) return 'No disponible';
    return codigoCaso === undefined
      ? 'No Ejecutado'
      : (this.resultadosEjecucionPorCaso().get(codigoCaso) ?? 'No Ejecutado');
  }

  claseIconoResultadoEjecucion(nombre: string): string {
    const resultado = this.normalizarResultadoEjecucion(nombre);
    if (resultado.includes('APROB') || resultado.includes('PASA')) return 'approved';
    if (resultado.includes('FALL') || resultado.includes('ERROR')) return 'failed';
    if (resultado.includes('BLOQ')) return 'blocked';
    if (resultado.includes('OMIT')) return 'omitted';
    if (resultado.includes('NO EJECUT') || resultado.includes('PENDIENT')) {
      return 'not-executed';
    }
    return 'neutral';
  }

  iconoResultadoEjecucion(nombre: string): string {
    const clase = this.claseIconoResultadoEjecucion(nombre);
    if (clase === 'approved') return '✓';
    if (clase === 'failed') return '×';
    if (clase === 'blocked') return '!';
    if (clase === 'omitted') return '–';
    if (clase === 'not-executed') return '○';
    return '·';
  }

  cargarDatos(codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa()): void {
    if (codigoEmpresa === null) return;
    const solicitud = ++this.solicitudDatos;
    this.cargando.set(true);
    this.errorCarga.set('');
    forkJoin({
      carpetas: this.casosPruebaServicio.ListadoCarpeta(codigoEmpresa),
      casos: this.casosPruebaServicio.ListadoCasoPrueba(codigoEmpresa),
      tipos: this.casosPruebaServicio.ListadoTipoPrueba(),
      prioridades: this.casosPruebaServicio.ListadoPrioridad(),
      estados: this.casosPruebaServicio.ListadoEstadoCaso(),
    })
      .pipe(
        finalize(() => {
          if (solicitud === this.solicitudDatos) this.cargando.set(false);
        }),
      )
      .subscribe({
        next: (respuesta) => {
          if (solicitud !== this.solicitudDatos) return;
          this.carpetas.set(respuesta.carpetas.data);
          this.casos.set(respuesta.casos.data);
          this.tiposPrueba.set(respuesta.tipos.data);
          this.prioridades.set(respuesta.prioridades.data);
          this.estadosCaso.set(respuesta.estados.data);
          this.cargarResultadosEjecucion(codigoEmpresa);
        },
        error: (error: unknown) => {
          if (solicitud !== this.solicitudDatos) return;
          this.errorCarga.set('No fue posible cargar los casos y sus catálogos.');
          this.alertaServicio.MostrarError(error);
        },
      });
  }

  private cargarResultadosEjecucion(codigoEmpresa: number): void {
    const solicitud = ++this.solicitudResultadosEjecucion;
    this.cargandoResultadosEjecucion.set(true);
    this.errorResultadosEjecucion.set(false);

    forkJoin({
      ejecuciones: this.ejecucionesPruebaServicio.Listado(codigoEmpresa),
      resultados: this.ejecucionesPruebaServicio.ListadoResultados(codigoEmpresa),
    })
      .pipe(
        switchMap(({ ejecuciones, resultados }) =>
          this.obtenerResultadosPorCaso(ejecuciones.data, resultados.data, codigoEmpresa),
        ),
        finalize(() => {
          if (solicitud === this.solicitudResultadosEjecucion) {
            this.cargandoResultadosEjecucion.set(false);
          }
        }),
      )
      .subscribe({
        next: (resultados) => {
          if (
            solicitud !== this.solicitudResultadosEjecucion ||
            this.empresaSeleccionadaServicio.codigoEmpresa() !== codigoEmpresa
          ) {
            return;
          }
          this.resultadosEjecucionPorCaso.set(resultados);
        },
        error: (error: unknown) => {
          if (solicitud !== this.solicitudResultadosEjecucion) return;
          this.errorResultadosEjecucion.set(true);
          this.alertaServicio.MostrarError(error);
        },
      });
  }

  private obtenerResultadosPorCaso(
    ejecuciones: EjecucionPruebaRespuesta[],
    catalogoResultados: { CodigoResultadoEjecucion?: number; Nombre: string }[],
    codigoEmpresa: number,
  ): Observable<Map<number, string>> {
    const ordenadas = [...ejecuciones].sort(
      (a, b) => this.fechaEjecucion(b) - this.fechaEjecucion(a),
    );
    const resultadoPorCodigo = new Map(
      catalogoResultados.map((resultado) => [resultado.CodigoResultadoEjecucion, resultado.Nombre]),
    );
    const estados = new Map<number, string>();
    if (ordenadas.length === 0) return of(estados);

    return from(ordenadas.entries()).pipe(
      mergeMap(([indice, ejecucion]) => {
        const conIndice = (detalles: DetalleEjecucionRespuesta[]) => ({ indice, detalles });
        if (ejecucion.Detalles?.length) return of(conIndice(ejecucion.Detalles));
        if (ejecucion.CodigoEjecucionPrueba === undefined) return of(conIndice([]));
        return this.ejecucionesPruebaServicio
          .Obtener(ejecucion.CodigoEjecucionPrueba, codigoEmpresa)
          .pipe(map((respuesta) => conIndice(respuesta.data.Detalles ?? [])));
      }, 5),
      toArray(),
      map((resultados) =>
        resultados
          .sort((a, b) => a.indice - b.indice)
          .reduce((estadosActuales, { detalles }) => {
            for (const detalle of detalles) {
              if (estadosActuales.has(detalle.CodigoCasoPrueba)) continue;
              const codigoResultado =
                detalle.CodigoResultadoEjecucion ?? detalle.Resultado?.CodigoResultadoEjecucion;
              const nombreResultado =
                detalle.Resultado?.Nombre ??
                (codigoResultado == null ? undefined : resultadoPorCodigo.get(codigoResultado));
              estadosActuales.set(
                detalle.CodigoCasoPrueba,
                codigoResultado == null
                  ? 'No Ejecutado'
                  : (nombreResultado ?? `Resultado ${codigoResultado}`),
              );
            }
            return estadosActuales;
          }, estados),
      ),
    );
  }

  private fechaEjecucion(ejecucion: EjecucionPruebaRespuesta): number {
    const fecha =
      ejecucion.FechaEjecucion ?? ejecucion.FechaUltimaModificacion ?? ejecucion.FechaCreacion;
    return fecha ? Date.parse(String(fecha)) || 0 : 0;
  }

  private normalizarResultadoEjecucion(nombre: string): string {
    return nombre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleUpperCase();
  }

  cambiarVista(vista: VistaCasos): void {
    this.vistaActual.set(vista);
  }

  seleccionarCarpeta(codigo: number | null | undefined): void {
    if (codigo === undefined) {
      this.alertaServicio.MostrarAlerta('La carpeta seleccionada no tiene un código válido.');
      return;
    }
    this.carpetaSeleccionada.set(codigo);
    this.vistaActual.set('casos');
  }

  alternarCarpeta(codigo: number | undefined): void {
    if (codigo === undefined || !this.codigosConHijos().has(codigo)) return;
    this.carpetasCerradas.update((cerradas) => {
      const actualizadas = new Set(cerradas);
      if (actualizadas.has(codigo)) actualizadas.delete(codigo);
      else actualizadas.add(codigo);
      return actualizadas;
    });
  }

  abrirNuevoCaso(): void {
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (codigoEmpresa === null) {
      this.alertaServicio.MostrarAlerta('Selecciona una empresa antes de crear casos.');
      return;
    }
    if (
      !this.carpetas().length ||
      !this.prioridades().length ||
      !this.tiposPrueba().length ||
      !this.estadosCaso().length
    ) {
      this.alertaServicio.MostrarAlerta(
        'Crea al menos una carpeta, prioridad, tipo de prueba y estado antes de agregar un caso.',
      );
      return;
    }

    this.casoEnEdicion.set(null);
    this.formularioCaso = {
      ...this.nuevoFormularioCaso(),
      CodigoCarpeta: this.carpetaSeleccionada() ?? this.carpetas()[0]?.CodigoCarpeta ?? 0,
      CodigoPrioridad: this.prioridades()[0]?.CodigoPrioridad ?? 0,
      CodigoTipoPrueba: this.tiposPrueba()[0]?.CodigoTipoPrueba ?? 0,
      CodigoEstadoCaso: this.estadosCaso()[0]?.CodigoEstadoCaso ?? 0,
    };
    this.mostrarFormularioCaso.set(true);
  }

  editarCaso(caso: CasoPruebaRespuesta): void {
    if (caso.CodigoCasoPrueba === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar un caso sin código.');
      return;
    }
    this.casoEnEdicion.set(caso.CodigoCasoPrueba);
    this.formularioCaso = {
      CodigoCarpeta: caso.CodigoCarpeta,
      CodigoPrioridad: caso.CodigoPrioridad,
      CodigoTipoPrueba: caso.CodigoTipoPrueba,
      CodigoEstadoCaso: caso.CodigoEstadoCaso,
      Titulo: caso.Titulo,
      Precondiciones: caso.Precondiciones ?? '',
      TipoPlantilla: caso.TipoPlantilla ?? this.TipoPlantilla.Tradicional,
      TiempoEstimadoMinutos: caso.TiempoEstimadoMinutos ?? null,
      EscenarioBdd: caso.EscenarioBdd ?? '',
      Pasos: (caso.Pasos ?? []).map(({ Orden, Accion, ResultadoEsperado }) => ({
        Orden,
        Accion,
        ResultadoEsperado: ResultadoEsperado ?? '',
      })),
    };
    this.mostrarFormularioCaso.set(true);
  }

  agregarPasoCaso(): void {
    this.formularioCaso.Pasos.push({
      Orden: this.formularioCaso.Pasos.length + 1,
      Accion: '',
      ResultadoEsperado: '',
    });
  }

  eliminarPasoCaso(indice: number): void {
    this.formularioCaso.Pasos.splice(indice, 1);
    this.formularioCaso.Pasos.forEach((paso, posicion) => (paso.Orden = posicion + 1));
  }

  guardarCaso(): void {
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const titulo = this.formularioCaso.Titulo?.trim();
    const tipoPlantilla =
      Number(this.formularioCaso.TipoPlantilla) === this.TipoPlantilla.Bdd
        ? this.TipoPlantilla.Bdd
        : this.TipoPlantilla.Tradicional;
    const tiempoEstimado = this.formularioCaso.TiempoEstimadoMinutos;
    const tiempoValido =
      tiempoEstimado == null ||
      (Number.isInteger(Number(tiempoEstimado)) && Number(tiempoEstimado) >= 0);
    if (!tiempoValido) {
      this.alertaServicio.MostrarAlerta(
        'El tiempo estimado debe ser un número entero igual o mayor que cero.',
      );
      return;
    }
    if (
      codigoEmpresa === null ||
      !titulo ||
      this.formularioCaso.CodigoCarpeta === undefined ||
      this.formularioCaso.CodigoPrioridad === undefined ||
      this.formularioCaso.CodigoTipoPrueba === undefined ||
      this.formularioCaso.CodigoEstadoCaso === undefined
    ) {
      this.alertaServicio.MostrarAlerta(
        'Completa los campos obligatorios y selecciona una empresa.',
      );
      return;
    }

    const pasos = this.formularioCaso.Pasos.map((paso) => ({
      Orden: paso.Orden,
      Accion: paso.Accion.trim(),
      ResultadoEsperado: paso.ResultadoEsperado?.trim() || null,
    }));
    if (tipoPlantilla === this.TipoPlantilla.Tradicional && pasos.some((paso) => !paso.Accion)) {
      this.alertaServicio.MostrarAlerta('Completa la acción de cada paso tradicional.');
      return;
    }

    const codigo = this.casoEnEdicion();
    const datos: DatosCasoPrueba = {
      ...this.formularioCaso,
      Titulo: titulo,
      Precondiciones: this.formularioCaso.Precondiciones?.trim() || null,
      TipoPlantilla: tipoPlantilla,
      TiempoEstimadoMinutos: tiempoEstimado == null ? null : Number(tiempoEstimado),
      EscenarioBdd:
        tipoPlantilla === this.TipoPlantilla.Bdd
          ? this.formularioCaso.EscenarioBdd?.trim() || null
          : null,
    };
    if (tipoPlantilla === this.TipoPlantilla.Tradicional) {
      datos.Pasos = pasos;
    } else {
      delete datos.Pasos;
    }
    const operacion =
      codigo === null
        ? this.casosPruebaServicio.CrearCasoPrueba(datos, codigoEmpresa)
        : this.casosPruebaServicio.EditarCasoPrueba(codigo, datos, codigoEmpresa);

    this.procesarGuardado(operacion, () => this.mostrarFormularioCaso.set(false));
  }

  confirmarEliminarCaso(caso: CasoPruebaRespuesta): void {
    const codigo = caso.CodigoCasoPrueba;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (codigo === undefined || codigoEmpresa === null) {
      this.alertaServicio.MostrarAlerta(
        'No se puede eliminar el caso sin código o empresa seleccionada.',
      );
      return;
    }
    void this.alertaServicio
      .Confirmacion(
        '¿Eliminar caso de prueba?',
        `Se eliminará "${caso.Titulo}". Esta acción no se puede deshacer.`,
        'Eliminar',
      )
      .then((confirmado) => {
        if (!confirmado) return;
        this.cargando.set(true);
        this.casosPruebaServicio
          .EliminarCasoPrueba(codigo, codigoEmpresa)
          .pipe(finalize(() => this.cargando.set(false)))
          .subscribe({
            next: (respuesta) => {
              this.alertaServicio.MostrarExito(respuesta.message);
              this.cargarDatos();
            },
            error: (error: unknown) => this.alertaServicio.MostrarError(error),
          });
      });
  }

  abrirNuevaCarpeta(): void {
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (!codigoEmpresa) {
      this.alertaServicio.MostrarAlerta('Selecciona una empresa antes de crear carpetas.');
      return;
    }
    this.carpetaEnEdicion.set(null);
    this.formularioCarpeta = {
      ...this.nuevoFormularioCarpeta(),
      CodigoCarpetaPadre: this.carpetaSeleccionada(),
    };
    this.mostrarFormularioCarpeta.set(true);
  }

  editarCarpeta(carpeta: Carpeta): void {
    if (carpeta.CodigoCarpeta === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar una carpeta sin código.');
      return;
    }
    this.carpetaEnEdicion.set(carpeta.CodigoCarpeta);
    this.formularioCarpeta = {
      NombreCarpeta: carpeta.NombreCarpeta,
      CodigoCarpetaPadre: carpeta.CodigoCarpetaPadre,
      Orden: carpeta.Orden,
    };
    this.mostrarFormularioCarpeta.set(true);
  }

  guardarCarpeta(): void {
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const nombreCarpeta = this.formularioCarpeta.NombreCarpeta?.trim();
    if (codigoEmpresa === null || !nombreCarpeta) {
      this.alertaServicio.MostrarAlerta('Completa el nombre y selecciona una empresa.');
      return;
    }

    const codigo = this.carpetaEnEdicion();
    const datos: Omit<Partial<Carpeta>, 'Estatus'> = {
      ...this.formularioCarpeta,
      NombreCarpeta: nombreCarpeta,
      CodigoCarpetaPadre: this.formularioCarpeta.CodigoCarpetaPadre || null,
    };
    const operacion =
      codigo === null
        ? this.casosPruebaServicio.CrearCarpeta(datos, codigoEmpresa)
        : this.casosPruebaServicio.EditarCarpeta(codigo, datos, codigoEmpresa);

    this.procesarGuardado(operacion, () => this.mostrarFormularioCarpeta.set(false));
  }

  confirmarEliminarCarpeta(carpeta: Carpeta): void {
    const codigo = carpeta.CodigoCarpeta;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (codigo === undefined || codigoEmpresa === null) {
      this.alertaServicio.MostrarAlerta(
        'No se puede eliminar la carpeta sin código o empresa seleccionada.',
      );
      return;
    }
    void this.alertaServicio
      .Confirmacion('¿Eliminar carpeta?', `Se eliminará "${carpeta.NombreCarpeta}".`, 'Eliminar')
      .then((confirmado) => {
        if (!confirmado) return;
        this.cargando.set(true);
        this.casosPruebaServicio
          .EliminarCarpeta(codigo, codigoEmpresa)
          .pipe(finalize(() => this.cargando.set(false)))
          .subscribe({
            next: (respuesta) => {
              if (this.carpetaSeleccionada() === carpeta.CodigoCarpeta) {
                this.carpetaSeleccionada.set(null);
              }
              this.alertaServicio.MostrarExito(respuesta.message);
              this.cargarDatos();
            },
            error: (error: unknown) => this.alertaServicio.MostrarError(error),
          });
      });
  }

  iniciarArrastreCarpeta(carpeta: Carpeta, event: DragEvent): void {
    if (this.cargando() || carpeta.CodigoCarpeta === undefined || !event.dataTransfer) {
      event.preventDefault();
      return;
    }

    this.carpetaArrastrada.set(carpeta);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(carpeta.CodigoCarpeta));
  }

  permitirSoltarCarpeta(carpeta: Carpeta, event: DragEvent): void {
    const arrastrada = this.carpetaArrastrada();
    if (!arrastrada) return;

    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
    this.carpetaSobrevolada.set(carpeta.CodigoCarpeta ?? null);
  }

  soltarCarpetaEnPosicion(carpetaDestino: Carpeta, event: DragEvent): void {
    event.preventDefault();
    this.carpetaSobrevolada.set(null);
    if (this.cargando()) return;

    const codigoTransferido = Number(event.dataTransfer?.getData('text/plain'));
    const codigoEnArrastre =
      this.carpetaArrastrada()?.CodigoCarpeta ??
      (Number.isInteger(codigoTransferido) && codigoTransferido > 0
        ? codigoTransferido
        : undefined);
    const arrastrada = this.carpetas().find(
      (carpeta) => carpeta.CodigoCarpeta === codigoEnArrastre,
    );
    const codigoMovido = arrastrada?.CodigoCarpeta;
    if (!arrastrada || codigoMovido === undefined || carpetaDestino.CodigoCarpeta === undefined) {
      this.alertaServicio.MostrarAlerta(
        'No se pudo identificar la carpeta arrastrada. Intenta nuevamente desde el asa.',
      );
      return;
    }

    this.reordenarCarpeta(arrastrada, carpetaDestino);
  }

  puedeMoverCarpeta(carpeta: Carpeta, direccion: -1 | 1): boolean {
    if (carpeta.CodigoCarpeta === undefined) return false;
    const hermanas = this.carpetasOrdenadas().filter((actual) => this.mismoNivel(actual, carpeta));
    const indice = hermanas.findIndex((actual) => actual.CodigoCarpeta === carpeta.CodigoCarpeta);
    return indice >= 0 && indice + direccion >= 0 && indice + direccion < hermanas.length;
  }

  moverCarpeta(carpeta: Carpeta, direccion: -1 | 1): void {
    if (this.cargando()) return;
    const hermanas = this.carpetasOrdenadas().filter((actual) => this.mismoNivel(actual, carpeta));
    const indice = hermanas.findIndex((actual) => actual.CodigoCarpeta === carpeta.CodigoCarpeta);
    const destino = indice >= 0 ? hermanas[indice + direccion] : undefined;
    if (carpeta.CodigoCarpeta === undefined || !destino || destino.CodigoCarpeta === undefined) {
      this.alertaServicio.MostrarAlerta('No se pudo mover la carpeta a esa posición.');
      return;
    }
    this.reordenarCarpeta(carpeta, destino);
  }

  private reordenarCarpeta(arrastrada: Carpeta, carpetaDestino: Carpeta): void {
    const codigoMovido = arrastrada.CodigoCarpeta;
    if (codigoMovido === undefined || carpetaDestino.CodigoCarpeta === undefined) {
      this.alertaServicio.MostrarAlerta('No se pudo identificar la carpeta que deseas mover.');
      return;
    }
    if (!this.mismoNivel(arrastrada, carpetaDestino)) {
      this.alertaServicio.MostrarAlerta('Solo puedes reordenar carpetas dentro del mismo nivel.');
      return;
    }

    const hermanas = this.carpetasOrdenadas().filter((carpeta) =>
      this.mismoNivel(carpeta, arrastrada),
    );
    const indiceActual = hermanas.findIndex((carpeta) => carpeta.CodigoCarpeta === codigoMovido);
    const indiceDestino = hermanas.findIndex(
      (carpeta) => carpeta.CodigoCarpeta === carpetaDestino.CodigoCarpeta,
    );
    if (indiceActual < 0 || indiceDestino < 0) {
      this.alertaServicio.MostrarAlerta(
        'No se pudo calcular la posición de la carpeta. Intenta nuevamente.',
      );
      return;
    }

    if (indiceDestino === indiceActual) {
      this.alertaServicio.MostrarAlerta('La carpeta ya está en esa posición.');
      return;
    }

    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (codigoEmpresa === null) {
      this.alertaServicio.MostrarAlerta('Selecciona una empresa antes de reordenar carpetas.');
      return;
    }

    const nuevoOrden = indiceDestino + 1;
    const solicitud = ++this.solicitudDatos;
    this.cargando.set(true);
    this.casosPruebaServicio
      .EditarCarpeta(codigoMovido, { Orden: nuevoOrden }, codigoEmpresa)
      .pipe(
        switchMap((respuestaEdicion) =>
          this.casosPruebaServicio
            .ListadoCarpeta(codigoEmpresa)
            .pipe(map((respuestaListado) => ({ respuestaEdicion, respuestaListado }))),
        ),
        finalize(() => {
          if (solicitud === this.solicitudDatos) this.cargando.set(false);
        }),
      )
      .subscribe({
        next: (respuesta) => {
          if (solicitud !== this.solicitudDatos) return;
          this.carpetas.set(respuesta.respuestaListado.data);
          this.alertaServicio.MostrarExito(respuesta.respuestaEdicion.message);
        },
        error: (error: unknown) => this.alertaServicio.MostrarError(error),
      });
  }

  finalizarArrastreCarpeta(): void {
    this.carpetaArrastrada.set(null);
    this.carpetaSobrevolada.set(null);
  }

  cambiarCatalogo(catalogo: CatalogoActivo): void {
    this.catalogoActivo.set(catalogo);
    this.catalogoEnEdicion.set(null);
    this.mostrarFormularioCatalogo.set(false);
    this.mostrarAyudaCatalogo.set(false);
  }

  abrirNuevoCatalogo(): void {
    this.catalogoEnEdicion.set(null);
    this.formularioCatalogo = this.nuevoFormularioCatalogo();
    this.mostrarAyudaCatalogo.set(false);
    this.mostrarFormularioCatalogo.set(true);
  }

  editarElementoCatalogo(elemento: TipoPrueba | Prioridad | EstadoCaso): void {
    const codigo = this.obtenerCodigoCatalogo(elemento);
    if (codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar un registro sin código.');
      return;
    }
    this.catalogoEnEdicion.set(codigo);
    this.formularioCatalogo = {
      nombre: this.obtenerNombreCatalogo(elemento),
      orden: 'Orden' in elemento ? (elemento.Orden ?? 1) : 1,
      estatus: Number(elemento.Estatus ?? 1),
    };
    this.mostrarAyudaCatalogo.set(false);
    this.mostrarFormularioCatalogo.set(true);
  }

  guardarCatalogo(): void {
    const codigo = this.catalogoEnEdicion();
    const nombre = this.formularioCatalogo.nombre.trim();
    const estatus = Number(this.formularioCatalogo.estatus);
    let operacion: Observable<RespuestaCasosPrueba<unknown>>;

    if (this.catalogoActivo() === 'tipos') {
      const datos: TipoPrueba = {
        NombreTipoPrueba: nombre,
      };
      operacion =
        codigo === null
          ? this.casosPruebaServicio.CrearTipoPrueba(datos)
          : this.casosPruebaServicio.EditarTipoPrueba(codigo, { ...datos, Estatus: estatus });
    } else if (this.catalogoActivo() === 'prioridades') {
      const datos: Prioridad = {
        NombrePrioridad: nombre,
        Orden: Number(this.formularioCatalogo.orden),
      };
      operacion =
        codigo === null
          ? this.casosPruebaServicio.CrearPrioridad(datos)
          : this.casosPruebaServicio.EditarPrioridad(codigo, { ...datos, Estatus: estatus });
    } else {
      const datos: EstadoCaso = {
        NombreEstadoCaso: nombre,
      };
      operacion =
        codigo === null
          ? this.casosPruebaServicio.CrearEstadoCaso(datos)
          : this.casosPruebaServicio.EditarEstadoCaso(codigo, { ...datos, Estatus: estatus });
    }

    this.procesarGuardado(operacion, () => this.mostrarFormularioCatalogo.set(false));
  }

  alternarAyudaCatalogo(): void {
    this.mostrarAyudaCatalogo.update((visible) => !visible);
  }

  nombreCatalogoActivo(): string {
    if (this.catalogoActivo() === 'tipos') return 'Tipo de prueba';
    if (this.catalogoActivo() === 'prioridades') return 'Prioridad';
    return 'Estado';
  }

  ayudaActualCatalogo(): AyudaCatalogo {
    if (this.catalogoActivo() === 'tipos') {
      return {
        titulo: 'Tipo de prueba',
        pregunta: '¿Qué aspecto del sistema estás verificando?',
        opciones: [
          {
            valor: 'Funcional',
            significado: 'Verifica que la característica haga lo que debe hacer.',
          },
          {
            valor: 'Regresión',
            significado: 'Asegura que lo que ya funcionaba siga funcionando tras cambios.',
          },
          { valor: 'Humo', significado: 'Prueba rápida: ¿el sistema arranca y está accesible?' },
          {
            valor: 'Integración',
            significado: 'Verifica que varios módulos se comuniquen correctamente.',
          },
          {
            valor: 'Rendimiento',
            significado: 'Mide velocidad, tiempos de respuesta y capacidad.',
          },
          { valor: 'Seguridad', significado: 'Valida permisos, acceso y protección de datos.' },
        ],
      };
    }

    if (this.catalogoActivo() === 'prioridades') {
      return {
        titulo: 'Prioridad',
        pregunta: '¿Qué tan importante es este caso?',
        opciones: [
          { valor: 'Alta', significado: 'Crítico: debe probarse siempre y primero.' },
          { valor: 'Media', significado: 'Importante: se prueba después de los críticos.' },
          { valor: 'Baja', significado: 'Menos urgente: se prueba cuando haya disponibilidad.' },
        ],
      };
    }

    return {
      titulo: 'Estado del caso',
      pregunta: '¿En qué etapa está este caso de prueba?',
      opciones: [
        { valor: 'Borrador', significado: 'En redacción, no está listo para usarse aún.' },
        { valor: 'Listo / Aprobado', significado: 'Terminado y disponible para ejecutar.' },
        { valor: 'Obsoleto', significado: 'Ya no se usa, se mantiene solo como historial.' },
        {
          valor: 'Pendiente de Revisión',
          significado: 'Escrito, esperando validación de otra persona.',
        },
      ],
    };
  }

  confirmarEliminarElementoCatalogo(elemento: TipoPrueba | Prioridad | EstadoCaso): void {
    const codigo = this.obtenerCodigoCatalogo(elemento);
    if (codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede eliminar un registro sin código.');
      return;
    }
    const nombre = this.obtenerNombreCatalogo(elemento);
    void this.alertaServicio
      .Confirmacion('¿Eliminar elemento?', `Se eliminará "${nombre}".`, 'Eliminar')
      .then((confirmado) => {
        if (!confirmado) return;
        let operacion: Observable<RespuestaCasosPrueba<unknown>>;
        if (this.catalogoActivo() === 'tipos') {
          operacion = this.casosPruebaServicio.EliminarTipoPrueba(codigo);
        } else if (this.catalogoActivo() === 'prioridades') {
          operacion = this.casosPruebaServicio.EliminarPrioridad(codigo);
        } else {
          operacion = this.casosPruebaServicio.EliminarEstadoCaso(codigo);
        }

        this.cargando.set(true);
        operacion.pipe(finalize(() => this.cargando.set(false))).subscribe({
          next: (respuesta) => {
            this.alertaServicio.MostrarExito(respuesta.message);
            this.cargarDatos();
          },
          error: (error: unknown) => this.alertaServicio.MostrarError(error),
        });
      });
  }

  obtenerNombreCatalogo(elemento: TipoPrueba | Prioridad | EstadoCaso): string {
    if ('NombreTipoPrueba' in elemento) return elemento.NombreTipoPrueba ?? '';
    if ('NombrePrioridad' in elemento) return elemento.NombrePrioridad ?? '';
    return elemento.NombreEstadoCaso ?? '';
  }

  private obtenerCodigoCatalogo(elemento: TipoPrueba | Prioridad | EstadoCaso): number | undefined {
    if ('CodigoTipoPrueba' in elemento) return elemento.CodigoTipoPrueba;
    if ('CodigoPrioridad' in elemento) return elemento.CodigoPrioridad;
    if ('CodigoEstadoCaso' in elemento) return elemento.CodigoEstadoCaso;
    return undefined;
  }

  obtenerNombreCarpeta(codigo: number | undefined): string {
    if (codigo === undefined) return 'Carpeta';
    return (
      this.carpetas().find((carpeta) => carpeta.CodigoCarpeta === codigo)?.NombreCarpeta ??
      'Carpeta'
    );
  }

  obtenerCantidadCasos(codigoCarpeta: number | undefined): number {
    if (codigoCarpeta === undefined) return 0;
    return this.casos().filter((caso) => caso.CodigoCarpeta === codigoCarpeta).length;
  }

  obtenerNombrePrioridad(codigo: number): string {
    return (
      this.prioridades().find((prioridad) => prioridad.CodigoPrioridad === codigo)
        ?.NombrePrioridad ?? '—'
    );
  }

  obtenerNombreTipo(codigo: number): string {
    return (
      this.tiposPrueba().find((tipo) => tipo.CodigoTipoPrueba === codigo)?.NombreTipoPrueba ?? '—'
    );
  }

  obtenerNombreEstado(codigo: number): string {
    return (
      this.estadosCaso().find((estado) => estado.CodigoEstadoCaso === codigo)?.NombreEstadoCaso ??
      '—'
    );
  }

  obtenerProfundidad(carpeta: Carpeta): number {
    let profundidad = 0;
    let padre = carpeta.CodigoCarpetaPadre ?? null;
    const visitadas = new Set<number>();
    if (carpeta.CodigoCarpeta !== undefined) visitadas.add(carpeta.CodigoCarpeta);
    while (padre !== null && !visitadas.has(padre)) {
      visitadas.add(padre);
      profundidad += 1;
      padre =
        this.carpetas().find((elemento) => elemento.CodigoCarpeta === padre)?.CodigoCarpetaPadre ??
        null;
    }
    return profundidad;
  }

  obtenerCarpetasPadreDisponibles(): Carpeta[] {
    const codigoEditado = this.carpetaEnEdicion();
    return this.carpetas().filter((carpeta) => {
      if (codigoEditado === null || carpeta.CodigoCarpeta === codigoEditado)
        return codigoEditado === null;
      let padre = carpeta.CodigoCarpetaPadre ?? null;
      const visitadas = new Set<number>();
      while (padre !== null && !visitadas.has(padre)) {
        if (padre === codigoEditado) return false;
        visitadas.add(padre);
        padre =
          this.carpetas().find((elemento) => elemento.CodigoCarpeta === padre)
            ?.CodigoCarpetaPadre ?? null;
      }
      return true;
    });
  }

  private ordenarCarpetas(carpetas: Carpeta[]): Carpeta[] {
    const carpetasPorPadre = new Map<number | null, Carpeta[]>();
    for (const carpeta of carpetas) {
      const codigoPadre = carpeta.CodigoCarpetaPadre ?? null;
      const hermanas = carpetasPorPadre.get(codigoPadre) ?? [];
      hermanas.push(carpeta);
      carpetasPorPadre.set(codigoPadre, hermanas);
    }

    const compararOrden = (a: Carpeta, b: Carpeta): number =>
      (a.Orden ?? 0) - (b.Orden ?? 0) ||
      (a.NombreCarpeta ?? '').localeCompare(b.NombreCarpeta ?? '');
    for (const hermanas of carpetasPorPadre.values()) hermanas.sort(compararOrden);

    const ordenadas: Carpeta[] = [];
    const visitadas = new Set<Carpeta>();
    const agregarNivel = (codigoPadre: number | null): void => {
      for (const carpeta of carpetasPorPadre.get(codigoPadre) ?? []) {
        if (visitadas.has(carpeta)) continue;
        visitadas.add(carpeta);
        ordenadas.push(carpeta);
        if (carpeta.CodigoCarpeta !== undefined) agregarNivel(carpeta.CodigoCarpeta);
      }
    };

    agregarNivel(null);
    for (const carpeta of [...carpetas].sort(compararOrden)) {
      if (visitadas.has(carpeta)) continue;
      visitadas.add(carpeta);
      ordenadas.push(carpeta);
      if (carpeta.CodigoCarpeta !== undefined) agregarNivel(carpeta.CodigoCarpeta);
    }

    return ordenadas;
  }

  private mismoNivel(a: Carpeta, b: Carpeta): boolean {
    return (a.CodigoCarpetaPadre ?? null) === (b.CodigoCarpetaPadre ?? null);
  }

  private procesarGuardado(
    operacion: Observable<RespuestaCasosPrueba<unknown>>,
    alGuardar: () => void,
  ): void {
    this.cargando.set(true);
    operacion.pipe(finalize(() => this.cargando.set(false))).subscribe({
      next: (respuesta) => {
        this.alertaServicio.MostrarExito(respuesta.message);
        alGuardar();
        this.cargarDatos();
      },
      error: (error: unknown) => this.alertaServicio.MostrarError(error),
    });
  }

  private nuevoFormularioCaso(): FormularioCasoPrueba {
    return {
      Titulo: '',
      Precondiciones: '',
      TipoPlantilla: this.TipoPlantilla.Tradicional,
      TiempoEstimadoMinutos: null,
      EscenarioBdd: '',
      Pasos: [],
    };
  }

  private nuevoFormularioCarpeta(): Partial<Carpeta> {
    return {
      NombreCarpeta: '',
      CodigoCarpetaPadre: null,
    };
  }

  private nuevoFormularioCatalogo(): FormularioCatalogo {
    return {
      nombre: '',
      orden: 1,
      estatus: 1,
    };
  }
}
