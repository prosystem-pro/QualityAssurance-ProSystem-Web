import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, defer, finalize } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SpinnerGlobalServicio {
  private readonly estadoSpinner = new BehaviorSubject<boolean>(false);
  private operacionesActivas = 0;
  readonly spinner$ = this.estadoSpinner.asObservable();

  mostrar(): void {
    this.operacionesActivas += 1;
    this.estadoSpinner.next(true);
  }

  ocultar(): void {
    this.operacionesActivas -= 1;
    this.estadoSpinner.next(this.operacionesActivas > 0);
  }
}

export const SpinnerGlobalInterceptor: HttpInterceptorFn = (solicitud, siguiente) => {
  const spinner = inject(SpinnerGlobalServicio);
  spinner.mostrar();

  return defer(() => siguiente(solicitud)).pipe(
    finalize(() => spinner.ocultar()),
  );
};