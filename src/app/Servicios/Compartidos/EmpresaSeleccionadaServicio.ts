import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class EmpresaSeleccionadaServicio {
  readonly codigoEmpresa = signal<number | null>(null);
  readonly codigoRol = signal<number | null>(null);

  seleccionar(codigo: number | null, codigoRol: number | null = null): void {
    this.codigoEmpresa.set(codigo);
    this.codigoRol.set(codigoRol);
  }
}
