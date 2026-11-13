import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LoginServicio } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  nombreUsuario = '';
  clave = '';
  cargando = false;
  mostrarClave = false;

  constructor(
    private readonly loginServicio: LoginServicio,
    private readonly router: Router,
    private readonly alertaServicio: AlertaServicio,
  ) { }

  iniciarSesion(formulario: NgForm): void {
    if (formulario.invalid || this.cargando) {
      formulario.form.markAllAsTouched();
      return;
    }
    this.cargando = true;

    this.loginServicio.Login(this.nombreUsuario.trim(), this.clave).subscribe({
      next: (respuesta:any) => {
        this.cargando = false;

        this.alertaServicio.MostrarExito(respuesta.message);
        void this.router.navigate(['/dashboard']);
      },
      error: (error: unknown) => {
        this.cargando = false;

        this.alertaServicio.MostrarError(error);
      }
    });
  }
}
