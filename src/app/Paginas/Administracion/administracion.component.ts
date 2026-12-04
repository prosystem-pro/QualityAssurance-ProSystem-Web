import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { AdministracionServicio, EmpresaAdministracionInput, RespuestaAdministracion, RolCrearInput, UsuarioAdministracion, UsuarioAdministracionInput, UsuarioEmpresaInput } from '../../Servicios/Api/AdministracionServicio';
import { Empresa } from '../../Modelos/Empresa';
import { Rol } from '../../Modelos/Rol';
import { UsuarioEmpresa } from '../../Modelos/UsuarioEmpresa';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';

type SeccionAdministracion = 'usuarios' | 'asignaciones' | 'empresas' | 'roles';

interface FormularioUsuario {
  NombreUsuario: string;
  CodigoRol: number | null;
  CodigosEmpresa: number[];
  NombreCompleto: string;
  ApellidoCompleto: string;
  Clave: string;
  Correo: string;
  Telefono: string;
  Direccion: string;
}

interface FormularioAsociacion {
  CodigoUsuario: number | null;
  CodigoEmpresa: number | null;
}

interface FormularioEmpresa {
  NombreEmpresa: string;
  RazonSocial: string;
  NIT: string;
  NombrePropietario: string;
  Correo: string;
  Direccion: string;
  Telefono: string;
  Departamento: string;
  Municipio: string;
  ImagenUrl: string;
  Eslogan: string;
}

interface FormularioRol {
  NombreRol: string;
  NombresRecurso: string[];
}

@Component({
  selector: 'app-administracion',
  imports: [FormsModule],
  templateUrl: './administracion.component.html',
  styleUrl: './administracion.component.css',
})
export class AdministracionComponent implements OnInit {
  readonly seccion = signal<SeccionAdministracion>('usuarios');
  readonly cargando = signal(false);
  readonly guardando = signal(false);

  readonly usuarios = signal<UsuarioAdministracion[]>([]);
  readonly asociaciones = signal<UsuarioEmpresa[]>([]);
  readonly empresas = signal<Empresa[]>([]);
  readonly roles = signal<Rol[]>([]);
  readonly modulosRol = [
    { nombre: 'Dashboard', valor: 'Dashboard' },
    { nombre: 'Caso de Prueba', valor: 'CasosDePrueba' },
    { nombre: 'Ejecución de prueba', valor: 'EjecucionPrueba' },
    { nombre: 'Incidencias', valor: 'Incidencia' },
  ] as const;

  readonly nombreUsuarioPorCodigo = computed(() => new Map(
    this.usuarios().map((usuario) => [usuario.CodigoUsuario, usuario.NombreUsuario]),
  ));
  readonly nombreEmpresaPorCodigo = computed(() => new Map(
    this.empresas()
      .filter((empresa) => empresa.CodigoEmpresa !== undefined)
      .map((empresa) => [empresa.CodigoEmpresa!, empresa.NombreEmpresa]),
  ));
  readonly nombreRolPorCodigo = computed(() => new Map(
    this.roles()
      .filter((rol) => rol.CodigoRol !== undefined)
      .map((rol) => [rol.CodigoRol!, rol.NombreRol]),
  ));
  usuarioEnEdicion = signal<number | null>(null);
  private codigoRolOriginalUsuario: number | null = null;
  asociacionEnEdicion = signal<number | null>(null);
  empresaEnEdicion = signal<number | null>(null);
  mostrarFormularioUsuario = signal(false);
  mostrarFormularioAsociacion = signal(false);
  mostrarFormularioEmpresa = signal(false);
  mostrarFormularioRol = signal(false);
  rolEnEdicion = signal<number | null>(null);
  cargandoRol = signal(false);

  formularioUsuario: FormularioUsuario = this.nuevoFormularioUsuario();
  formularioAsociacion: FormularioAsociacion = this.nuevoFormularioAsociacion();
  formularioEmpresa: FormularioEmpresa = this.nuevoFormularioEmpresa();
  formularioRol: FormularioRol = this.nuevoFormularioRol();
  private readonly seccionesCargadas = new Set<SeccionAdministracion>();
  private asociacionesCargadas = false;

  constructor(
    private readonly administracionServicio: AdministracionServicio,
    private readonly alertaServicio: AlertaServicio,
  ) {}

  ngOnInit(): void {
    this.cargarSeccion();
  }

  cambiarSeccion(seccion: SeccionAdministracion): void {
    if (this.seccion() === seccion) return;
    this.seccion.set(seccion);
    this.cargarSeccion();
  }

