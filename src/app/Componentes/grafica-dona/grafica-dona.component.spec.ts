import { TestBed } from '@angular/core/testing';
import { GraficaDonaComponent, SegmentoDona } from './grafica-dona.component';

describe('GraficaDonaComponent con contorno', () => {
  const segmentos: SegmentoDona[] = [
    { id: 1, nombre: 'Aprobado', cantidad: 1 },
    { id: 2, nombre: 'Fallido', cantidad: 3 },
    { id: null, nombre: 'Sin resultado', cantidad: 0 },
  ];

  it('dibuja sectores proporcionales sólidos y separados, conservando las categorías vacías en la leyenda', () => {
    const fixture = TestBed.createComponent(GraficaDonaComponent);
    fixture.componentRef.setInput('segmentos', segmentos);
    fixture.componentRef.setInput('valorCentral', '4');
    fixture.componentRef.setInput('etiquetaCentral', 'registros');
    fixture.componentRef.setInput('contorno', true);
    fixture.detectChanges();

    const sectores = fixture.nativeElement.querySelectorAll('svg path') as NodeListOf<SVGPathElement>;
    expect(sectores.length).toBe(2);
    expect(sectores[0].getAttribute('d')).toContain('M 50.000000 2.000000 A 48 48 0 0 1 98.000000 50.000000');
    expect(sectores[1].getAttribute('d')).toContain('A 48 48 0 1 1');
    expect(sectores[0].getAttribute('fill')).toBe('#16a36a');
    expect(sectores[0].getAttribute('fill-opacity')).toBeNull();
    expect(sectores[0].getAttribute('stroke')).toBe('var(--quality-surface, #fff)');
    expect(fixture.nativeElement.querySelectorAll('.legend li').length).toBe(3);
    expect(fixture.nativeElement.textContent).toContain('Sin resultado');
    expect(fixture.nativeElement.textContent).toContain('4 registros');
  });

  it('representa un único segmento completo y un total vacío sin arcos inválidos', () => {
    const fixture = TestBed.createComponent(GraficaDonaComponent);
    fixture.componentRef.setInput('segmentos', [segmentos[0]]);
    fixture.componentRef.setInput('valorCentral', '1');
    fixture.componentRef.setInput('etiquetaCentral', 'registro');
    fixture.componentRef.setInput('contorno', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('svg path').length).toBe(0);
    const circulo = fixture.nativeElement.querySelector('svg circle') as SVGCircleElement;
    expect(fixture.nativeElement.querySelectorAll('svg circle').length).toBe(1);
    expect(circulo.getAttribute('stroke')).toBe('#16a36a');
    expect(circulo.getAttribute('stroke-opacity')).toBeNull();

    fixture.componentRef.setInput('segmentos', [{ ...segmentos[0], cantidad: 0 }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('svg path').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('svg circle').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('0%');
  });
});
