import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AdministracionServicio } from '../../Servicios/Api/AdministracionServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { AdministracionComponent } from './administracion.component';

function eventoCheckbox(checked: boolean): Event {
  const target = document.createElement('input');
  target.type = 'checkbox';
  target.checked = checked;
  const event = new Event('change');
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

describe('AdministracionComponent', () => {
  it('crea un rol y mantiene el catálogo disponible en accesos a empresas', () => {
    const roles: Array<{ CodigoRol: number; NombreRol: string; Estatus: number }> = [];
    const solicitudes: Array<{ NombreRol: string; NombresRecurso: string[] }> = [];

    class AdministracionServicioFalso {
      ListarUsuarios() {
        return of({ data: [] });
      }

      ListarAsociaciones() {
        return of({ data: [] });
      }

      ListarEmpresas() {
        return of({ data: [] });
      }

      ListarRoles() {
        return of({ data: [...roles] });
      }

      CrearRol(datos: { NombreRol: string; NombresRecurso: string[] }) {
        solicitudes.push(datos);
        roles.push({ CodigoRol: 4, NombreRol: datos.NombreRol, Estatus: 1 });
        return of({ success: true, message: 'Rol creado', data: null });
      }
    }

    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useClass: AdministracionServicioFalso },
        {
          provide: AlertaServicio,
          useValue: {
            MostrarToast: () => undefined,
            MostrarError: () => undefined,
            MostrarAlerta: () => undefined,
            Confirmacion: async () => true,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const pestañas: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('.admin-tab'));
    expect(pestañas.map((pestaña) => pestaña.textContent?.trim())).toEqual([
      'Roles y permisos', 'Empresas', 'Usuarios', 'Accesos a empresas',
    ]);
    expect(pestañas[2].classList.contains('active')).toBe(true);

    component.cambiarSeccion('roles');
    fixture.detectChanges();
    component.nuevoRol();
    fixture.detectChanges();
    const dashboard = fixture.nativeElement.querySelector('.module-selection-option input') as HTMLInputElement;
    expect(dashboard.checked).toBe(true);
    expect(dashboard.disabled).toBe(true);
    component.alternarModuloRol('Dashboard', eventoCheckbox(false));
    expect(component.formularioRol.NombresRecurso).toContain('Dashboard');
    component.formularioRol.NombreRol = 'Administrador';
    component.alternarModuloRol('CasosDePrueba', eventoCheckbox(true));
    component.alternarModuloRol('EjecucionPrueba', eventoCheckbox(true));
    component.guardarRol();
    fixture.detectChanges();

    expect(solicitudes).toEqual([{
      NombreRol: 'Administrador',
      NombresRecurso: ['Dashboard', 'CasosDePrueba', 'EjecucionPrueba'],
    }]);
    expect(component.roles().map((rol) => rol.NombreRol)).toEqual(['Administrador']);

    component.cambiarSeccion('asignaciones');
    component.nuevoUsuarioEmpresa();
    fixture.detectChanges();
    expect(component.roles().map((rol) => rol.NombreRol)).toEqual(['Administrador']);
    expect(fixture.nativeElement.querySelector('[name="rolAsociacion"]')).toBeNull();

    fixture.destroy();
  });

  it('carga los módulos del rol y guarda los cambios en modo edición', () => {
    const roles = [{ CodigoRol: 12, NombreRol: 'Operador', Estatus: 1 }];
    const solicitudes: Array<{ codigo: number; NombreRol: string; NombresRecurso: string[] }> = [];

    class AdministracionServicioFalso {
      ListarUsuarios() {
        return of({ data: [] });
      }

      ListarAsociaciones() {
        return of({ data: [] });
      }

      ListarEmpresas() {
        return of({ data: [] });
      }

      ListarRoles() {
        return of({ data: [...roles] });
      }

      ObtenerRol(codigo: number) {
        expect(codigo).toBe(12);
        return of({
          success: true,
          message: 'OK',
          data: {
            CodigoRol: 12,
            NombreRol: 'Operador',
            NombresRecurso: ['CasosDePrueba'],
          },
        });
      }

      EditarRol(codigo: number, datos: { NombreRol: string; NombresRecurso: string[] }) {
        solicitudes.push({ codigo, ...datos });
        return of({ success: true, message: 'Rol actualizado', data: null });
      }
    }

    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useClass: AdministracionServicioFalso },
        {
          provide: AlertaServicio,
          useValue: {
            MostrarToast: () => undefined,
            MostrarError: () => undefined,
            MostrarAlerta: () => undefined,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.cambiarSeccion('roles');
    component.editarRol(roles[0]);
    fixture.detectChanges();
    expect(component.formularioRol).toEqual({
      NombreRol: 'Operador',
      NombresRecurso: ['Dashboard', 'CasosDePrueba'],
    });
    const dashboard = fixture.nativeElement.querySelector('.module-selection-option input') as HTMLInputElement;
    expect(dashboard.checked).toBe(true);
    expect(dashboard.disabled).toBe(true);

    component.formularioRol.NombreRol = 'Operador QA';
    component.alternarModuloRol('CasosDePrueba', eventoCheckbox(false));
    component.alternarModuloRol('EjecucionPrueba', eventoCheckbox(true));
    component.guardarRol();

    expect(solicitudes).toEqual([{
      codigo: 12,
      NombreRol: 'Operador QA',
      NombresRecurso: ['Dashboard', 'EjecucionPrueba'],
    }]);
    expect(component.mostrarFormularioRol()).toBe(false);
    fixture.destroy();
  });

  it('incluye Dashboard al guardar incluso si el formulario no lo contiene', () => {
    const crearRol = vi.fn(() => of({ success: true, message: 'Rol creado', data: null }));
    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useValue: {
          ListarUsuarios: () => of({ data: [] }),
          ListarEmpresas: () => of({ data: [] }),
          ListarRoles: () => of({ data: [] }),
          CrearRol: crearRol,
        } },
        { provide: AlertaServicio, useValue: { MostrarToast: vi.fn(), MostrarError: vi.fn(), MostrarAlerta: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.nuevoRol();
    component.formularioRol.NombreRol = 'QA';
    component.formularioRol.NombresRecurso = ['Incidencia'];
    component.guardarRol();
    expect(crearRol).toHaveBeenCalledWith({ NombreRol: 'QA', NombresRecurso: ['Dashboard', 'Incidencia'] });
    fixture.destroy();
  });

  it('crea usuario con rol y crea una asociación separada por empresa', () => {
    const empresasCreadas: Array<{ CodigoUsuario: number; CodigoEmpresa: number }> = [];
    let datosUsuario: { NombreUsuario: string; Clave?: string; CodigoRol?: number } | null = null;

    class AdministracionServicioFalso {
      ListarUsuarios() {
        return of({ data: [] });
      }

      ListarAsociaciones() {
        return of({ data: [] });
      }

      ListarEmpresas() {
        return of({
          data: [
            { CodigoEmpresa: 3, NombreEmpresa: 'Norte' },
            { CodigoEmpresa: 5, NombreEmpresa: 'Sur' },
          ],
        });
      }

      ListarRoles() {
        return of({ data: [{ CodigoRol: 7, NombreRol: 'Administrador', Estatus: 1 }] });
      }

      CrearUsuario(datos: { NombreUsuario: string; Clave?: string; CodigoRol?: number }) {
        datosUsuario = datos;
        return of({
          success: true,
          message: 'Usuario creado',
          data: { CodigoUsuario: 12, NombreUsuario: datos.NombreUsuario },
        });
      }

      CrearAsociacion(datos: { CodigoUsuario: number; CodigoEmpresa: number }) {
        empresasCreadas.push(datos);
        return of({ success: true, message: 'Acceso creado', data: null });
      }
    }

    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useClass: AdministracionServicioFalso },
        {
          provide: AlertaServicio,
          useValue: {
            MostrarToast: () => undefined,
            MostrarError: () => undefined,
            MostrarAlerta: () => undefined,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.nuevoUsuario();
    fixture.detectChanges();
    const camposObligatorios = ['nombreUsuario', 'clave', 'rolUsuario'];
    for (const nombre of camposObligatorios) {
      const campo: HTMLInputElement = fixture.nativeElement.querySelector(`[name="${nombre}"]`);
      expect(campo.required).toBe(true);
      expect(campo.closest('label')?.querySelector('.admin-required-mark')).not.toBeNull();
    }
    expect(fixture.nativeElement.querySelector('[name="correoUsuario"]').closest('label')
      .querySelector('.admin-required-mark')).toBeNull();
    expect(fixture.nativeElement.querySelector('fieldset legend').textContent).toContain('Empresas asignadas');
    expect(fixture.nativeElement.querySelector('fieldset legend').textContent).toContain('opcional');
    expect(fixture.nativeElement.querySelector('#empresas-usuario-ayuda').textContent).toContain('después desde Accesos a empresas');
    const opcionesRol = Array.from(
      fixture.nativeElement.querySelectorAll('[name="rolUsuario"] option'),
    ) as HTMLOptionElement[];
    expect(opcionesRol.some((opcion) => opcion.textContent?.includes('Administrador'))).toBe(true);
    component.formularioUsuario.NombreUsuario = 'qa';
    component.formularioUsuario.CodigoRol = 7;
    component.formularioUsuario.CodigosEmpresa = [3, 5];
    component.formularioUsuario.Clave = '   ';
    component.guardarUsuario();
    expect(datosUsuario).toBeNull();
    component.formularioUsuario.Clave = 'clave';
    component.guardarUsuario();

    expect(datosUsuario).toMatchObject({ NombreUsuario: 'qa', CodigoRol: 7, Clave: 'clave' });
    expect(empresasCreadas).toEqual([
      { CodigoUsuario: 12, CodigoEmpresa: 3 },
      { CodigoUsuario: 12, CodigoEmpresa: 5 },
    ]);
    fixture.destroy();
  });

  it('permite crear un usuario sin empresas cuando aún no hay empresas registradas', () => {
    let datosUsuario: { NombreUsuario: string; Clave?: string; CodigoRol?: number } | null = null;
    const crearAsociacion = vi.fn();
    class AdministracionServicioFalso {
      ListarUsuarios() { return of({ data: [] }); }
      ListarAsociaciones() { return of({ data: [] }); }
      ListarEmpresas() { return of({ data: [] }); }
      ListarRoles() { return of({ data: [{ CodigoRol: 7, NombreRol: 'QA', Estatus: 1 }] }); }
      CrearUsuario(datos: { NombreUsuario: string; Clave?: string; CodigoRol?: number }) {
        datosUsuario = datos;
        return of({ success: true, message: 'Usuario creado', data: { CodigoUsuario: 15, NombreUsuario: datos.NombreUsuario } });
      }
      CrearAsociacion(datos: { CodigoUsuario: number; CodigoEmpresa: number }) {
        crearAsociacion(datos);
        return of({ success: true, message: 'Acceso creado', data: null });
      }
    }

    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useClass: AdministracionServicioFalso },
        { provide: AlertaServicio, useValue: { MostrarToast: vi.fn(), MostrarError: vi.fn(), MostrarAlerta: vi.fn() } },
      ],
    });

    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.nuevoUsuario();
    fixture.detectChanges();
    component.formularioUsuario.NombreUsuario = 'qa';
    component.formularioUsuario.Clave = 'clave';
    component.formularioUsuario.CodigoRol = 7;
    expect(fixture.nativeElement.textContent).toContain('Aún no hay empresas registradas.');
    component.guardarUsuario();

    expect(datosUsuario).toMatchObject({ NombreUsuario: 'qa', CodigoRol: 7, Clave: 'clave' });
    expect(crearAsociacion).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('actualiza rol y reconcilia empresas al editar un usuario', () => {
    const empresasCreadas: Array<{ CodigoUsuario: number; CodigoEmpresa: number }> = [];
    const asociacionesEliminadas: number[] = [];
    let datosActualizados: { CodigoRol?: number } | null = null;
    const usuario = {
      CodigoUsuario: 12,
      CodigoRol: 7,
      NombreUsuario: 'qa',
      Estatus: 1,
    };

    class AdministracionServicioFalso {
      ListarUsuarios() {
        return of({ data: [usuario] });
      }

      ListarAsociaciones() {
        return of({
          data: [
            { CodigoUsuarioEmpresa: 31, CodigoUsuario: 12, CodigoEmpresa: 3 },
            { CodigoUsuarioEmpresa: 32, CodigoUsuario: 12, CodigoEmpresa: 5 },
          ],
        });
      }

      ListarEmpresas() {
        return of({ data: [] });
      }

      ListarRoles() {
        return of({
          data: [
            { CodigoRol: 7, NombreRol: 'Operador', Estatus: 1 },
            { CodigoRol: 8, NombreRol: 'Administrador', Estatus: 1 },
          ],
        });
      }

      EditarUsuario(_codigo: number, datos: { CodigoRol?: number }) {
        datosActualizados = datos;
        return of({ success: true, message: 'Usuario actualizado', data: usuario });
      }

      CrearAsociacion(datos: { CodigoUsuario: number; CodigoEmpresa: number }) {
        empresasCreadas.push(datos);
        return of({ success: true, message: 'Acceso creado', data: null });
      }

      EliminarAsociacion(codigo: number) {
        asociacionesEliminadas.push(codigo);
        return of({ success: true, message: 'Acceso eliminado', data: null });
      }
    }

    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useClass: AdministracionServicioFalso },
        {
          provide: AlertaServicio,
          useValue: {
            MostrarToast: () => undefined,
            MostrarError: () => undefined,
            MostrarAlerta: () => undefined,
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.editarUsuario(component.usuarios()[0]);
    fixture.detectChanges();
    for (const nombre of ['clave', 'rolUsuario']) {
      const campo: HTMLInputElement = fixture.nativeElement.querySelector(`[name="${nombre}"]`);
      expect(campo.required).toBe(false);
      expect(campo.closest('label')?.querySelector('.admin-required-mark')).toBeNull();
    }
    expect(fixture.nativeElement.querySelector('[name="nombreUsuario"]').required).toBe(true);
    expect(fixture.nativeElement.querySelector('[name="nombreUsuario"]').closest('label')
      .querySelector('.admin-required-mark')).not.toBeNull();
    component.formularioUsuario.CodigoRol = 8;
    component.formularioUsuario.CodigosEmpresa = [3, 8];
    component.guardarUsuario();

    expect(datosActualizados).toMatchObject({ CodigoRol: 8 });
    expect(empresasCreadas).toEqual([{ CodigoUsuario: 12, CodigoEmpresa: 8 }]);
    expect(asociacionesEliminadas).toEqual([32]);

    component.editarUsuario(component.usuarios()[0]);
    component.guardarUsuario();
    expect(datosActualizados).not.toHaveProperty('CodigoRol');
    fixture.destroy();
  });

  it('conserva un rol inactivo o ausente al editar y valida un cambio de rol', () => {
    const usuarios = [
      { CodigoUsuario: 1, CodigoRol: 7, NombreUsuario: 'inactivo' },
      { CodigoUsuario: 2, CodigoRol: null, NombreUsuario: 'sinrol' },
    ];
    const actualizados: Array<{ CodigoRol?: number; Clave?: string }> = [];
    const alerta = vi.fn();
    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useValue: {
          ListarUsuarios: () => of({ data: usuarios }),
          ListarEmpresas: () => of({ data: [{ CodigoEmpresa: 3, NombreEmpresa: 'Empresa' }] }),
          ListarRoles: () => of({ data: [{ CodigoRol: 7, NombreRol: 'Inactivo', Estatus: 0 }] }),
          ListarAsociaciones: () => of({ data: [
            { CodigoUsuarioEmpresa: 1, CodigoUsuario: 1, CodigoEmpresa: 3 },
            { CodigoUsuarioEmpresa: 2, CodigoUsuario: 2, CodigoEmpresa: 3 },
          ] }),
          EditarUsuario: (codigo: number, datos: { CodigoRol?: number; Clave?: string }) => {
            actualizados.push(datos);
            return of({ success: true, message: 'Actualizado', data: usuarios[codigo - 1] });
          },
        } },
        { provide: AlertaServicio, useValue: { MostrarToast: vi.fn(), MostrarError: vi.fn(), MostrarAlerta: alerta } },
      ],
    });
    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.editarUsuario(usuarios[0]);
    component.formularioUsuario.Clave = '   ';
    component.guardarUsuario();
    expect(actualizados[0]).not.toHaveProperty('CodigoRol');
    expect(actualizados[0]).not.toHaveProperty('Clave');
    component.editarUsuario(usuarios[1]);
    component.guardarUsuario();
    expect(actualizados[1]).not.toHaveProperty('CodigoRol');
    component.editarUsuario(usuarios[1]);
    component.formularioUsuario.CodigoRol = 7;
    component.guardarUsuario();
    expect(actualizados).toHaveLength(2);
    expect(alerta).toHaveBeenCalledWith('Selecciona un rol activo para el usuario.');
    fixture.destroy();
  });

  it('señala los campos obligatorios de empresa al crear y editar', () => {
    const empresa = { CodigoEmpresa: 3, NombreEmpresa: 'Empresa', Direccion: 'Zona 1', Telefono: '123' };
    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useValue: {
          ListarUsuarios: () => of({ data: [] }),
          ListarEmpresas: () => of({ data: [empresa] }),
          ListarRoles: () => of({ data: [] }),
        } },
        { provide: AlertaServicio, useValue: { MostrarError: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.cambiarSeccion('empresas');
    component.nuevaEmpresa();
    fixture.detectChanges();
    const verificarCampos = () => {
      for (const nombre of ['nombreEmpresa', 'direccionEmpresa', 'telefonoEmpresa']) {
        const campo: HTMLInputElement = fixture.nativeElement.querySelector(`[name="${nombre}"]`);
        expect(campo.required).toBe(true);
        expect(campo.closest('label')?.querySelector('.admin-required-mark')).not.toBeNull();
      }
      expect(fixture.nativeElement.querySelector('[name="razonSocial"]').closest('label')
        .querySelector('.admin-required-mark')).toBeNull();
    };
    verificarCampos();
    component.editarEmpresa(empresa);
    fixture.detectChanges();
    verificarCampos();
    fixture.destroy();
  });

  it('ofrece solo empresas disponibles según el usuario y conserva la asociación editada', async () => {
    const usuarios = [
      { CodigoUsuario: 1, NombreUsuario: 'Roberto' },
      { CodigoUsuario: 2, NombreUsuario: 'Ana' },
      { CodigoUsuario: 3, NombreUsuario: 'Luis' },
    ];
    const empresas = [
      { CodigoEmpresa: 10, NombreEmpresa: 'Createli', Direccion: 'Zona 1', Telefono: '1' },
      { CodigoEmpresa: 20, NombreEmpresa: 'Misión San Lucas', Direccion: 'Zona 2', Telefono: '2' },
      { CodigoEmpresa: 30, NombreEmpresa: 'Otra', Direccion: 'Zona 3', Telefono: '3' },
    ];
    const asociaciones = [
      { CodigoUsuarioEmpresa: 1, CodigoUsuario: 1, CodigoEmpresa: 10 },
      { CodigoUsuarioEmpresa: 2, CodigoUsuario: 1, CodigoEmpresa: 30 },
      { CodigoUsuarioEmpresa: 3, CodigoUsuario: 2, CodigoEmpresa: 20 },
      { CodigoUsuarioEmpresa: 4, CodigoUsuario: 3, CodigoEmpresa: 10 },
      { CodigoUsuarioEmpresa: 5, CodigoUsuario: 3, CodigoEmpresa: 20 },
      { CodigoUsuarioEmpresa: 6, CodigoUsuario: 3, CodigoEmpresa: 30 },
    ];
    const crear = vi.fn();
    const alerta = vi.fn();
    TestBed.configureTestingModule({
      imports: [AdministracionComponent],
      providers: [
        { provide: AdministracionServicio, useValue: {
          ListarUsuarios: () => of({ data: usuarios }),
          ListarEmpresas: () => of({ data: empresas }),
          ListarRoles: () => of({ data: [] }),
          ListarAsociaciones: () => of({ data: asociaciones }),
          CrearAsociacion: crear,
        } },
        { provide: AlertaServicio, useValue: { MostrarError: vi.fn(), MostrarAlerta: alerta } },
      ],
    });
    const fixture = TestBed.createComponent(AdministracionComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.cambiarSeccion('asignaciones');
    component.nuevoUsuarioEmpresa();
    fixture.detectChanges();
    await fixture.whenStable();
    const selectUsuario: HTMLSelectElement = fixture.nativeElement.querySelector('[name="usuarioAsociacion"]');
    const selectEmpresa: HTMLSelectElement = fixture.nativeElement.querySelector('[name="empresaAsociacion"]');
    const nombresEmpresas = () => Array.from(selectEmpresa.options).map((opcion) => opcion.text.trim());
    expect(nombresEmpresas()).toEqual(['Selecciona una empresa', 'Misión San Lucas']);
    expect(component.formularioAsociacion.CodigoEmpresa).toBe(20);

    selectUsuario.value = selectUsuario.options[2].value;
    selectUsuario.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(component.formularioAsociacion.CodigoUsuario).toBe(2);
    expect(component.formularioAsociacion.CodigoEmpresa).toBeNull();
    expect(nombresEmpresas()).toEqual(['Selecciona una empresa', 'Createli', 'Otra']);

    component.formularioAsociacion.CodigoEmpresa = 20;
    component.guardarAsociacion();
    expect(crear).not.toHaveBeenCalled();
    expect(alerta).toHaveBeenCalledWith(expect.stringContaining('ya está asignada'));

    selectUsuario.value = selectUsuario.options[3].value;
    selectUsuario.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(selectEmpresa.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('No hay empresas disponibles para este usuario.');

    component.editarUsuarioEmpresa(asociaciones[0]);
    fixture.detectChanges();
    const opcionesEdicion = Array.from(
      (fixture.nativeElement.querySelector('[name="empresaAsociacion"]') as HTMLSelectElement).options,
    ).map((opcion) => opcion.text.trim());
    expect(opcionesEdicion).toEqual(['Selecciona una empresa', 'Createli', 'Misión San Lucas']);
    expect(component.formularioAsociacion.CodigoEmpresa).toBe(10);
    fixture.destroy();
  });
});
