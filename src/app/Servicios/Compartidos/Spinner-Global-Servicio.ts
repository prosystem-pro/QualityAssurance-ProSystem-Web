import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SpinnerGlobalServicio {
  private readonly estadoSpinner = new BehaviorSubject<boolean>(false);
  readonly spinner$ = this.estadoSpinner.asObservable();

  mostrar(): void {
    this.estadoSpinner.next(true);
  }

  ocultar(): void {
    this.estadoSpinner.next(false);
  }
}
