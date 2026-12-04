import { Component, computed, effect, signal } from '@angular/core';
import { GraficaDonaComponent } from '../../Componentes/grafica-dona/grafica-dona.component';
import { DashboardServicio, EstadisticasDashboard } from '../../Servicios/Api/DashboardServicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';

@Component({
  selector: 'app-dashboard',
  imports: [GraficaDonaComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent {
  readonly datos = signal<EstadisticasDashboard | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  private readonly reintento = signal(0);
  readonly datosActuales = computed(() => this.datos()?.CodigoEmpresa === this.empresa.codigoEmpresa() ? this.datos() : null);
  readonly segmentos = computed(() => {
    const resultados = this.datosActuales()?.ResultadosEjecucion;
    if (!resultados?.Autorizado || !resultados.PorResultado || !resultados.SinResultadoRegistrado) return [];
    return [...resultados.PorResultado, resultados.SinResultadoRegistrado].map((resultado) => ({
      id: resultado.CodigoResultadoEjecucion,
      nombre: resultado.Nombre,
      cantidad: resultado.ResultadosRegistrados,
      detalle: `${resultado.CasosDistintos} casos distintos${resultado.Estatus === 0 ? ' · Inactivo' : ''}`,
    }));
  });
  readonly totalDetalles = computed(() => this.segmentos().reduce((suma, segmento) => suma + segmento.cantidad, 0));

  constructor(
    private readonly servicio: DashboardServicio,
    readonly empresa: EmpresaSeleccionadaServicio,
  ) {
    effect((onCleanup) => {
      const codigo = this.empresa.codigoEmpresa();
      const reintento = this.reintento();
      this.datos.set(null);
      this.error.set('');
      if (codigo === null) {
        this.cargando.set(false);
        return;
      }
      this.cargando.set(true);
      const esActual = () => this.empresa.codigoEmpresa() === codigo && this.reintento() === reintento;
      const solicitud = this.servicio.Estadisticas(codigo).subscribe({
        next: (datos) => {
          if (!esActual()) return;
          this.datos.set(datos);
          this.cargando.set(false);
        },
        error: () => {
          if (!esActual()) return;
          this.error.set('No se pudieron cargar las estadísticas de la empresa.');
          this.cargando.set(false);
        },
      });
      onCleanup(() => solicitud.unsubscribe());
    });
  }

  actualizar(): void {
    this.reintento.update((valor) => valor + 1);
  }
}
