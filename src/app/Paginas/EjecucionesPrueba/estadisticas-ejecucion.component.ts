import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, input, signal } from '@angular/core';
import { GraficaDonaComponent } from '../../Componentes/grafica-dona/grafica-dona.component';
import { EstadisticasEjecucion, EjecucionesPruebaServicio } from '../../Servicios/Api/EjecucionesPruebaServicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';

@Component({
  selector: 'app-estadisticas-ejecucion',
  imports: [DecimalPipe, GraficaDonaComponent],
  templateUrl: './estadisticas-ejecucion.component.html',
  styleUrl: './estadisticas-ejecucion.component.css',
})
export class EstadisticasEjecucionComponent {
  readonly codigo = input.required<number>();
  readonly version = input(0);
  readonly datos = signal<EstadisticasEjecucion | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  private readonly reintento = signal(0);
  private readonly contexto = signal<{ codigo: number; empresa: number; version: number; reintento: number } | null>(null);
  readonly datosActuales = computed(() => {
    const contexto = this.contexto();
    return contexto?.codigo === this.codigo() && contexto.empresa === this.empresa.codigoEmpresa() &&
      contexto.version === this.version() && contexto.reintento === this.reintento()
      ? this.datos() : null;
  });
  readonly segmentos = computed(() => {
    const datos = this.datosActuales();
    return datos ? [...datos.Resultados, datos.SinResultadoRegistrado].map((resultado) => ({
      id: resultado.CodigoResultadoEjecucion,
      nombre: resultado.Nombre,
      cantidad: resultado.CantidadCasos,
      porcentaje: resultado.Porcentaje,
      detalle: resultado.Estatus === 0 ? 'Inactivo' : undefined,
    })) : [];
  });

  constructor(
    private readonly servicio: EjecucionesPruebaServicio,
    private readonly empresa: EmpresaSeleccionadaServicio,
  ) {
    effect((onCleanup) => {
      const codigo = this.codigo();
      const empresa = this.empresa.codigoEmpresa();
      const version = this.version();
      const reintento = this.reintento();
      this.datos.set(null);
      this.contexto.set(null);
      this.error.set('');
      if (empresa === null) {
        this.cargando.set(false);
        return;
      }
      this.cargando.set(true);
      const esActual = () => this.codigo() === codigo && this.empresa.codigoEmpresa() === empresa &&
        this.version() === version && this.reintento() === reintento;
      const solicitud = this.servicio.Estadisticas(codigo, empresa).subscribe({
        next: (datos) => {
          if (!esActual()) return;
          this.contexto.set({ codigo, empresa, version, reintento });
          this.datos.set(datos);
          this.cargando.set(false);
        },
        error: () => {
          if (!esActual()) return;
          this.error.set('No se pudieron cargar las estadísticas de esta ejecución.');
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
