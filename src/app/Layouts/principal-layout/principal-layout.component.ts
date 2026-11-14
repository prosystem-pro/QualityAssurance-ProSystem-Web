import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../Componentes/sidebar/sidebar.component';

@Component({
  selector: 'app-principal-layout',
  imports: [RouterOutlet, SidebarComponent],
  templateUrl: './principal-layout.component.html',
  styleUrl: './principal-layout.component.css',
})
export class PrincipalLayoutComponent {}
