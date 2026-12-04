import { Component, effect, ElementRef, input, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-visor-imagen',
  template: `
    <button #miniatura type="button" class="miniatura" (click)="abierta.set(true)"
      [attr.aria-label]="'Ampliar imagen ' + nombre()">
      <img [src]="url()" [alt]="nombre()">
    </button>
    @if (abierta()) {
      <div class="visor-fondo" (click)="cerrar(); $event.stopPropagation()" (keydown.escape)="cerrar(); $event.stopPropagation()">
        <section class="visor" role="dialog" aria-modal="true" [attr.aria-label]="'Imagen ampliada: ' + nombre()"
          (click)="$event.stopPropagation()" (keydown.tab)="$event.preventDefault(); $event.stopPropagation()">
          <header>
            <span>{{ nombre() }}</span>
            <button #cerrarBoton type="button" class="cerrar" aria-label="Cerrar imagen" (click)="cerrar()">×</button>
          </header>
          <div class="contenido"><img [src]="url()" [alt]="nombre()"></div>
        </section>
      </div>
    }
  `,
  styles: [`
    :host { display: block; width: 100%; height: 100%; }
    .miniatura { display: block; width: 100%; height: 100%; padding: 0; border: 0;
      background: transparent; cursor: zoom-in; }
    .miniatura img { display: block; width: 100%; height: 100%; object-fit: contain; }
    .miniatura:focus-visible, .cerrar:focus-visible { outline: 3px solid #5b9ef5; outline-offset: 2px; }
    .visor-fondo { position: fixed; inset: 0; z-index: 1090; display: flex; align-items: center;
      justify-content: center; padding: 1rem; background: rgb(10 20 30 / 75%); }
    .visor { display: flex; flex-direction: column; width: min(100%, 1050px); max-height: 92vh;
      background: var(--bs-body-bg); color: var(--bs-body-color); border-radius: .75rem; overflow: hidden;
      box-shadow: 0 1rem 3rem rgb(0 0 0 / 35%); }
    header { display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: .65rem 1rem; border-bottom: 1px solid var(--bs-border-color); }
    header span { overflow-wrap: anywhere; }
    .cerrar { flex: 0 0 auto; border: 0; background: transparent; color: inherit;
      font-size: 1.8rem; line-height: 1; cursor: pointer; }
    .contenido { min-height: 0; overflow: auto; display: flex; justify-content: center; padding: .75rem; }
    .contenido img { display: block; max-width: 100%; max-height: 75vh; object-fit: contain; }
  `],
})
export class VisorImagenComponent {
  readonly url = input.required<string>();
  readonly nombre = input('Imagen');
  readonly abierta = signal(false);
  private readonly miniatura = viewChild<ElementRef<HTMLButtonElement>>('miniatura');
  private readonly cerrarBoton = viewChild<ElementRef<HTMLButtonElement>>('cerrarBoton');

  constructor() {
    effect(() => this.cerrarBoton()?.nativeElement.focus());
  }

  cerrar(): void {
    this.abierta.set(false);
    this.miniatura()?.nativeElement.focus();
  }
}
