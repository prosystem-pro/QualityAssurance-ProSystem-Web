import { Routes } from '@angular/router';
import { AutorizacionRuta } from './Servicios/Seguridad/AutorizacionRuta';
import { AutorizacionLogin } from './Servicios/Seguridad/AutorizacionLogin';
import { LoginComponent } from './Paginas/Login/login.component';
import { PrincipalLayoutComponent } from './Layouts/principal-layout/principal-layout.component';
import { CasosPruebaComponent } from './Paginas/CasosDeUso/casos-de-uso.component';
import { AdministracionComponent } from './Paginas/Administracion/administracion.component';


export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [AutorizacionLogin] },
  { path: 'casos-de-uso', redirectTo: 'casos-de-prueba', pathMatch: 'full' },
  {
    path: '',
    component: PrincipalLayoutComponent,
    canActivateChild: [AutorizacionRuta],
    children: [
      { path: 'dashboard', loadComponent: () => import('./Paginas/Dashboard/dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'casos-de-prueba', component: CasosPruebaComponent },
      { path: 'ejecuciones-de-prueba', loadComponent: () => import('./Paginas/EjecucionesPrueba/ejecuciones-prueba.component').then((m) => m.EjecucionesPruebaComponent) },
      { path: 'incidencias', loadComponent: () => import('./Paginas/Incidencias/incidencias.component').then((m) => m.IncidenciasComponent) },
      { path: 'administracion', component: AdministracionComponent },
    ]
  },
  { path: '**', redirectTo: 'login' },
];
