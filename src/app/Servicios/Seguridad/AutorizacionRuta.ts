import { Injectable } from '@angular/core';
import {
  CanActivate,
  CanActivateChild,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router
} from '@angular/router';
import { LoginServicio } from '../Api/LoginServicio';
import { AlertaServicio } from '../Compartidos/Alerta-Servicio';

@Injectable({
  providedIn: 'root'
})
export class AutorizacionRuta implements CanActivate, CanActivateChild {
  constructor(
    private readonly loginServicio: LoginServicio,
    private readonly router: Router,
    private readonly alertaServicio: AlertaServicio
  ) {}

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    try {

      if (!this.loginServicio.ValidarToken()) {
        this.manejarSesionExpirada();
        return false;
      }

      const payload = this.loginServicio.ObtenerPayloadToken();
      const rol = this.loginServicio.ObtenerRol();
      const esSuperAdmin = payload?.SuperAdmin === 1;
      const rolesPermitidos = next.data?.['roles'] as string[] | undefined;

      if (esSuperAdmin) {
        return true;
      }

      if (!rolesPermitidos || rolesPermitidos.length === 0) {
        return true;
      }


      if (rol && rolesPermitidos.includes(rol)) {
        return true;
      }

      this.alertaServicio.MostrarAlerta('No tienes permisos para acceder a esta sección.');
      this.redirigirSegunRol(rol);
      return false;

    } catch (error) {
      this.alertaServicio.MostrarError(error);
      this.router.navigate(['/login']);
      return false;
    }
  }

  canActivateChild(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    return this.canActivate(next, state);
  }

  private manejarSesionExpirada(): void {
    this.loginServicio.EliminarToken();
    this.alertaServicio.MostrarAlerta('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
    this.router.navigate(['/login']);
  }

  private redirigirSegunRol(rol: string | undefined): void {
    const rutasDestino: Record<string, string> = {
      EMPRESA_ASOCIADA: '/menu-asociada',
      EMPRESA_OFICIAL: '/menu'
    };

    const ruta = rol ? rutasDestino[rol] : null;
    this.router.navigate([ruta ?? '/login']);
  }
}
