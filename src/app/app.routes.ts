import { Routes } from '@angular/router';
import { AutorizacionRuta } from './Servicios/Seguridad/AutorizacionRuta';
import { AutorizacionLogin } from './Servicios/Seguridad/AutorizacionLogin';
import { LoginComponent } from './Paginas/Login/login.component';
import { DashboardComponent } from './Paginas/Dashboard/dashboard.component';
// import { ClienteComponent } from './Paginas/Inicio/Clientes/cliente/cliente.component';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  // RUTAS PÚBLICAS → sin sesión, cualquiera puede entrar
  { path: 'login', component: LoginComponent, canActivate: [AutorizacionLogin] },
  { path: 'dashboard', component: DashboardComponent, canActivate: [AutorizacionRuta] },
  { path: '**', redirectTo: 'login' },
];