  cargarSeccion(): void {
    const seccion = this.seccion();
    if (this.seccionesCargadas.has(seccion)) return;
    this.cargando.set(true);

    switch (seccion) {
      case 'usuarios':
        forkJoin({
          usuarios: this.administracionServicio.ListarUsuarios(),
          empresas: this.administracionServicio.ListarEmpresas(),
          roles: this.administracionServicio.ListarRoles(),
        }).subscribe({
          next: (respuesta) => {
            this.usuarios.set(respuesta.usuarios.data);
            this.empresas.set(respuesta.empresas.data);
            this.roles.set(respuesta.roles.data);
            this.seccionesCargadas.add(seccion);
            this.cargando.set(false);
          },
          error: (error: unknown) => this.errorCarga(error),
        });
        return;
      case 'asignaciones':
        forkJoin({
          asociaciones: this.administracionServicio.ListarAsociaciones(),
          usuarios: this.administracionServicio.ListarUsuarios(),
          empresas: this.administracionServicio.ListarEmpresas(),
          roles: this.administracionServicio.ListarRoles(),
        }).subscribe({
          next: (respuesta) => {
            this.asociaciones.set(respuesta.asociaciones.data);
            this.asociacionesCargadas = true;
            this.usuarios.set(respuesta.usuarios.data);
            this.empresas.set(respuesta.empresas.data);
            this.roles.set(respuesta.roles.data);
            this.seccionesCargadas.add(seccion);
            this.cargando.set(false);
          },
          error: (error: unknown) => this.errorCarga(error),
        });
        return;
      case 'empresas':
        this.administracionServicio.ListarEmpresas().subscribe({
          next: (respuesta) => {
            this.empresas.set(respuesta.data);
            this.seccionesCargadas.add(seccion);
            this.cargando.set(false);
          },
          error: (error: unknown) => this.errorCarga(error),
        });
        return;
      case 'roles':
        this.administracionServicio.ListarRoles().subscribe({
          next: (respuesta) => {
            this.roles.set(respuesta.data);
            this.seccionesCargadas.add(seccion);
            this.cargando.set(false);
          },
          error: (error: unknown) => this.errorCarga(error),
        });
        return;
    }
  }

  nuevoUsuario(): void {
    this.usuarioEnEdicion.set(null);
    this.codigoRolOriginalUsuario = null;
    this.formularioUsuario = this.nuevoFormularioUsuario();
    this.mostrarFormularioUsuario.set(true);
  }

  editarUsuario(usuario: UsuarioAdministracion): void {
    if (!this.asociacionesCargadas) {
      this.cargando.set(true);
      this.administracionServicio.ListarAsociaciones().subscribe({
        next: (respuesta) => {
          this.asociaciones.set(respuesta.data);
          this.asociacionesCargadas = true;
          this.cargando.set(false);
          this.abrirEdicionUsuario(usuario);
        },
        error: (error: unknown) => this.errorCarga(error),
      });
      return;
    }

    this.abrirEdicionUsuario(usuario);
  }

  private abrirEdicionUsuario(usuario: UsuarioAdministracion): void {
    this.usuarioEnEdicion.set(usuario.CodigoUsuario);
    this.codigoRolOriginalUsuario = usuario.CodigoRol ?? null;
    this.formularioUsuario = {
      NombreUsuario: usuario.NombreUsuario,
      CodigoRol: usuario.CodigoRol ?? null,
      CodigosEmpresa: this.asociaciones()
        .filter((asociacion) => asociacion.CodigoUsuario === usuario.CodigoUsuario)
        .map((asociacion) => asociacion.CodigoEmpresa),
      NombreCompleto: usuario.NombreCompleto ?? '',
      ApellidoCompleto: usuario.ApellidoCompleto ?? '',
      Clave: '',
      Correo: usuario.Correo ?? '',
      Telefono: usuario.Telefono ?? '',
      Direccion: usuario.Direccion ?? '',
    };
    this.mostrarFormularioUsuario.set(true);
  }

