import { Component, HostListener, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DashboardServicio, EmpresaDashboard } from '../../Servicios/Api/DashboardServicio';
import { LoginServicio } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
})
export class SidebarComponent implements OnInit {
  readonly empresas = signal<EmpresaDashboard[]>([]);
  readonly codigoEmpresaSeleccionada = signal<number | null>(null);
  readonly errorEmpresas = signal('');
  readonly menuCuentaAbierto = signal(false);
  readonly codigoEmpresaPendiente = signal<number | null>(null);
  readonly cargandoContexto = signal(false);

  constructor(
    private readonly dashboardServicio: DashboardServicio,
    private readonly loginServicio: LoginServicio,
    private readonly alertaServicio: AlertaServicio,
    private readonly empresaSeleccionadaServicio: EmpresaSeleccionadaServicio,
  ) { }

  get nombreUsuario(): string {
    return this.loginServicio.ObtenerUsuario()?.NombreUsuario || 'Usuario';
  }

  seleccionarEmpresa(event: Event): void {
    const codigoSeleccionado = Number((event.target as HTMLSelectElement).value);
    if (!Number.isInteger(codigoSeleccionado) || codigoSeleccionado <= 0 ||
        codigoSeleccionado === this.codigoEmpresaSeleccionada()) {
      this.limpiarCambioPendiente();
      return;
    }

    this.codigoEmpresaPendiente.set(codigoSeleccionado);
    this.cambiarContexto(codigoSeleccionado);
  }

  alternarMenuCuenta(): void {
    this.menuCuentaAbierto.update((abierto) => !abierto);
  }

  cerrarMenuCuenta(): void {
    this.menuCuentaAbierto.set(false);
  }

  cerrarSesion(): void {
    this.loginServicio.CerrarSesion();
    this.cerrarMenuCuenta();
  }

  @HostListener('document:click')
  cerrarMenuCuentaAlHacerClicFuera(): void {
    this.cerrarMenuCuenta();
  }

  @HostListener('document:keydown.escape')
  cerrarMenuCuentaConEscape(): void {
    this.cerrarMenuCuenta();
  }

  ngOnInit(): void {
    this.dashboardServicio.ObtenerEmpresas().subscribe({
      next: (respuesta) => {
        const empresas = respuesta.data;
        this.empresas.set(empresas);
        const usuario = this.loginServicio.ObtenerUsuario();
        const empresaInicial = empresas.find((empresa) => empresa.CodigoEmpresa === usuario?.CodigoEmpresa) ??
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
