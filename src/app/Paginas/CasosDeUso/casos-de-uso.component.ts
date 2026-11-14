import { Component, computed, effect, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, Observable, finalize, switchMap } from 'rxjs';
import {
  CasosDeUsoServicio,
  RespuestaCasosDeUso,
} from '../../Servicios/Api/CasosDeUsoServicio';
import { Carpeta } from '../../Modelos/Carpeta';
import { CasoPrueba } from '../../Modelos/CasoPrueba';
import { EstadoCaso } from '../../Modelos/EstadoCaso';
import { Prioridad } from '../../Modelos/Prioridad';
import { TipoPrueba } from '../../Modelos/TipoPrueba';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { SpinnerGlobalServicio } from '../../Servicios/Compartidos/Spinner-Global-Servicio';

type VistaCasos = 'casos' | 'carpetas' | 'catalogos';
type CatalogoActivo = 'tipos' | 'prioridades' | 'estados';
interface FormularioCatalogo {
  nombre: string;
  descripcion: string;
  orden: number;
  estatus: number;
}

@Component({
  selector: 'app-casos-de-uso',
  imports: [FormsModule],
  templateUrl: './casos-de-uso.component.html',
  styleUrl: './casos-de-uso.component.css',
})
export class CasosDeUsoComponent {
  readonly vistaActual = signal<VistaCasos>('casos');
  readonly catalogoActivo = signal<CatalogoActivo>('tipos');
  readonly carpetas = signal<Carpeta[]>([]);
  readonly carpetasOrdenadas = computed(() => this.ordenarCarpetas(this.carpetas()));
  readonly casos = signal<CasoPrueba[]>([]);
  readonly tiposPrueba = signal<TipoPrueba[]>([]);
  readonly prioridades = signal<Prioridad[]>([]);
  readonly estadosCaso = signal<EstadoCaso[]>([]);
  readonly carpetaSeleccionada = signal<number | null>(null);
  readonly carpetaArrastrada = signal<Carpeta | null>(null);
  readonly carpetaSobrevolada = signal<number | null>(null);
  readonly busqueda = signal('');
  readonly cargando = signal(false);
  readonly errorCarga = signal('');
  readonly casoEnEdicion = signal<number | null>(null);
  readonly carpetaEnEdicion = signal<number | null>(null);
  readonly catalogoEnEdicion = signal<number | null>(null);
  readonly mostrarFormularioCaso = signal(false);
  readonly mostrarFormularioCarpeta = signal(false);
  readonly mostrarFormularioCatalogo = signal(false);

  readonly casosFiltrados = computed(() => {
    const texto = this.busqueda().trim().toLocaleLowerCase();
    const carpeta = this.carpetaSeleccionada();
    return this.casos().filter((caso) => {
      const coincideCarpeta = carpeta === null || caso.CodigoCarpeta === carpeta;
      const coincideTexto =
        !texto ||
        (caso.Titulo ?? '').toLocaleLowerCase().includes(texto) ||
        (caso.Etiquetas ?? '').toLocaleLowerCase().includes(texto);
      return coincideCarpeta && coincideTexto;
    });
  });

  formularioCaso: Partial<CasoPrueba> = this.nuevoFormularioCaso();
  formularioCarpeta: Partial<Carpeta> = this.nuevoFormularioCarpeta();
  formularioCatalogo: FormularioCatalogo = this.nuevoFormularioCatalogo();
  private solicitudDatos = 0;
  private ultimaEmpresaCargada: number | null = null;

  constructor(
    private readonly casosDeUsoServicio: CasosDeUsoServicio,
    private readonly alertaServicio: AlertaServicio,
    private readonly empresaSeleccionadaServicio: EmpresaSeleccionadaServicio,
    private readonly spinnerGlobalServicio: SpinnerGlobalServicio,
  ) {
    effect(() => {
      const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
      if (codigoEmpresa === null) {
        this.solicitudDatos += 1;
        this.cargando.set(false);
        this.carpetas.set([]);
        this.casos.set([]);
        return;
      }

      if (codigoEmpresa !== this.ultimaEmpresaCargada) {
        this.ultimaEmpresaCargada = codigoEmpresa;
        this.carpetaSeleccionada.set(null);
      }
      this.cargarDatos(codigoEmpresa);
    });
  }