  guardarUsuario(): void {
    const nombre = this.formularioUsuario.NombreUsuario.trim();
    const clave = this.formularioUsuario.Clave;
    const codigo = this.usuarioEnEdicion();
    const codigoRol = this.formularioUsuario.CodigoRol;
    const codigosEmpresa = [...new Set(this.formularioUsuario.CodigosEmpresa)];
    if (!nombre || (codigo === null && !clave.trim())) {
      this.alertaServicio.MostrarAlerta('El nombre de usuario es obligatorio y debes indicar una contraseña al crearlo.');
      return;
    }
    if ((codigo === null || codigoRol !== this.codigoRolOriginalUsuario) &&
        (codigoRol === null || !this.roles().some((rol) => rol.CodigoRol === codigoRol && rol.Estatus === 1))) {
      this.alertaServicio.MostrarAlerta('Selecciona un rol activo para el usuario.');
      return;
    }
    if (codigosEmpresa.length === 0) {
      this.alertaServicio.MostrarAlerta('Selecciona al menos una empresa para el usuario.');
      return;
    }

    if (codigo !== null) {
      const empresasSeleccionadas = new Set(codigosEmpresa);
      const tieneAsociacionSinCodigo = this.asociaciones().some((asociacion) =>
        asociacion.CodigoUsuario === codigo &&
        !empresasSeleccionadas.has(asociacion.CodigoEmpresa) &&
        asociacion.CodigoUsuarioEmpresa === undefined,
      );
      if (tieneAsociacionSinCodigo) {
        this.alertaServicio.MostrarAlerta('No se puede quitar una empresa porque su asociación no tiene código.');
        return;
      }
    }

    const datos: UsuarioAdministracionInput = {
      NombreUsuario: nombre,
      NombreCompleto: this.textoOpcional(this.formularioUsuario.NombreCompleto),
      ApellidoCompleto: this.textoOpcional(this.formularioUsuario.ApellidoCompleto),
      Correo: this.textoOpcional(this.formularioUsuario.Correo),
      Telefono: this.textoOpcional(this.formularioUsuario.Telefono),
      Direccion: this.textoOpcional(this.formularioUsuario.Direccion),
    };
    if (clave.trim()) datos.Clave = clave;
    let usuarioGuardado = false;
    let operacion: Observable<RespuestaAdministracion<UsuarioAdministracion>>;
    if (codigo === null) {
      datos.CodigoRol = codigoRol ?? undefined;
      operacion = this.administracionServicio.CrearUsuario(datos).pipe(
        switchMap((respuesta) => {
          usuarioGuardado = true;
          return this.actualizarEmpresasUsuario(respuesta.data.CodigoUsuario, codigosEmpresa)
            .pipe(map(() => respuesta));
        }),
      );
    } else {
      if (codigoRol !== null && codigoRol !== this.codigoRolOriginalUsuario) datos.CodigoRol = codigoRol;
      operacion = this.administracionServicio.EditarUsuario(codigo, datos).pipe(
        switchMap((respuesta) => {
          usuarioGuardado = true;
          return this.actualizarEmpresasUsuario(codigo, codigosEmpresa)
            .pipe(map(() => respuesta));
        }),
      );
    }
    this.procesarOperacion(operacion, () => {
      this.mostrarFormularioUsuario.set(false);
      this.usuarioEnEdicion.set(null);
      this.invalidarYRecargar('usuarios');
    }, () => {
      if (!usuarioGuardado) return;
      this.mostrarFormularioUsuario.set(false);
      this.usuarioEnEdicion.set(null);
      this.invalidarYRecargar('usuarios');
    });
  }

  alternarEmpresaUsuario(codigoEmpresa: number, event: Event): void {
    const seleccionadas = new Set(this.formularioUsuario.CodigosEmpresa);
    if ((event.target as HTMLInputElement).checked) seleccionadas.add(codigoEmpresa);
    else seleccionadas.delete(codigoEmpresa);
    this.formularioUsuario.CodigosEmpresa = [...seleccionadas];
  }

  async confirmarEliminarUsuario(usuario: UsuarioAdministracion): Promise<void> {
    if (await this.alertaServicio.Confirmacion(
      '¿Eliminar usuario?',
      `Se eliminará el usuario ${usuario.NombreUsuario}.`,
      'Eliminar',
    )) {
      this.procesarOperacion(this.administracionServicio.EliminarUsuario(usuario.CodigoUsuario), () =>
        this.invalidarYRecargar('usuarios'),
      );
    }
  }

  nuevoUsuarioEmpresa(): void {
    this.asociacionEnEdicion.set(null);
    this.formularioAsociacion = this.nuevoFormularioAsociacion();
    this.formularioAsociacion.CodigoEmpresa =
      this.empresasDisponiblesAsociacion()[0]?.CodigoEmpresa ?? null;
    this.mostrarFormularioAsociacion.set(true);
  }

