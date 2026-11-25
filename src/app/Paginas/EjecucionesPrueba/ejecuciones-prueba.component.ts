import { Component, computed, effect, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, finalize, Observable } from 'rxjs';
import {
  CasoPruebaListado,
  CasosPruebaServicio,
  RespuestaCasosPrueba,
} from '../../Servicios/Api/CasosPruebaServicio';
import {
  DetalleEjecucionInput,
  DetalleEjecucionRespuesta,
  DetallesMultiplesInput,
  DetallesMultiplesRespuesta,
  EjecucionPruebaInput,
  EjecucionPruebaRespuesta,
  EjecucionesPruebaServicio,
  EstadoEjecucion,
  PasoEjecucionInput,
  ResultadoEjecucionInput,
} from '../../Servicios/Api/EjecucionesPruebaServicio';
import { Carpeta } from '../../Modelos/Carpeta';
import { ResultadoEjecucion } from '../../Modelos/ResultadoEjecucion';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';

interface FormularioEjecucion {
  NombreEjecucionPrueba: string;
  Descripcion: string;
  CodigoEstadoEjecucion: EstadoEjecucion;
  ObservacionesGenerales: string;
}

interface PasoDetalleFormulario {
  CodigoCasoPruebaPaso: number;
  Orden: number;
  CodigoResultado: number | null;
  AccionRealizada: string;
  ResultadoObtenido: string;
  Comentario: string;
}

interface FormularioDetalle {
  CodigoCasoPrueba: number | null;
  CodigoResultado: number | null;
  Comentario: string;
  ResultadoReal: string;
  TiempoEjecucionSegundos: number | null;
  EnlaceDefecto: string;
  Pasos: PasoDetalleFormulario[];
}

interface FormularioResultado {
  Nombre: string;
  Descripcion: string;
  Estatus: 0 | 1;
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
  imports: [FormsModule, NgTemplateOutlet],
  templateUrl: './ejecuciones-prueba.component.html',
  styleUrl: './ejecuciones-prueba.component.css',
})
export class EjecucionesPruebaComponent {
  readonly ejecuciones = signal<EjecucionPruebaRespuesta[]>([]);
  readonly ejecucionSeleccionada = signal<EjecucionPruebaRespuesta | null>(null);
  readonly resultados = signal<ResultadoEjecucion[]>([]);
  readonly casos = signal<CasoPruebaListado[]>([]);
  readonly carpetas = signal<Carpeta[]>([]);
  readonly cargando = signal(false);
  readonly cargandoDetalle = signal(false);
  readonly errorCarga = signal('');
  readonly ejecucionEnEdicion = signal<number | null>(null);
  readonly detalleEnEdicion = signal<number | null>(null);
  readonly mostrarFormularioEjecucion = signal(false);
  readonly mostrarFormularioDetalle = signal(false);
  readonly mostrarCatalogoResultados = signal(false);
  readonly mostrarFormularioResultado = signal(false);
  readonly resultadoEnEdicion = signal<number | null>(null);
  readonly guardandoResultado = signal(false);
  readonly mostrarSeleccionCasos = signal(false);
  readonly guardandoSeleccion = signal(false);
  readonly casosSeleccionados = signal<Set<number>>(new Set());
  readonly carpetasCerradasSeleccion = signal<Set<number>>(new Set());
  readonly resumenAgregados = signal<DetallesMultiplesRespuesta | null>(null);

