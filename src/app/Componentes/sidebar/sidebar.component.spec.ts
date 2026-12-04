import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DashboardServicio } from '../../Servicios/Api/DashboardServicio';
import { LoginServicio, UsuarioSesion } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { SidebarComponent } from './sidebar.component';

describe('SidebarComponent', () => {
  it('abre y cierra la navegación móvil con el botón, Escape y el fondo', () => {
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter([]),
        { provide: DashboardServicio, useValue: { ObtenerEmpresas: () => of({ data: [] }) } },
        { provide: LoginServicio, useValue: { ObtenerUsuario: () => null, ObtenerCodigoEmpresa: () => null } },
        { provide: AlertaServicio, useValue: { MostrarError: vi.fn() } },
        { provide: EmpresaSeleccionadaServicio, useValue: { seleccionar: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('.mobile-menu-toggle') as HTMLButtonElement;
    const panel = fixture.nativeElement.querySelector('.dashboard-sidebar') as HTMLElement;
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    boton.click();
    fixture.detectChanges();
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(panel.classList.contains('mobile-open')).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    expect(panel.classList.contains('mobile-open')).toBe(false);

    boton.click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.mobile-menu-backdrop').click();
    fixture.detectChanges();
    expect(boton.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.nativeElement.querySelector('.mobile-menu-backdrop')).toBeNull();
  });

  it('muestra únicamente los módulos autorizados y actualiza el menú al cambiar de contexto', async () => {
    let usuario: UsuarioSesion = {
      NombreUsuario: 'qa',
      Permisos: [
        { NombreRecurso: 'Dashboard', Permisos: [{ NombrePermiso: 'ListadoDashboard' }] },
        { NombreRecurso: 'EjecucionPrueba', Permisos: [{ NombrePermiso: 'ListadoEjecucionPrueba' }] },
      ],
    };
    let siguiente: UsuarioSesion = {
      NombreUsuario: 'qa',
      Permisos: [
        'ListadoDashboard', 'ListadoCasoPrueba', 'ListadoMisIncidencias',
        'ListadoUsuario', 'ListadoEmpresa', 'ListadoRol',
      ],
    };
    const login = {
      ObtenerUsuario: () => usuario,
      ObtenerCodigoEmpresa: () => 1,
      CambiarEmpresa: () => {
        usuario = siguiente;
        return of({ data: { usuario } });
      },
    };
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter([]),
        { provide: DashboardServicio, useValue: { ObtenerEmpresas: () => of({ data: [
          { CodigoEmpresa: 1, NombreEmpresa: 'Uno' },
          { CodigoEmpresa: 2, NombreEmpresa: 'Dos' },
        ] }) } },
        { provide: LoginServicio, useValue: login },
        { provide: AlertaServicio, useValue: { MostrarError: vi.fn(), MostrarToast: vi.fn() } },
        { provide: EmpresaSeleccionadaServicio, useValue: { seleccionar: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
    fixture.componentInstance.alternarMenuCuenta();
    fixture.detectChanges();
    const enlace = (ruta: string) => fixture.nativeElement.querySelector(`a[href="/${ruta}"]`);
    expect(enlace('dashboard')).not.toBeNull();
    expect(enlace('ejecuciones-de-prueba')).not.toBeNull();
    expect(enlace('casos-de-prueba')).toBeNull();
    expect(enlace('incidencias')).toBeNull();
    expect(enlace('administracion')).toBeNull();

    fixture.componentInstance.seleccionarEmpresa(2);
    fixture.detectChanges();
    expect(enlace('dashboard')).not.toBeNull();
    expect(enlace('ejecuciones-de-prueba')).toBeNull();
    expect(enlace('casos-de-prueba')).not.toBeNull();
    expect(enlace('incidencias')).not.toBeNull();
    expect(enlace('administracion')).not.toBeNull();

    siguiente = { NombreUsuario: 'admin', SuperAdmin: 1 };
    fixture.componentInstance.seleccionarEmpresa(1);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(enlace('dashboard')).not.toBeNull();
    expect(enlace('ejecuciones-de-prueba')).not.toBeNull();
    expect(enlace('casos-de-prueba')).not.toBeNull();
    expect(enlace('incidencias')).not.toBeNull();
    expect(enlace('administracion')).not.toBeNull();
    siguiente = { NombreUsuario: 'sin permisos' };
    fixture.componentInstance.seleccionarEmpresa(2);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(enlace('dashboard')).toBeNull();
    expect(enlace('ejecuciones-de-prueba')).toBeNull();
    expect(enlace('casos-de-prueba')).toBeNull();
    expect(enlace('incidencias')).toBeNull();
    expect(enlace('administracion')).toBeNull();
    fixture.destroy();
  });

  it('mantiene visible en el select la empresa activa aunque el usuario guarde otra', async () => {
    const empresas = {
      success: true,
      tipo: 'exito',
      message: 'OK',
      data: [
        {
          CodigoEmpresa: 1,
          NombreEmpresa: 'CREATELI',
          Direccion: '',
          Telefono: '',
          EsEmpresaPrincipal: true,
        },
        {
          CodigoEmpresa: 2,
          NombreEmpresa: 'MISION SAN LUCAS',
          Direccion: '',
          Telefono: '',
          EsEmpresaPrincipal: false,
        },
      ],
    };
    const login = {
      ObtenerUsuario: vi.fn(() => ({
        NombreUsuario: 'usuario',
        CodigoEmpresa: 1,
        CodigoRol: 4,
        TemaOscuro: false,
      })),
      ObtenerCodigoEmpresa: vi.fn(() => 2),
      ActualizarTemaOscuro: vi.fn(() => of({})),
      CambiarEmpresa: vi.fn(() => of({ data: {} })),
      CerrarSesion: vi.fn(),
    };
    const empresaSeleccionada = { seleccionar: vi.fn() };

    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [
        provideRouter([]),
        { provide: DashboardServicio, useValue: { ObtenerEmpresas: () => of(empresas) } },
        { provide: LoginServicio, useValue: login },
        { provide: AlertaServicio, useValue: { MostrarError: vi.fn(), MostrarToast: vi.fn() } },
        { provide: EmpresaSeleccionadaServicio, useValue: empresaSeleccionada },
      ],
    });

    const fixture = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#empresa-activa');
    expect(fixture.componentInstance.codigoEmpresaSeleccionada()).toBe(2);
    expect(select.selectedIndex).toBe(1);
    const opcionActiva = select.options[select.selectedIndex].textContent?.replace(/\s+/g, ' ');
    expect(opcionActiva).toContain('✓ MISION SAN LUCAS');
    expect(opcionActiva).toContain('Activa');
    expect(empresaSeleccionada.seleccionar).toHaveBeenCalledWith(2, 4);
  });
});
