import { Injectable } from '@angular/core';
import Swal, { SweetAlertResult } from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class AlertaServicio {
  constructor() { }

  MostrarExito(mensaje: string, titulo: string = 'Éxito'): void {
    Swal.fire({
      icon: 'success',
      title: titulo,
      text: mensaje,
      confirmButtonColor: '#3085d6',
      showConfirmButton: false,
      timer: 700,
      timerProgressBar: true
    });
  }

  MostrarAlerta(mensaje: string, titulo: string = 'Atención'): void {
    Swal.fire({
      icon: 'warning',
      title: titulo,
      text: mensaje,
      confirmButtonColor: '#f0ad4e',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true
    });
  }

  MostrarError(error: unknown, titulo: string = 'Error'): void {
    let mensaje = 'Ocurrió un error inesperado.';
    let tipoRespuesta: string | undefined;

    if (this.tieneEstructuraBackend(error)) {
      mensaje = error.message;
      tipoRespuesta = error.tipo;
    }

    else if (this.tieneErrorHttp(error)) {
      const cuerpoError = error.error;
      if (this.tieneEstructuraBackend(cuerpoError)) {
        mensaje = cuerpoError.message;
        tipoRespuesta = cuerpoError.tipo;
      } else {
        mensaje = cuerpoError.message;
      }
    }

    else if (this.tieneMensajeHttpAlternativo(error)) {
      mensaje = error.error.mensaje;
    }

    else if (this.tieneMensaje(error)) {
      mensaje = error.message;
    }

    const tipoNormalizado = tipoRespuesta?.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

    if (tipoNormalizado === 'exito') {
      this.MostrarExito(mensaje, 'Éxito');
      return;
    }
    if (tipoNormalizado === 'alerta') {
      this.MostrarAlerta(mensaje, 'Atención');
      return;
    }

    Swal.fire({
      icon: 'error',
      title: titulo,
      text: mensaje,
      confirmButtonColor: '#d33',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true
    });
  }


  Confirmacion(
    titulo: string,
    texto: string = '',
    confirmText: string = 'Confirmar',
    cancelText: string = 'Cancelar'
  ): Promise<boolean> {
    return Swal.fire({
      title: titulo,
      text: texto,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: confirmText,
      cancelButtonText: cancelText
    }).then((result: SweetAlertResult) => result.isConfirmed);
  }

  MostrarToast(
    mensaje: string,
    tipo: 'success' | 'error' | 'warning' | 'info' = 'success',
    posicion: 'top-end' | 'top-start' | 'bottom-end' | 'bottom-start' = 'top-end'
  ): void {
    const Toast = Swal.mixin({
      toast: true,
      position: posicion,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      didOpen: (toast) => {
        toast.addEventListener('mouseenter', Swal.stopTimer);
        toast.addEventListener('mouseleave', Swal.resumeTimer);
      }
    });
    Toast.fire({
      icon: tipo,
      title: mensaje
    });
  }

  private tieneEstructuraBackend(error: unknown): error is { tipo: string; message: string; success?: boolean } {
    return (
      typeof error === 'object' &&
      error !== null &&
      'tipo' in error &&
      'message' in error
    );
  }

  private tieneErrorHttp(error: unknown): error is { error: { tipo?: string; message: string } } {
    return (
      typeof error === 'object' &&
      error !== null &&
      'error' in error &&
      typeof (error as { error?: { message?: string } }).error?.message === 'string'
    );
  }

  private tieneMensaje(error: unknown): error is { message: string } {
    return (
      typeof error === 'object' &&
      error !== null &&
      typeof (error as { message?: string }).message === 'string'
    );
  }

  private tieneMensajeHttpAlternativo(error: unknown): error is { error: { mensaje: string } } {
    return typeof error === 'object' && error !== null && 'error' in error &&
      typeof (error as { error?: { mensaje?: string } }).error?.mensaje === 'string';
  }
}