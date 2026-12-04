import { Component, computed, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';

export interface SegmentoDona {
  id: number | null;
  nombre: string;
  cantidad: number;
  porcentaje?: number;
  detalle?: string;
}

@Component({
  selector: 'app-grafica-dona',
  imports: [DecimalPipe],
  templateUrl: './grafica-dona.component.html',
  styleUrl: './grafica-dona.component.css',
})
export class GraficaDonaComponent {
  readonly segmentos = input.required<SegmentoDona[]>();
  readonly valorCentral = input.required<string>();
  readonly etiquetaCentral = input.required<string>();
  readonly contorno = input(false);

  readonly elementos = computed(() => this.segmentos().map((segmento, indice) => ({
    ...segmento,
    color: this.color(segmento.nombre, indice, segmento.id),
  })));
  readonly fondo = computed(() => {
    const elementos = this.elementos();
    const total = elementos.reduce((suma, elemento) => suma + elemento.cantidad, 0);
    if (total <= 0) return '#e2e8f0';
    let inicio = 0;
    const partes = elementos.filter((elemento) => elemento.cantidad > 0).map((elemento) => {
      const fin = inicio + elemento.cantidad / total * 100;
      const parte = `${elemento.color} ${inicio}% ${fin}%`;
      inicio = fin;
      return parte;
    });
    return `conic-gradient(${partes.join(', ')})`;
  });
  readonly total = computed(() => this.segmentos().reduce((suma, segmento) => suma + segmento.cantidad, 0));
  readonly porciones = computed(() => {
    const total = this.total();
    if (total <= 0) return [];
    let inicio = -Math.PI / 2;
    return this.elementos().filter((elemento) => elemento.cantidad > 0).map((elemento) => {
      const angulo = elemento.cantidad / total * Math.PI * 2;
      const fin = inicio + angulo;
      const punto = (radio: number, anguloPunto: number) =>
        `${(50 + radio * Math.cos(anguloPunto)).toFixed(6)} ${(50 + radio * Math.sin(anguloPunto)).toFixed(6)}`;
      const arcoMayor = angulo > Math.PI ? 1 : 0;
      const trayectoria = `M ${punto(48, inicio)} A 48 48 0 ${arcoMayor} 1 ${punto(48, fin)} ` +
        `L ${punto(35, fin)} A 35 35 0 ${arcoMayor} 0 ${punto(35, inicio)} Z`;
      inicio = fin;
      return { id: elemento.id, color: elemento.color, trayectoria };
    });
  });

  private color(nombre: string, indice: number, id: number | null): string {
    if (id === null) return '#94a3b8';
    const normalizado = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    if (normalizado.includes('APROB') || normalizado.includes('PASA')) return '#16a36a';
    if (normalizado.includes('FALL') || normalizado.includes('ERROR')) return '#e05252';
    if (normalizado.includes('BLOQUE')) return '#e19a20';
    if (normalizado.includes('PENDIENT') || normalizado.includes('NO EJECUT') || normalizado.includes('SIN EJECUT')) return '#64748b';
    const colores = ['#6366f1', '#0891b2', '#a855f7', '#db2777', '#ea580c', '#0d9488'];
    return colores[indice % colores.length];
  }
}
