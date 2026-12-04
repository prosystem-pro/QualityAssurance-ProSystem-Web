import { Component, input } from '@angular/core';

@Component({
  selector: 'app-estado-incidencia',
  template: `
    <span class="estado" [class]="'estado estado-' + codigo()">
      <span class="icono" aria-hidden="true">{{ icono() }}</span>
      {{ nombre() || 'Estado desconocido' }}
    </span>
  `,
  styles: [`
    .estado { display: inline-flex; align-items: center; gap: .35rem; padding: .25rem .65rem;
      border-radius: 1rem; font-size: .78rem; font-weight: 600; white-space: nowrap;
      background: var(--bs-secondary-bg); color: var(--bs-secondary-color); }
    .icono { font-size: .95rem; line-height: 1; }
    .estado-1 { background: #e8f1ff; color: #174e9c; }
    .estado-2 { background: #fff3d4; color: #805500; }
    .estado-3 { background: #def5e7; color: #146638; }
    .estado-4 { background: #e8edf0; color: #425461; }
    .estado-5 { background: #fce7e7; color: #9c2929; }
  `],
})
export class EstadoIncidenciaComponent {
  readonly codigo = input<number | null>(null);
  readonly nombre = input<string | null>(null);

  icono(): string {
    switch (this.codigo()) {
      case 1: return '●';
      case 2: return '◷';
      case 3: return '✓';
      case 4: return '■';
      case 5: return '↻';
      default: return '•';
    }
  }
}
