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

    component.cambiarSeccion('roles');
    fixture.detectChanges();
    component.nuevoRol();
    component.formularioRol.NombreRol = 'Administrador';
    component.alternarModuloRol('Dashboard', eventoCheckbox(true));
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
            NombresRecurso: ['Dashboard', 'CasosDePrueba'],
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
    expect(component.formularioRol).toEqual({
      NombreRol: 'Operador',
      NombresRecurso: ['Dashboard', 'CasosDePrueba'],
    });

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
    const opcionesRol = Array.from(
      fixture.nativeElement.querySelectorAll('[name="rolUsuario"] option'),
    ) as HTMLOptionElement[];
    expect(opcionesRol.some((opcion) => opcion.textContent?.includes('Administrador'))).toBe(true);
    component.formularioUsuario.NombreUsuario = 'qa';
    component.formularioUsuario.Clave = 'clave';
    component.formularioUsuario.CodigoRol = 7;
    component.formularioUsuario.CodigosEmpresa = [3, 5];
    component.guardarUsuario();

    expect(datosUsuario).toMatchObject({ NombreUsuario: 'qa', CodigoRol: 7, Clave: 'clave' });
    expect(empresasCreadas).toEqual([
      { CodigoUsuario: 12, CodigoEmpresa: 3 },
      { CodigoUsuario: 12, CodigoEmpresa: 5 },
    ]);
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
});
