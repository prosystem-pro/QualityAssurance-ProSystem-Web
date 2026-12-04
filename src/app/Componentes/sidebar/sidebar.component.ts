import { Component, ElementRef, HostListener, OnInit, ViewChild, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { finalize } from 'rxjs';
import { DashboardServicio, EmpresaDashboard } from '../../Servicios/Api/DashboardServicio';
import { LoginServicio, tienePermiso } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';

@Component({
  selector: 'app-sidebar',
  imports: [FormsModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent implements OnInit {
  readonly empresas = signal<EmpresaDashboard[]>([]);
  readonly codigoEmpresaSeleccionada = signal<number | null>(null);
  readonly errorEmpresas = signal('');
  readonly menuCuentaAbierto = signal(false);
  readonly menuMovilAbierto = signal(false);
  readonly codigoEmpresaPendiente = signal<number | null>(null);
  readonly cargandoContexto = signal(false);
  readonly temaOscuro = signal(false);
  readonly guardandoTemaOscuro = signal(false);
  @ViewChild('menuMovilToggle') private menuMovilToggle?: ElementRef<HTMLButtonElement>;

  constructor(
    private readonly dashboardServicio: DashboardServicio,
    private readonly loginServicio: LoginServicio,
    private readonly alertaServicio: AlertaServicio,
    private readonly empresaSeleccionadaServicio: EmpresaSeleccionadaServicio,
  ) { }

  get nombreUsuario(): string {
    return this.loginServicio.ObtenerUsuario()?.NombreUsuario || 'Usuario';
  }

  get puedeVerDashboard(): boolean {
    return tienePermiso(this.loginServicio.ObtenerUsuario(), 'Dashboard', 'ListadoDashboard');
  }

  get puedeVerCasos(): boolean {
    return tienePermiso(this.loginServicio.ObtenerUsuario(), 'CasosDePrueba', 'ListadoCasoPrueba');
  }

  get puedeVerEjecuciones(): boolean {
    return tienePermiso(this.loginServicio.ObtenerUsuario(), 'EjecucionPrueba', 'ListadoEjecucionPrueba');
  }

  get puedeVerIncidencias(): boolean {
    const usuario = this.loginServicio.ObtenerUsuario();
    return tienePermiso(usuario, 'Incidencia', 'ListadoIncidencia') ||
      tienePermiso(usuario, 'Incidencia', 'ListadoMisIncidencias');
  }

  get puedeAdministrar(): boolean {
    const usuario = this.loginServicio.ObtenerUsuario();
    return tienePermiso(usuario, 'Usuario', 'ListadoUsuario') &&
      tienePermiso(usuario, 'Empresa', 'ListadoEmpresa') &&
      tienePermiso(usuario, 'Rol', 'ListadoRol');
  }

  seleccionarEmpresa(valor: number | string): void {
    const codigoSeleccionado = Number(valor);
    if (!Number.isInteger(codigoSeleccionado) || codigoSeleccionado <= 0 ||
        codigoSeleccionado === this.codigoEmpresaSeleccionada()) {
      this.limpiarCambioPendiente();
      return;
    }

    this.codigoEmpresaPendiente.set(codigoSeleccionado);
    this.cambiarContexto(codigoSeleccionado);
  }

  esEmpresaActiva(codigoEmpresa: number | undefined): boolean {
    return codigoEmpresa !== undefined && codigoEmpresa === this.codigoEmpresaSeleccionada();
  }

  alternarMenuCuenta(): void {
    this.menuCuentaAbierto.update((abierto) => !abierto);
  }

  cerrarMenuCuenta(): void {
    this.menuCuentaAbierto.set(false);
  }

  alternarMenuMovil(): void {
    this.menuMovilAbierto.update((abierto) => !abierto);
    if (!this.menuMovilAbierto()) this.cerrarMenuCuenta();
  }

  cerrarMenuMovil(restaurarFoco = false): void {
    const estabaAbierto = this.menuMovilAbierto();
    this.menuMovilAbierto.set(false);
    this.cerrarMenuCuenta();
    if (restaurarFoco && estabaAbierto) this.menuMovilToggle?.nativeElement.focus();
  }

  cerrarSesion(): void {
    this.loginServicio.CerrarSesion();
    this.temaOscuro.set(false);
    this.cerrarMenuMovil();
  }

  alternarTemaOscuro(): void {
    if (this.guardandoTemaOscuro()) return;

    const temaOscuro = !this.temaOscuro();
    this.guardandoTemaOscuro.set(true);
    this.loginServicio
      .ActualizarTemaOscuro(temaOscuro)
      .pipe(finalize(() => this.guardandoTemaOscuro.set(false)))
      .subscribe({
        next: () => {
          this.temaOscuro.set(temaOscuro);
          this.alertaServicio.MostrarToast(
            temaOscuro ? 'Tema oscuro activado.' : 'Tema claro activado.',
          );
        },
        error: (error: unknown) => this.alertaServicio.MostrarError(error),
      });
  }

  @HostListener('document:click')
  cerrarMenuCuentaAlHacerClicFuera(): void {
    this.cerrarMenuCuenta();
  }

  @HostListener('document:keydown.escape')
  cerrarMenuCuentaConEscape(): void {
    this.cerrarMenuMovil(true);
  }

  ngOnInit(): void {
    this.temaOscuro.set(this.loginServicio.ObtenerUsuario()?.TemaOscuro === true);
    this.dashboardServicio.ObtenerEmpresas().subscribe({
      next: (respuesta) => {
        const empresas = respuesta.data;
        this.empresas.set(empresas);
        const usuario = this.loginServicio.ObtenerUsuario();
        const codigoEmpresaSesion = this.loginServicio.ObtenerCodigoEmpresa();
        const empresaInicial = empresas.find((empresa) => empresa.CodigoEmpresa === codigoEmpresaSesion) ??
          empresas.find((empresa) => empresa.EsEmpresaPrincipal) ?? empresas[0] ?? null;
        const codigoEmpresa = empresaInicial?.CodigoEmpresa ?? null;
        this.codigoEmpresaSeleccionada.set(codigoEmpresa);
        this.empresaSeleccionadaServicio.seleccionar(codigoEmpresa, usuario?.CodigoRol ?? null);
      },
      error: (error: unknown) => {
        this.errorEmpresas.set('No fue posible cargar las empresas. Intenta nuevamente.');
        this.alertaServicio.MostrarError(error);
      },
    });
  }

  private cambiarContexto(codigoEmpresa: number): void {
    this.cargandoContexto.set(true);
    this.loginServicio.CambiarEmpresa(codigoEmpresa).subscribe({
      next: (respuesta) => {
        const usuario = respuesta.data?.usuario;
        const codigoRol = usuario?.CodigoRol ?? null;
        this.temaOscuro.set(usuario?.TemaOscuro === true);
        this.codigoEmpresaSeleccionada.set(codigoEmpresa);
        this.empresaSeleccionadaServicio.seleccionar(codigoEmpresa, codigoRol);
        this.limpiarCambioPendiente();
        this.alertaServicio.MostrarToast('Empresa activa actualizada.');
      },
      error: (error: unknown) => {
        this.limpiarCambioPendiente();
        this.alertaServicio.MostrarError(error);
      },
    });
  }

  private limpiarCambioPendiente(): void {
    this.codigoEmpresaPendiente.set(null);
    this.cargandoContexto.set(false);
  }
}
