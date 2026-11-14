import { Component, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { finalize } from 'rxjs';
import { DashboardServicio, EmpresaDashboard } from '../../Servicios/Api/DashboardServicio';
import { LoginServicio } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { SpinnerGlobalServicio } from '../../Servicios/Compartidos/Spinner-Global-Servicio';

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

  constructor(
    private readonly dashboardServicio: DashboardServicio,
    private readonly loginServicio: LoginServicio,
    private readonly spinner: SpinnerGlobalServicio,
    private readonly alertaServicio: AlertaServicio,
    private readonly empresaSeleccionadaServicio: EmpresaSeleccionadaServicio,
  ) { }

  get nombreUsuario(): string {
    return this.loginServicio.ObtenerUsuario()?.NombreUsuario || 'Usuario';
  }

  seleccionarEmpresa(event: Event): void {
    const codigoEmpresa = (event.target as HTMLSelectElement).value;
    const codigoSeleccionado = codigoEmpresa ? Number(codigoEmpresa) : null;
    this.codigoEmpresaSeleccionada.set(codigoSeleccionado);
    this.empresaSeleccionadaServicio.seleccionar(codigoSeleccionado);
  }

  ngOnInit(): void {
    this.spinner.mostrar();
    this.dashboardServicio.ObtenerEmpresas().pipe(
      finalize(() => this.spinner.ocultar()),
    ).subscribe({
      next: (respuesta) => {
        const empresas = respuesta.data;
        this.empresas.set(empresas);
        const empresaInicial =
          empresas.find((empresa) => empresa.EsEmpresaPrincipal) ?? empresas[0] ?? null;
        const codigoEmpresa = empresaInicial?.CodigoEmpresa ?? null;
        this.codigoEmpresaSeleccionada.set(codigoEmpresa);
        this.empresaSeleccionadaServicio.seleccionar(codigoEmpresa);
      },
      error: (error: unknown) => {
        this.errorEmpresas.set('No fue posible cargar las empresas. Intenta nuevamente.');
        this.alertaServicio.MostrarError(error);
      },
    });
  }
}
