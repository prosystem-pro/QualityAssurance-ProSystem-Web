import { DOCUMENT } from '@angular/common';
import { AfterViewInit, Directive, ElementRef, HostListener, inject, OnDestroy } from '@angular/core';

@Directive({ selector: '[appEnfoqueModal]' })
export class EnfoqueModalDirective implements AfterViewInit, OnDestroy {
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly documento = inject(DOCUMENT);
  private readonly anterior = this.documento.activeElement;

  ngAfterViewInit(): void {
    this.elemento.querySelector<HTMLElement>('[autofocus]')?.focus();
  }

  ngOnDestroy(): void {
    const activo = this.documento.activeElement;
    if ((activo === this.documento.body || this.elemento.contains(activo)) &&
        this.anterior instanceof HTMLElement && this.anterior.isConnected) {
      this.anterior.focus();
    }
  }

  @HostListener('keydown.tab', ['$event'])
  contenerEnfoque(evento: Event): void {
    if (!(evento instanceof KeyboardEvent)) return;
    const controles = Array.from(this.elemento.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], summary, [tabindex]:not([tabindex="-1"])',
    )).filter((control) => control.getClientRects().length > 0);
    if (!controles.length) { evento.preventDefault(); return; }
    const primero = controles[0];
    const ultimo = controles[controles.length - 1];
    if (evento.shiftKey && this.documento.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && this.documento.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  }
}
