import { Routes } from '@angular/router';
import { AutorizacionRuta } from './Servicios/Seguridad/AutorizacionRuta';
import { AutorizacionLogin } from './Servicios/Seguridad/AutorizacionLogin';
import { LoginComponent } from './Paginas/Login/login.component';
import { PrincipalLayoutComponent } from './Layouts/principal-layout/principal-layout.component';
import { DashboardComponent } from './Paginas/Dashboard/dashboard.component';
import { CasosDeUsoComponent } from './Paginas/CasosDeUso/casos-de-uso.component';


export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [AutorizacionLogin] },
  {
    path: '',
    component: PrincipalLayoutComponent,
    canActivateChild: [AutorizacionRuta],
    children: [
      { path: 'dashboard', component: DashboardComponent },
      { path: 'casos-de-uso', component: CasosDeUsoComponent }
    ]
  },
  { path: '**', redirectTo: 'login' },
];