  readonly detalles = computed(() => this.ejecucionSeleccionada()?.Detalles ?? []);
  readonly finalizada = computed(() => this.ejecucionSeleccionada()?.CodigoEstadoEjecucion === 2);
  readonly carpetasArbol = computed(() => this.ordenarCarpetas(this.carpetas().flatMap((carpeta) =>
    carpeta.CodigoCarpeta === undefined ? [] : [{
      codigo: carpeta.CodigoCarpeta, nombre: carpeta.NombreCarpeta,
      codigoExterno: carpeta.CodigoExterno ?? null, padre: carpeta.CodigoCarpetaPadre ?? null,
    }],
  )));
  readonly codigosYaAgregados = computed(() => new Set(this.detalles().map((detalle) => detalle.CodigoCasoPrueba)));
  readonly casosDisponibles = computed(() => this.casos().filter((caso) =>
    caso.CodigoCasoPrueba !== undefined && !this.codigosYaAgregados().has(caso.CodigoCasoPrueba),
  ));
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
    for (const detalle of this.detalles()) {
      const carpeta = detalle.CasoPrueba?.Carpeta;
      if (carpeta && !carpetas.has(carpeta.CodigoCarpeta)) {
        carpetas.set(carpeta.CodigoCarpeta, {
          codigo: carpeta.CodigoCarpeta, nombre: carpeta.NombreCarpeta,
          codigoExterno: carpeta.CodigoExterno ?? null, padre: carpeta.CodigoCarpetaPadre ?? null, profundidad: 0,
        });
      }
    }
    const porCarpeta = new Map<number, DetalleEjecucionRespuesta[]>();
    for (const detalle of this.detalles()) {
      const codigo = detalle.CasoPrueba?.CodigoCarpeta ?? detalle.CasoPrueba?.Carpeta?.CodigoCarpeta;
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
    return this.ordenarCarpetas([...carpetas.values()].filter((carpeta) => relevantes.has(carpeta.codigo)))
      .map((carpeta): GrupoDetalles => ({ ...carpeta, detalles: porCarpeta.get(carpeta.codigo) ?? [] }));
  });
  readonly detallesSinCarpeta = computed(() => {
    const agrupados = new Set(this.gruposDetalles().flatMap((grupo) => grupo.detalles));
    return this.detalles().filter((detalle) => !agrupados.has(detalle));
  });

  formularioEjecucion: FormularioEjecucion = this.nuevoFormularioEjecucion();
  formularioDetalle: FormularioDetalle = this.nuevoFormularioDetalle();
  formularioResultado: FormularioResultado = { Nombre: '', Descripcion: '', Estatus: 1 };
  private solicitudDatos = 0;
  private ultimaEmpresaCargada: number | null = null;

  constructor(
    private readonly ejecucionesServicio: EjecucionesPruebaServicio,
    private readonly casosServicio: CasosPruebaServicio,
    private readonly alertaServicio: AlertaServicio,
    private readonly empresaSeleccionadaServicio: EmpresaSeleccionadaServicio,
  ) {
    effect(() => {
      const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
      if (codigoEmpresa !== this.ultimaEmpresaCargada) {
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
    }).pipe(
      finalize(() => {
        if (solicitud === this.solicitudDatos) this.cargando.set(false);
      }),
    ).subscribe({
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

    this.resumenAgregados.set(null);
    this.ejecucionSeleccionada.set(ejecucion);
    this.cargandoDetalle.set(true);
    this.ejecucionesServicio.Obtener(codigo, codigoEmpresa).pipe(
      finalize(() => this.cargandoDetalle.set(false)),
    ).subscribe({
      next: (respuesta) => {
        if (this.empresaSeleccionadaServicio.codigoEmpresa() === codigoEmpresa &&
            this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === codigo) {
          this.ejecucionSeleccionada.set(respuesta.data);
        }
      },
      error: (error: unknown) => this.alertaServicio.MostrarError(error),
    });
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
      this.alertaServicio.MostrarAlerta('Escribe el nombre de la ejecución y selecciona una empresa.');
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
    const operacion = codigo === null
      ? this.ejecucionesServicio.Crear(datos, codigoEmpresa)
      : this.ejecucionesServicio.Editar(codigo, datos, codigoEmpresa);
    this.procesarGuardado(operacion, () => {
      this.mostrarFormularioEjecucion.set(false);
      if (codigo !== null && this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === codigo) {
        this.ejecucionSeleccionada.update((actual) => actual
          ? { ...actual, ...datos }
          : null);
      }
    });
  }

  eliminarEjecucion(ejecucion: EjecucionPruebaRespuesta, event?: Event): void {
    event?.stopPropagation();
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigo = ejecucion.CodigoEjecucionPrueba;
    if (codigoEmpresa === null || codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede eliminar la ejecución sin código o empresa seleccionada.');
      return;
    }
    void this.alertaServicio.Confirmacion(
      '¿Eliminar ejecución?',
      `Se eliminará "${ejecucion.NombreEjecucionPrueba}" y sus resultados asociados.`,
      'Eliminar',
    ).then((confirmado) => {
      if (!confirmado) return;
      this.cargando.set(true);
      this.ejecucionesServicio.Eliminar(codigo, codigoEmpresa).pipe(
        finalize(() => this.cargando.set(false)),
      ).subscribe({
        next: (respuesta) => {
          if (this.ejecucionSeleccionada()?.CodigoEjecucionPrueba === codigo) {
            this.ejecucionSeleccionada.set(null);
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
    this.formularioResultado = { Nombre: '', Descripcion: '', Estatus: 1 };
    this.mostrarFormularioResultado.set(true);
  }

  editarResultado(resultado: ResultadoEjecucion): void {
    if (resultado.CodigoResultado === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar un resultado sin código.');
      return;
    }
    this.resultadoEnEdicion.set(resultado.CodigoResultado);
    this.formularioResultado = {
      Nombre: resultado.Nombre,
      Descripcion: resultado.Descripcion ?? '',
      Estatus: resultado.Estatus === 0 ? 0 : 1,
    };
    this.mostrarFormularioResultado.set(true);
  }

  guardarResultado(): void {
    if (this.guardandoResultado()) return;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const nombre = this.formularioResultado.Nombre.trim();
    const descripcion = this.formularioResultado.Descripcion.trim();
    const estatus = this.formularioResultado.Estatus;
    if (codigoEmpresa === null || !nombre || nombre.length > 32 || descripcion.length > 256 || (estatus !== 0 && estatus !== 1)) {
      this.alertaServicio.MostrarAlerta('Selecciona una empresa y escribe un nombre válido (máximo 32 caracteres) y una descripción de hasta 256 caracteres.');
      return;
    }
    const datos: ResultadoEjecucionInput = { Nombre: nombre, Descripcion: descripcion || null, Estatus: estatus };
    const codigo = this.resultadoEnEdicion();
    const operacion = codigo === null
      ? this.ejecucionesServicio.CrearResultado(datos, codigoEmpresa)
      : this.ejecucionesServicio.EditarResultado(codigo, datos, codigoEmpresa);
    this.procesarResultado(operacion, codigoEmpresa, () => this.mostrarFormularioResultado.set(false));
  }

  eliminarResultado(resultado: ResultadoEjecucion): void {
    if (this.guardandoResultado()) return;
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigo = resultado.CodigoResultado;
    if (codigoEmpresa === null || codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede eliminar el resultado sin código o empresa seleccionada.');
      return;
    }
    void this.alertaServicio.Confirmacion(
      '¿Eliminar resultado?',
      `Se eliminará "${resultado.Nombre}" del catálogo.`,
      'Eliminar',
    ).then((confirmado) => {
      if (!confirmado || this.empresaSeleccionadaServicio.codigoEmpresa() !== codigoEmpresa || this.guardandoResultado()) return;
      this.procesarResultado(this.ejecucionesServicio.EliminarResultado(codigo, codigoEmpresa), codigoEmpresa);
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
    return this.casosEnCarpeta(codigoCarpeta).filter((caso) =>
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
    if (codigoEmpresa === null || codigoEjecucion === undefined || this.casosSeleccionados().size === 0) {
      this.alertaServicio.MostrarAlerta('Selecciona al menos un caso de prueba.');
      return;
    }

    const seleccion = this.casosSeleccionados();
    const codigosCarpeta: number[] = [];
    const cubiertos = new Set<number>();
    for (const carpeta of this.carpetasArbol()) {
      const casos = this.casosDirectos(carpeta.codigo);
      const casosRama = this.casosEnCarpeta(carpeta.codigo);
      if (casos.length > 0 && casosRama.every((caso) =>
        caso.CodigoCasoPrueba !== undefined && seleccion.has(caso.CodigoCasoPrueba),
      )) {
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
    this.ejecucionesServicio.AgregarDetallesMultiples(codigoEjecucion, datos, codigoEmpresa).pipe(
      finalize(() => this.guardandoSeleccion.set(false)),
    ).subscribe({
      next: (respuesta) => {
        this.alertaServicio.MostrarExito(respuesta.message);
        if (this.empresaSeleccionadaServicio.codigoEmpresa() !== codigoEmpresa ||
            this.ejecucionSeleccionada()?.CodigoEjecucionPrueba !== codigoEjecucion) return;
        this.mostrarSeleccionCasos.set(false);
        this.resumenAgregados.set(respuesta.data);
        this.cargarEjecucionSeleccionada(codigoEjecucion, codigoEmpresa);
      },
      error: (error: unknown) => this.alertaServicio.MostrarError(error),
    });
  }

  editarDetalle(detalle: DetalleEjecucionRespuesta): void {
    if (this.validarDetalleEditable()) return;
    const codigo = detalle.CodigoEjecucionPruebaDetalle;
    if (codigo === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar un resultado sin código.');
      return;
    }
    const caso = this.casos().find((elemento) => elemento.CodigoCasoPrueba === detalle.CodigoCasoPrueba);
    if (!caso) {
      this.alertaServicio.MostrarAlerta('No se encontró el caso de prueba para cargar sus pasos.');
      return;
    }
    this.detalleEnEdicion.set(codigo);
    this.formularioDetalle = {
      CodigoCasoPrueba: detalle.CodigoCasoPrueba,
      CodigoResultado: detalle.CodigoResultado,
      Comentario: detalle.Comentario ?? '',
      ResultadoReal: detalle.ResultadoReal ?? '',
      TiempoEjecucionSegundos: detalle.TiempoEjecucionSegundos ?? null,
      EnlaceDefecto: detalle.EnlaceDefecto ?? '',
      Pasos: (detalle.Pasos ?? []).map((paso) => ({
        CodigoCasoPruebaPaso: paso.CodigoCasoPruebaPaso,
        Orden: paso.Orden,
        CodigoResultado: paso.CodigoResultado,
        AccionRealizada: paso.AccionRealizada ?? '',
        ResultadoObtenido: paso.ResultadoObtenido ?? '',
        Comentario: paso.Comentario ?? '',
      })),
    };
    const codigosGuardados = new Set(this.formularioDetalle.Pasos.map((paso) => paso.CodigoCasoPruebaPaso));
    const pasosFaltantes = this.crearPasosCaso(caso).filter((paso) => !codigosGuardados.has(paso.CodigoCasoPruebaPaso));
    this.formularioDetalle.Pasos = [...this.formularioDetalle.Pasos, ...pasosFaltantes]
      .sort((a, b) => a.Orden - b.Orden);
    this.mostrarFormularioDetalle.set(true);
  }

  guardarDetalle(): void {
    if (this.validarDetalleEditable()) return;
    const ejecucion = this.ejecucionSeleccionada();
    const codigoEmpresa = this.empresaSeleccionadaServicio.codigoEmpresa();
    const codigoEjecucion = ejecucion?.CodigoEjecucionPrueba;
    const codigoCaso = this.formularioDetalle.CodigoCasoPrueba;
    const codigoResultado = this.formularioDetalle.CodigoResultado;
    if (codigoEmpresa === null || codigoEjecucion === undefined || codigoCaso === null || codigoResultado === null) {
      this.alertaServicio.MostrarAlerta('Selecciona el caso y el resultado para guardar.');
      return;
    }
    const caso = this.casos().find((elemento) => elemento.CodigoCasoPrueba === codigoCaso);
    if (!caso) {
      this.alertaServicio.MostrarAlerta('No se encontró el caso de prueba seleccionado.');
      return;
    }
    if (this.formularioDetalle.Pasos.some((paso) => paso.CodigoResultado === null)) {
      this.alertaServicio.MostrarAlerta('Selecciona un resultado para cada paso.');
      return;
    }
    if (this.formularioDetalle.Pasos.some((paso) => !Number.isInteger(paso.CodigoCasoPruebaPaso) || paso.CodigoCasoPruebaPaso <= 0)) {
      this.alertaServicio.MostrarAlerta('Uno o más pasos no tienen un código válido para registrar su resultado.');
      return;
    }

    const pasos: PasoEjecucionInput[] = this.formularioDetalle.Pasos.map((paso) => ({
      CodigoCasoPruebaPaso: paso.CodigoCasoPruebaPaso,
      Orden: paso.Orden,
      CodigoResultado: paso.CodigoResultado!,
      AccionRealizada: paso.AccionRealizada.trim() || null,
      ResultadoObtenido: paso.ResultadoObtenido.trim() || null,
      Comentario: paso.Comentario.trim() || null,
    }));
    const datos: DetalleEjecucionInput = {
      CodigoCasoPrueba: codigoCaso,
      CodigoResultado: codigoResultado,
      Comentario: this.formularioDetalle.Comentario.trim() || null,
      ResultadoReal: this.formularioDetalle.ResultadoReal.trim() || null,
      TiempoEjecucionSegundos: this.formularioDetalle.TiempoEjecucionSegundos,
      EnlaceDefecto: this.formularioDetalle.EnlaceDefecto.trim() || null,
    };
    if (pasos.length > 0) datos.Pasos = pasos;

    const codigoDetalle = this.detalleEnEdicion();
    const operacion = codigoDetalle === null
      ? this.ejecucionesServicio.AgregarDetalle(codigoEjecucion, datos, codigoEmpresa)
      : this.ejecucionesServicio.EditarDetalle(codigoEjecucion, codigoDetalle, datos, codigoEmpresa);
    this.procesarGuardado(operacion, () => {
      this.mostrarFormularioDetalle.set(false);
      this.cargarEjecucionSeleccionada(codigoEjecucion, codigoEmpresa);
    }, false);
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
    void this.alertaServicio.Confirmacion(
      '¿Quitar resultado?',
      `Se quitará "${detalle.CasoPrueba?.Titulo ?? 'el caso'}" de esta ejecución.`,
      'Quitar',
    ).then((confirmado) => {
      if (!confirmado) return;
      this.cargandoDetalle.set(true);
      this.ejecucionesServicio.EliminarDetalle(codigoEjecucion, codigoDetalle, codigoEmpresa).pipe(
        finalize(() => this.cargandoDetalle.set(false)),
      ).subscribe({
        next: (respuesta) => {
          this.alertaServicio.MostrarExito(respuesta.message);
          this.cargarEjecucionSeleccionada(codigoEjecucion, codigoEmpresa);
        },
        error: (error: unknown) => this.alertaServicio.MostrarError(error),
      });
    });
  }

  nombreResultado(codigo: number | undefined): string {
    if (codigo === undefined) return 'Sin resultado';
    return this.resultados().find((resultado) => resultado.CodigoResultado === codigo)?.Nombre ?? 'Sin resultado';
  }

  nombreAccionPaso(codigoCaso: number | null, codigoPaso: number): string {
    const caso = this.casos().find((elemento) => elemento.CodigoCasoPrueba === codigoCaso);
    return caso?.Pasos?.find((paso) => paso.CodigoCasoPruebaPaso === codigoPaso)?.Accion ?? 'Paso';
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
      CodigoResultado: this.codigoResultadoNoEjecutado(),
      AccionRealizada: '',
      ResultadoObtenido: '',
      Comentario: '',
    }));
  }

  private codigoResultadoNoEjecutado(): number | null {
    return this.resultados().find((resultado) => resultado.Nombre.trim().toUpperCase() === 'NO EJECUTADO')
      ?.CodigoResultado ?? null;
  }

  private validarDetalleEditable(): boolean {
    if (!this.ejecucionSeleccionada()) {
      this.alertaServicio.MostrarAlerta('Selecciona una ejecución antes de administrar sus resultados.');
      return true;
    }
    if (this.finalizada()) {
      this.alertaServicio.MostrarAlerta('No se pueden modificar resultados de una ejecución finalizada.');
      return true;
    }
    if (this.resultados().length === 0) {
      if (this.errorCarga()) {
        this.alertaServicio.MostrarAlerta('No se pudieron cargar las ejecuciones y sus catálogos. Reintenta la carga.');
        return true;
      }
      if (this.cargando()) {
        this.alertaServicio.MostrarAlerta('Espera a que termine la carga de los resultados.');
        return true;
      }
      this.alertaServicio.MostrarAlerta('El catálogo de resultados está vacío. Agrega resultados desde Administrar resultados.');
      return true;
    }
    return false;
  }

  private cargarEjecucionSeleccionada(codigo: number, codigoEmpresa: number): void {
    this.cargandoDetalle.set(true);
    this.ejecucionesServicio.Obtener(codigo, codigoEmpresa).pipe(
      finalize(() => this.cargandoDetalle.set(false)),
    ).subscribe({
      next: (respuesta) => {
        if (this.empresaSeleccionadaServicio.codigoEmpresa() !== codigoEmpresa ||
            this.ejecucionSeleccionada()?.CodigoEjecucionPrueba !== codigo) return;
        this.ejecucionSeleccionada.set(respuesta.data);
        this.ejecuciones.update((elementos) => elementos.map((elemento) =>
          elemento.CodigoEjecucionPrueba === codigo ? respuesta.data : elemento,
        ));
      },
      error: (error: unknown) => this.alertaServicio.MostrarError(error),
    });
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
      CodigoResultado: this.codigoResultadoNoEjecutado(),
      Comentario: '',
      ResultadoReal: '',
      TiempoEjecucionSegundos: null,
      EnlaceDefecto: '',
      Pasos: [],
    };
  }
}
