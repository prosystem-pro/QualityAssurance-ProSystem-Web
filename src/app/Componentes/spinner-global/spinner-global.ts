import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SpinnerGlobalServicio } from '../../Servicios/Compartidos/Spinner-Global-Interceptor';

@Component({
  imports: [CommonModule],
  selector: 'app-spinner-global',
  styleUrl: './spinner-global.css',
  templateUrl: './spinner-global.html',
})
export class SpinnerGlobal {
  constructor(protected readonly spinnerService: SpinnerGlobalServicio) {}
}
