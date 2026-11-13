import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { LoginServicio } from './../Api/LoginServicio';
import { Router } from '@angular/router';

export const AutorizacionInterceptor: HttpInterceptorFn = (solicitud, siguiente) => {
  const loginServicio = inject(LoginServicio);
  const router = inject(Router);
  const token = loginServicio.ObtenerToken();

  if (token) {
    solicitud = solicitud.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return siguiente(solicitud).pipe(
    catchError(error => {
      if (error.status === 401) {
        loginServicio.CerrarSesion();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};
