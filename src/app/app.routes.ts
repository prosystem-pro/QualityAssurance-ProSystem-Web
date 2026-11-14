import { Routes } from '@angular/router';
import { AutorizacionRuta } from './Servicios/Seguridad/AutorizacionRuta';
import { AutorizacionLogin } from './Servicios/Seguridad/AutorizacionLogin';
import { LoginComponent } from './Paginas/Login/login.component';
import { DashboardComponent } from './Paginas/Dashboard/dashboard.component';
import { PrincipalLayoutComponent } from './Layouts/principal-layout/principal-layout.component';
// import { ClienteComponent } from './Paginas/Inicio/Clientes/cliente/cliente.component';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  // RUTAS PÚBLICAS → sin sesión, cualquiera puede entrar
  { path: 'login', component: LoginComponent, canActivate: [AutorizacionLogin] },
  {
    path: '',
    component: PrincipalLayoutComponent,
    canActivateChild: [AutorizacionRuta],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      {
        path: 'casos-de-uso',
        loadComponent: () =>
          import('./Paginas/CasosDeUso/casos-de-uso.component').then((modulo) => modulo.CasosDeUsoComponent),
      },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
