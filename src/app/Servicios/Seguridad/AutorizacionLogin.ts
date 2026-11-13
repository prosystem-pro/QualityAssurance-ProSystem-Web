import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AutorizacionLogin implements CanActivate {
  constructor(private readonly router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const tieneParametros = Object.keys(route.queryParams).length > 0;

    if (tieneParametros) {
      this.router.navigate(['/login']);
      return false;
    }

    return true;
  }
}