  empresasDisponiblesAsociacion(): Empresa[] {
    const usuario = this.formularioAsociacion.CodigoUsuario;
    if (usuario === null) return [];
    const edicion = this.asociacionEnEdicion();
    const asignadas = new Set(this.asociaciones()
      .filter((asociacion) => asociacion.CodigoUsuario === usuario &&
        !(edicion !== null && asociacion.CodigoUsuarioEmpresa === edicion))
      .map((asociacion) => asociacion.CodigoEmpresa));
    return this.empresas().filter((empresa) =>
      empresa.CodigoEmpresa !== undefined && !asignadas.has(empresa.CodigoEmpresa));
  }

  cambiarUsuarioAsociacion(codigoUsuario: number | null): void {
    this.formularioAsociacion.CodigoUsuario = codigoUsuario;
    if (!this.empresasDisponiblesAsociacion().some(
      (empresa) => empresa.CodigoEmpresa === this.formularioAsociacion.CodigoEmpresa,
    )) {
      this.formularioAsociacion.CodigoEmpresa = null;
    }
  }

  editarUsuarioEmpresa(asociacion: UsuarioEmpresa): void {
    if (asociacion.CodigoUsuarioEmpresa === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar una asociación sin código.');
      return;
    }
    this.asociacionEnEdicion.set(asociacion.CodigoUsuarioEmpresa);
    this.formularioAsociacion = {
      CodigoUsuario: asociacion.CodigoUsuario,
      CodigoEmpresa: asociacion.CodigoEmpresa,
    };
    this.mostrarFormularioAsociacion.set(true);
  }

  guardarAsociacion(): void {
    const { CodigoUsuario, CodigoEmpresa } = this.formularioAsociacion;
    if (CodigoUsuario === null || CodigoEmpresa === null) {
      this.alertaServicio.MostrarAlerta('Selecciona el usuario y la empresa.');
      return;
    }
    if (!this.empresasDisponiblesAsociacion().some((empresa) => empresa.CodigoEmpresa === CodigoEmpresa)) {
      this.alertaServicio.MostrarAlerta('La empresa ya está asignada al usuario o no está disponible.');
      return;
    }
    const datos: UsuarioEmpresaInput = { CodigoUsuario, CodigoEmpresa };
    const codigo = this.asociacionEnEdicion();
    const operacion = codigo === null
      ? this.administracionServicio.CrearAsociacion(datos)
      : this.administracionServicio.EditarAsociacion(codigo, datos);
    this.procesarOperacion(operacion, () => {
      this.mostrarFormularioAsociacion.set(false);
      this.invalidarYRecargar('asignaciones');
    });
  }

  async confirmarEliminarAsociacion(asociacion: UsuarioEmpresa): Promise<void> {
    if (asociacion.CodigoUsuarioEmpresa === undefined) return;
    if (await this.alertaServicio.Confirmacion(
      '¿Eliminar asociación?',
      'El usuario dejará de tener acceso a esta empresa.',
      'Eliminar',
    )) {
      this.procesarOperacion(this.administracionServicio.EliminarAsociacion(asociacion.CodigoUsuarioEmpresa), () =>
        this.invalidarYRecargar('asignaciones'),
      );
    }
  }

  nuevaEmpresa(): void {
    this.empresaEnEdicion.set(null);
    this.formularioEmpresa = this.nuevoFormularioEmpresa();
    this.mostrarFormularioEmpresa.set(true);
  }

  editarEmpresa(empresa: Empresa): void {
    if (empresa.CodigoEmpresa === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar una empresa sin código.');
      return;
    }
    this.empresaEnEdicion.set(empresa.CodigoEmpresa);
    this.formularioEmpresa = {
      NombreEmpresa: empresa.NombreEmpresa,
      RazonSocial: empresa.RazonSocial ?? '',
      NIT: empresa.NIT ?? '',
      NombrePropietario: empresa.NombrePropietario ?? '',
      Correo: empresa.Correo ?? '',
      Direccion: empresa.Direccion,
      Telefono: empresa.Telefono,
      Departamento: empresa.Departamento ?? '',
      Municipio: empresa.Municipio ?? '',
      ImagenUrl: empresa.ImagenUrl ?? '',
      Eslogan: empresa.Eslogan ?? '',
    };
    this.mostrarFormularioEmpresa.set(true);
  }