  cargarDatos(codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa()): void {
    if (codigoEmpresa === null) return;
    const solicitud = ++this.solicitudDatos;
    this.cargando.set(true);
    this.errorCarga.set('');
    forkJoin({
      carpetas: this.casosDeUsoServicio.ListadoCarpeta(codigoEmpresa),
      casos: this.casosDeUsoServicio.ListadoCasoPrueba(codigoEmpresa),
      tipos: this.casosDeUsoServicio.ListadoTipoPrueba(),
      prioridades: this.casosDeUsoServicio.ListadoPrioridad(),
      estados: this.casosDeUsoServicio.ListadoEstadoCaso(),
    }).pipe(
      finalize(() => {
        if (solicitud === this.solicitudDatos) this.cargando.set(false);
      }),
    ).subscribe({
      next: (respuesta) => {
        if (solicitud !== this.solicitudDatos) return;
        this.carpetas.set(respuesta.carpetas.data);
        this.casos.set(respuesta.casos.data);
        this.tiposPrueba.set(respuesta.tipos.data);
        this.prioridades.set(respuesta.prioridades.data);
        this.estadosCaso.set(respuesta.estados.data);
      },
      error: (error: unknown) => {
        if (solicitud !== this.solicitudDatos) return;
        this.errorCarga.set('No fue posible cargar los casos y sus catálogos.');
        this.alertaServicio.MostrarError(error);
      },
    });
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

  abrirNuevoCaso(): void {
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (codigoEmpresa === null) {
      this.alertaServicio.MostrarAlerta('Selecciona una empresa antes de crear casos.');
      return;
    }
    if (!this.carpetas().length || !this.prioridades().length || !this.tiposPrueba().length || !this.estadosCaso().length) {
      this.alertaServicio.MostrarAlerta('Crea al menos una carpeta, prioridad, tipo de prueba y estado antes de agregar un caso.');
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

  editarCaso(caso: CasoPrueba): void {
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
      Descripcion: caso.Descripcion ?? '',
      Precondiciones: caso.Precondiciones ?? '',
      Pasos: caso.Pasos,
      ResultadoEsperado: caso.ResultadoEsperado,
      Etiquetas: caso.Etiquetas ?? '',
      Estatus: caso.Estatus,
    };
    this.mostrarFormularioCaso.set(true);
  }

  guardarCaso(): void {
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const titulo = this.formularioCaso.Titulo?.trim();
    const pasos = this.formularioCaso.Pasos?.trim();
    const resultadoEsperado = this.formularioCaso.ResultadoEsperado?.trim();
    if (codigoEmpresa === null || !titulo || !pasos || !resultadoEsperado ||
        this.formularioCaso.CodigoCarpeta === undefined ||
        this.formularioCaso.CodigoPrioridad === undefined ||
        this.formularioCaso.CodigoTipoPrueba === undefined ||
        this.formularioCaso.CodigoEstadoCaso === undefined) {
      this.alertaServicio.MostrarAlerta('Completa los campos obligatorios y selecciona una empresa.');
      return;
    }

    const datos: Partial<CasoPrueba> = {
      ...this.formularioCaso,
      Titulo: titulo,
      Descripcion: this.formularioCaso.Descripcion?.trim() || null,
      Precondiciones: this.formularioCaso.Precondiciones?.trim() || null,
      Pasos: pasos,
      ResultadoEsperado: resultadoEsperado,
      Etiquetas: this.formularioCaso.Etiquetas?.trim() || null,
    };
    const codigo = this.casoEnEdicion();
    const operacion = codigo === null
      ? this.casosDeUsoServicio.CrearCasoPrueba(datos, codigoEmpresa)
      : this.casosDeUsoServicio.EditarCasoPrueba(codigo, datos, codigoEmpresa);

    this.procesarGuardado(operacion, () => this.mostrarFormularioCaso.set(false));
  }

  confirmarEliminarCaso(caso: CasoPrueba): void {
    const codigo = caso.CodigoCasoPrueba;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (codigo === undefined || codigoEmpresa === null) {
      this.alertaServicio.MostrarAlerta('No se puede eliminar el caso sin código o empresa seleccionada.');
      return;
    }
    void this.alertaServicio.Confirmacion(
      '¿Eliminar caso de prueba?',
      `Se eliminará "${caso.Titulo}". Esta acción no se puede deshacer.`,
      'Eliminar',
    ).then((confirmado) => {
      if (!confirmado) return;
      this.cargando.set(true);
      this.casosDeUsoServicio.EliminarCasoPrueba(codigo, codigoEmpresa).pipe(
        finalize(() => this.cargando.set(false)),
      ).subscribe({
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
      Estatus: carpeta.Estatus,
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
    const datos: Partial<Carpeta> = {
      ...this.formularioCarpeta,
      NombreCarpeta: nombreCarpeta,
      CodigoCarpetaPadre: this.formularioCarpeta.CodigoCarpetaPadre || null,
    };
    if (codigo !== null) datos.Estatus = Number(this.formularioCarpeta.Estatus);

    const operacion = codigo === null
      ? this.casosDeUsoServicio.CrearCarpeta(datos, codigoEmpresa)
      : this.casosDeUsoServicio.EditarCarpeta(codigo, datos, codigoEmpresa);

    this.procesarGuardado(operacion, () => this.mostrarFormularioCarpeta.set(false));
  }

  confirmarEliminarCarpeta(carpeta: Carpeta): void {
    const codigo = carpeta.CodigoCarpeta;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    if (codigo === undefined || codigoEmpresa === null) {
      this.alertaServicio.MostrarAlerta('No se puede eliminar la carpeta sin código o empresa seleccionada.');
      return;
    }
    void this.alertaServicio.Confirmacion(
      '¿Eliminar carpeta?',
      `Se eliminará "${carpeta.NombreCarpeta}".`,
      'Eliminar',
    ).then((confirmado) => {
      if (!confirmado) return;
      this.cargando.set(true);
      this.casosDeUsoServicio.EliminarCarpeta(codigo, codigoEmpresa).pipe(
        finalize(() => this.cargando.set(false)),
      ).subscribe({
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
    const codigoEnArrastre = this.carpetaArrastrada()?.CodigoCarpeta
      ?? (Number.isInteger(codigoTransferido) && codigoTransferido > 0 ? codigoTransferido : undefined);
    const arrastrada = this.carpetas().find((carpeta) => carpeta.CodigoCarpeta === codigoEnArrastre);
    const codigoMovido = arrastrada?.CodigoCarpeta;
    if (!arrastrada || codigoMovido === undefined || carpetaDestino.CodigoCarpeta === undefined) {
      this.alertaServicio.MostrarAlerta('No se pudo identificar la carpeta arrastrada. Intenta nuevamente desde el asa.');
      return;
    }

    if (!this.mismoNivel(arrastrada, carpetaDestino)) {
      this.alertaServicio.MostrarAlerta('Solo puedes reordenar carpetas dentro del mismo nivel.');
      return;
    }

    const hermanas = this.carpetasOrdenadas().filter((carpeta) => this.mismoNivel(carpeta, arrastrada));
    const indiceActual = hermanas.findIndex((carpeta) => carpeta.CodigoCarpeta === codigoMovido);
    const indiceDestino = hermanas.findIndex((carpeta) => carpeta.CodigoCarpeta === carpetaDestino.CodigoCarpeta);
    if (indiceActual < 0 || indiceDestino < 0) {
      this.alertaServicio.MostrarAlerta('No se pudo calcular la posición de la carpeta. Intenta nuevamente.');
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
    this.spinnerGlobalServicio.mostrar();
    this.casosDeUsoServicio.EditarCarpeta(codigoMovido, { Orden: nuevoOrden }, codigoEmpresa).pipe(
      switchMap(() => this.casosDeUsoServicio.ListadoCarpeta(codigoEmpresa)),
      finalize(() => {
        if (solicitud === this.solicitudDatos) this.cargando.set(false);
        this.spinnerGlobalServicio.ocultar();
      }),
    ).subscribe({
      next: (respuesta) => {
        if (solicitud !== this.solicitudDatos) return;
        this.carpetas.set(respuesta.data);
        this.alertaServicio.MostrarExito('Carpetas reordenadas correctamente.');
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
  }

  abrirNuevoCatalogo(): void {
    this.catalogoEnEdicion.set(null);
    this.formularioCatalogo = this.nuevoFormularioCatalogo();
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
      descripcion: 'Descripcion' in elemento ? elemento.Descripcion ?? '' : '',
      orden: 'Orden' in elemento ? elemento.Orden ?? 1 : 1,
      estatus: Number(elemento.Estatus ?? 1),
    };
    this.mostrarFormularioCatalogo.set(true);
  }

  guardarCatalogo(): void {
    const codigo = this.catalogoEnEdicion();
    const nombre = this.formularioCatalogo.nombre.trim();
    const estatus = Number(this.formularioCatalogo.estatus);
    let operacion: Observable<RespuestaCasosDeUso<unknown>>;

    if (this.catalogoActivo() === 'tipos') {
      const datos: TipoPrueba = {
        NombreTipoPrueba: nombre,
        Descripcion: this.formularioCatalogo.descripcion.trim() || null,
        Estatus: estatus,
      };
      operacion = codigo === null
        ? this.casosDeUsoServicio.CrearTipoPrueba(datos)
        : this.casosDeUsoServicio.EditarTipoPrueba(codigo, datos);
    } else if (this.catalogoActivo() === 'prioridades') {
      const datos: Prioridad = {
        NombrePrioridad: nombre,
        Orden: Number(this.formularioCatalogo.orden),
        Estatus: estatus,
      };
      operacion = codigo === null
        ? this.casosDeUsoServicio.CrearPrioridad(datos)
        : this.casosDeUsoServicio.EditarPrioridad(codigo, datos);
    } else {
      const datos: EstadoCaso = {
        NombreEstadoCaso: nombre,
        Descripcion: this.formularioCatalogo.descripcion.trim() || null,
        Estatus: estatus,
      };
      operacion = codigo === null
        ? this.casosDeUsoServicio.CrearEstadoCaso(datos)
        : this.casosDeUsoServicio.EditarEstadoCaso(codigo, datos);
    }

    this.procesarGuardado(operacion, () => this.mostrarFormularioCatalogo.set(false));
  }

  confirmarEliminarElementoCatalogo(elemento: TipoPrueba | Prioridad | EstadoCaso): void {
    const codigo = this.obtenerCodigoCatalogo(elemento);
    if (codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede eliminar un registro sin código.');
      return;
    }
    const nombre = this.obtenerNombreCatalogo(elemento);
    void this.alertaServicio.Confirmacion(
      '¿Eliminar elemento?',
      `Se eliminará "${nombre}".`,
      'Eliminar',
    ).then((confirmado) => {
      if (!confirmado) return;
      let operacion: Observable<RespuestaCasosDeUso<unknown>>;
      if (this.catalogoActivo() === 'tipos') {
        operacion = this.casosDeUsoServicio.EliminarTipoPrueba(codigo);
      } else if (this.catalogoActivo() === 'prioridades') {
        operacion = this.casosDeUsoServicio.EliminarPrioridad(codigo);
      } else {
        operacion = this.casosDeUsoServicio.EliminarEstadoCaso(codigo);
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
    return this.carpetas().find((carpeta) => carpeta.CodigoCarpeta === codigo)?.NombreCarpeta ?? 'Carpeta';
  }

  obtenerCantidadCasos(codigoCarpeta: number | undefined): number {
    if (codigoCarpeta === undefined) return 0;
    return this.casos().filter((caso) => caso.CodigoCarpeta === codigoCarpeta).length;
  }

  obtenerNombrePrioridad(codigo: number | undefined): string {
    if (codigo === undefined) return '—';
    return this.prioridades().find((prioridad) => prioridad.CodigoPrioridad === codigo)?.NombrePrioridad ?? '—';
  }

  obtenerNombreTipo(codigo: number | undefined): string {
    if (codigo === undefined) return '—';
    return this.tiposPrueba().find((tipo) => tipo.CodigoTipoPrueba === codigo)?.NombreTipoPrueba ?? '—';
  }

  obtenerNombreEstado(codigo: number | undefined): string {
    if (codigo === undefined) return '—';
    return this.estadosCaso().find((estado) => estado.CodigoEstadoCaso === codigo)?.NombreEstadoCaso ?? '—';
  }

  obtenerProfundidad(carpeta: Carpeta): number {
    let profundidad = 0;
    let padre = carpeta.CodigoCarpetaPadre ?? null;
    const visitadas = new Set<number>();
    if (carpeta.CodigoCarpeta !== undefined) visitadas.add(carpeta.CodigoCarpeta);
    while (padre !== null && !visitadas.has(padre)) {
      visitadas.add(padre);
      profundidad += 1;
      padre = this.carpetas().find((elemento) => elemento.CodigoCarpeta === padre)?.CodigoCarpetaPadre ?? null;
    }
    return profundidad;
  }

  obtenerCarpetasPadreDisponibles(): Carpeta[] {
    const codigoEditado = this.carpetaEnEdicion();
    return this.carpetas().filter((carpeta) => {
      if (codigoEditado === null || carpeta.CodigoCarpeta === codigoEditado) return codigoEditado === null;
      let padre = carpeta.CodigoCarpetaPadre ?? null;
      const visitadas = new Set<number>();
      while (padre !== null && !visitadas.has(padre)) {
        if (padre === codigoEditado) return false;
        visitadas.add(padre);
        padre = this.carpetas().find((elemento) => elemento.CodigoCarpeta === padre)?.CodigoCarpetaPadre ?? null;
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
    operacion: Observable<RespuestaCasosDeUso<unknown>>,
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

  private nuevoFormularioCaso(): Partial<CasoPrueba> {
    return {
      Titulo: '',
      Descripcion: '',
      Precondiciones: '',
      Pasos: '',
      ResultadoEsperado: '',
      Etiquetas: '',
      Estatus: 1,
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
      descripcion: '',
      orden: 1,
      estatus: 1,
    };
  }

}
