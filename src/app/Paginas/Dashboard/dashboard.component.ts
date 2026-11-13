import { Component, OnInit, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardServicio, EmpresaDashboard } from '../../Servicios/Api/DashboardServicio';
import { LoginServicio } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { SpinnerGlobalServicio } from '../../Servicios/Compartidos/Spinner-Global-Servicio';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  readonly empresas = signal<EmpresaDashboard[]>([]);
  readonly codigoEmpresaSeleccionada = signal<number | null>(null);
  readonly empresaSeleccionada = computed(
    () => this.empresas().find((empresa) => empresa.CodigoEmpresa === this.codigoEmpresaSeleccionada()) ?? null,
  );
  readonly errorEmpresas = signal('');

  constructor(
    private readonly dashboardServicio: DashboardServicio,
    private readonly loginServicio: LoginServicio,
    private spinner: SpinnerGlobalServicio,
    private readonly alertaServicio: AlertaServicio,
  ) { }

  get nombreUsuario(): string {
    return this.loginServicio.ObtenerUsuario()?.NombreUsuario || 'Usuario';
  }

  seleccionarEmpresa(event: Event): void {
    const codigoEmpresa = (event.target as HTMLSelectElement).value;
    this.codigoEmpresaSeleccionada.set(codigoEmpresa ? Number(codigoEmpresa) : null);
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
        this.codigoEmpresaSeleccionada.set(empresaInicial?.CodigoEmpresa ?? null);
      },
      error: (error: unknown) => {
        this.errorEmpresas.set('No fue posible cargar las empresas. Intenta nuevamente.');
        this.alertaServicio.MostrarError(error);
      },
    });
  }
}