  guardarEmpresa(): void {
    const formulario = this.formularioEmpresa;
    const nombre = formulario.NombreEmpresa.trim();
    const direccion = formulario.Direccion.trim();
    const telefono = formulario.Telefono.trim();
    if (!nombre || !direccion || !telefono) {
      this.alertaServicio.MostrarAlerta('Indica el nombre, dirección y teléfono de la empresa.');
      return;
    }

    const datos: EmpresaAdministracionInput = {
      CodigoTipoEmpresa: null,
      NombreEmpresa: nombre,
      Direccion: direccion,
      Telefono: telefono,
      RazonSocial: this.textoOpcional(formulario.RazonSocial),
      NIT: this.textoOpcional(formulario.NIT),
      NombrePropietario: this.textoOpcional(formulario.NombrePropietario),
      Correo: this.textoOpcional(formulario.Correo),
      Departamento: this.textoOpcional(formulario.Departamento),
      Municipio: this.textoOpcional(formulario.Municipio),
      ImagenUrl: this.textoOpcional(formulario.ImagenUrl),
      Eslogan: this.textoOpcional(formulario.Eslogan),
    };
    const codigo = this.empresaEnEdicion();
    const operacion = codigo === null
      ? this.administracionServicio.CrearEmpresa(datos)
      : this.administracionServicio.EditarEmpresa(codigo, datos);
    this.procesarOperacion(operacion, () => {
      this.mostrarFormularioEmpresa.set(false);
      this.invalidarYRecargar('empresas');
    });
  }

  async confirmarEliminarEmpresa(empresa: Empresa): Promise<void> {
    if (empresa.CodigoEmpresa === undefined) return;
    if (await this.alertaServicio.Confirmacion(
      '¿Eliminar empresa?',
      `Se eliminará ${empresa.NombreEmpresa}.`,
      'Eliminar',
    )) {
      this.procesarOperacion(this.administracionServicio.EliminarEmpresa(empresa.CodigoEmpresa), () =>
        this.invalidarYRecargar('empresas'),
      );
    }
  }

  nuevoRol(): void {
    this.rolEnEdicion.set(null);
    this.formularioRol = this.nuevoFormularioRol();
    this.mostrarFormularioRol.set(true);
  }

  editarRol(rol: Rol): void {
    if (rol.CodigoRol === undefined) {
      this.alertaServicio.MostrarAlerta('No se puede editar un rol sin código.');
      return;
    }

    const codigo = rol.CodigoRol;
    this.cargandoRol.set(true);
    this.administracionServicio.ObtenerRol(codigo).subscribe({
      next: (respuesta) => {
        this.rolEnEdicion.set(codigo);
        this.formularioRol = {
          NombreRol: respuesta.data.NombreRol,
          NombresRecurso: [...new Set(['Dashboard', ...respuesta.data.NombresRecurso])],
        };
        this.mostrarFormularioRol.set(true);
        this.cargandoRol.set(false);
      },
      error: (error: unknown) => {
        this.cargandoRol.set(false);
        this.alertaServicio.MostrarError(error);
      },
    });
  }

  alternarModuloRol(valor: string, event: Event): void {
    if (valor === 'Dashboard') return;
    const seleccionados = new Set(this.formularioRol.NombresRecurso);
    if ((event.target as HTMLInputElement).checked) seleccionados.add(valor);
    else seleccionados.delete(valor);
    this.formularioRol.NombresRecurso = [...seleccionados];
  }

  guardarRol(): void {
    const NombreRol = this.formularioRol.NombreRol.trim();
    const NombresRecurso = [...new Set(['Dashboard', ...this.formularioRol.NombresRecurso])];
    if (!NombreRol) {
      this.alertaServicio.MostrarAlerta('El nombre del rol es obligatorio.');
      return;
    }
    const datos: RolCrearInput = { NombreRol, NombresRecurso };
    const codigo = this.rolEnEdicion();
    const operacion = codigo === null
      ? this.administracionServicio.CrearRol(datos)
      : this.administracionServicio.EditarRol(codigo, datos);
    this.procesarOperacion(operacion, () => {
      this.mostrarFormularioRol.set(false);
      this.rolEnEdicion.set(null);
      this.invalidarYRecargar('roles');
    });
  }

  nombreUsuario(codigo: number): string {
    return this.nombreUsuarioPorCodigo().get(codigo) ?? `Usuario ${codigo}`;
  }

  nombreEmpresa(codigo: number): string {
    return this.nombreEmpresaPorCodigo().get(codigo) ?? `Empresa ${codigo}`;
  }

  nombreRol(codigo: number): string {
    return this.nombreRolPorCodigo().get(codigo) ?? `Rol ${codigo}`;
  }

  nombreRolDeUsuario(codigoUsuario: number): string {
    const codigoRol = this.usuarios().find((usuario) => usuario.CodigoUsuario === codigoUsuario)?.CodigoRol;
    return codigoRol == null ? 'Sin rol' : this.nombreRol(codigoRol);
  }

  cancelarFormulario(): void {
    this.mostrarFormularioUsuario.set(false);
    this.mostrarFormularioAsociacion.set(false);
    this.mostrarFormularioEmpresa.set(false);
    this.mostrarFormularioRol.set(false);
    this.rolEnEdicion.set(null);
  }

  private procesarOperacion<T>(
    operacion: Observable<RespuestaAdministracion<T>>,
    alCompletar: () => void,
    alFallar?: () => void,
  ): void {
    this.guardando.set(true);
    operacion.subscribe({
      next: (respuesta) => {
        this.guardando.set(false);
        this.alertaServicio.MostrarToast(respuesta.message);
        alCompletar();
      },
      error: (error: unknown) => {
        this.guardando.set(false);
        this.alertaServicio.MostrarError(error);
        alFallar?.();
      },
    });
  }

  private invalidarYRecargar(seccion: SeccionAdministracion): void {
    this.seccionesCargadas.delete(seccion);
    if (seccion === 'usuarios' || seccion === 'asignaciones') this.asociacionesCargadas = false;
    if (seccion === 'usuarios' || seccion === 'empresas' || seccion === 'roles') {
      this.seccionesCargadas.delete('asignaciones');
    }
    if (seccion === 'empresas' || seccion === 'roles') this.seccionesCargadas.delete('usuarios');
    if (this.seccion() === seccion) this.cargarSeccion();
  }

  private errorCarga(error: unknown): void {
    this.cargando.set(false);
    this.alertaServicio.MostrarError(error);
  }

  private textoOpcional(valor: string): string | null {
    return valor.trim() || null;
  }

  private nuevoFormularioUsuario(): FormularioUsuario {
    return {
      NombreUsuario: '',
      CodigoRol: null,
      CodigosEmpresa: [],
      NombreCompleto: '',
      ApellidoCompleto: '',
      Clave: '',
      Correo: '',
      Telefono: '',
      Direccion: '',
    };
  }

  private nuevoFormularioAsociacion(): FormularioAsociacion {
    return {
      CodigoUsuario: this.usuarios()[0]?.CodigoUsuario ?? null,
      CodigoEmpresa: this.empresas()[0]?.CodigoEmpresa ?? null,
    };
  }

  private actualizarEmpresasUsuario(codigoUsuario: number, codigosEmpresa: number[]): Observable<unknown> {
    const empresasSeleccionadas = new Set(codigosEmpresa);
    const asociacionesActuales = this.asociaciones()
      .filter((asociacion) => asociacion.CodigoUsuario === codigoUsuario);
    const codigosActuales = new Set(asociacionesActuales.map((asociacion) => asociacion.CodigoEmpresa));

    const operaciones: Observable<unknown>[] = [
      ...codigosEmpresa
        .filter((codigoEmpresa) => !codigosActuales.has(codigoEmpresa))
        .map((CodigoEmpresa) => this.administracionServicio.CrearAsociacion({ CodigoUsuario: codigoUsuario, CodigoEmpresa })),
      ...asociacionesActuales
        .filter((asociacion): asociacion is UsuarioEmpresa & { CodigoUsuarioEmpresa: number } =>
          !empresasSeleccionadas.has(asociacion.CodigoEmpresa) &&
          asociacion.CodigoUsuarioEmpresa !== undefined,
        )
        .map((asociacion) => this.administracionServicio.EliminarAsociacion(asociacion.CodigoUsuarioEmpresa)),
    ];
    return operaciones.length > 0 ? forkJoin(operaciones) : of(null);
  }

  private nuevoFormularioEmpresa(): FormularioEmpresa {
    return {
      NombreEmpresa: '',
      RazonSocial: '',
      NIT: '',
      NombrePropietario: '',
      Correo: '',
      Direccion: '',
      Telefono: '',
      Departamento: '',
      Municipio: '',
      ImagenUrl: '',
      Eslogan: '',
    };
  }

  private nuevoFormularioRol(): FormularioRol {
    return { NombreRol: '', NombresRecurso: ['Dashboard'] };
  }

}
