import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { EjecucionesPruebaServicio } from '../../Servicios/Api/EjecucionesPruebaServicio';
import { HistorialIncidencia, IncidenciaRespuesta, IncidenciasServicio } from '../../Servicios/Api/IncidenciasServicio';
import { LoginServicio, UsuarioSesion } from '../../Servicios/Api/LoginServicio';
import { AlertaServicio } from '../../Servicios/Compartidos/Alerta-Servicio';
import { EmpresaSeleccionadaServicio } from '../../Servicios/Compartidos/EmpresaSeleccionadaServicio';
import { IncidenciasComponent } from './incidencias.component';

describe('IncidenciasComponent', () => {
  const incidencia: IncidenciaRespuesta = {
    CodigoIncidencia: 1, CodigoExterno: 'INC-1', Titulo: 'Falla', Descripcion: null,
    Estado: 1, NombreEstado: 'Abierta', FechaCreacion: '2026-01-01', Prioridad: { CodigoPrioridad: 2, NombrePrioridad: 'Alta' },
    CasoPrueba: null, Ejecucion: { CodigoEjecucionPrueba: 3, CodigoExterno: 'E-3', NombreEjecucionPrueba: 'Ejecución' },
    Detalle: { CodigoEjecucionPruebaDetalle: 10, ResultadoReal: null, FechaEjecucion: null, EnlaceDefecto: null, Resultado: null, UsuarioCua: null },
    UsuariosAsignados: [{ Usuario: { CodigoUsuario: 5, NombreUsuario: 'dev', NombreCompleto: null, ApellidoCompleto: null }, FechaAsignacion: '' }],
    Evidencias: { EnlaceDefecto: null, Comentarios: [{
      CodigoComentario: 8, Texto: 'Evidencia', NombreUsuario: 'qa', FechaCreacion: '2026-01-01',
      Imagenes: [{ CodigoComentarioImagen: 9, NombreOriginal: 'captura.png', TipoContenido: 'image/png', TamanoBytes: 5 }],
    }] },
  };
  let empresa: ReturnType<typeof signal<number | null>>;
  let usuario: UsuarioSesion;
  let listado: ReturnType<typeof vi.fn>;
  let obtener: ReturnType<typeof vi.fn>;
  let crear: ReturnType<typeof vi.fn>;
  let editar: ReturnType<typeof vi.fn>;
  let asignar: ReturnType<typeof vi.fn>;
  let retirar: ReturnType<typeof vi.fn>;
  let cambiarEstado: ReturnType<typeof vi.fn>;
  let historial: ReturnType<typeof vi.fn>;
  let desarrolladores: ReturnType<typeof vi.fn>;
  let prioridades: ReturnType<typeof vi.fn>;
  let obtenerEjecucion: ReturnType<typeof vi.fn>;
  let imagen: ReturnType<typeof vi.fn>;
  let alerta: ReturnType<typeof vi.fn>;
  let error: ReturnType<typeof vi.fn>;

  function iniciar(params: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      imports: [IncidenciasComponent],
      providers: [
        provideRouter([{ path: 'ejecuciones-de-prueba', component: IncidenciasComponent }]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(params) } } },
        { provide: EmpresaSeleccionadaServicio, useValue: { codigoEmpresa: empresa } },
        { provide: LoginServicio, useValue: { ObtenerUsuario: () => usuario } },
        { provide: IncidenciasServicio, useValue: {
          Listado: listado, Obtener: obtener, Crear: crear, Editar: editar,
          Desarrolladores: desarrolladores, ListadoPrioridad: prioridades, Historial: historial, Asignar: asignar, Retirar: retirar, CambiarEstado: cambiarEstado, ObtenerImagenComentario: imagen,
        } },
        { provide: EjecucionesPruebaServicio, useValue: { Obtener: obtenerEjecucion } },
        { provide: AlertaServicio, useValue: { MostrarAlerta: alerta, MostrarError: error, MostrarToast: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(IncidenciasComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    empresa = signal<number | null>(7);
    usuario = { NombreUsuario: 'admin', SuperAdmin: 1 };
    listado = vi.fn(() => of([]));
    obtener = vi.fn(() => of(incidencia));
    crear = vi.fn(() => of(incidencia));
    editar = vi.fn(() => of(incidencia));
    asignar = vi.fn(() => of(incidencia));
    retirar = vi.fn(() => of(incidencia));
    cambiarEstado = vi.fn(() => of(incidencia));
    historial = vi.fn(() => of({ CasoPrueba: { Titulo: 'Caso' }, Ejecuciones: [{
      CodigoEjecucionPruebaDetalle: 10, FechaEjecucion: null, ResultadoReal: 'Error',
      Ejecucion: { CodigoExterno: 'E-3', NombreEjecucionPrueba: 'Ejecución' }, Resultado: { Nombre: 'Fallido' },
      Incidencias: [{ CodigoIncidencia: 1, CodigoExterno: 'INC-1', Titulo: 'Falla', Estado: 1, NombreEstado: 'Abierta' }],
    }] }));
    desarrolladores = vi.fn(() => of([{ CodigoUsuario: 5, NombreUsuario: 'dev', NombreCompleto: null, ApellidoCompleto: null }]));
    prioridades = vi.fn(() => of([{ CodigoPrioridad: 2, NombrePrioridad: 'Alta' }]));
    obtenerEjecucion = vi.fn(() => of({ data: { Detalles: [{
      CodigoEjecucionPruebaDetalle: 10, Resultado: { Nombre: 'Fallido' }, CasoPrueba: { Titulo: 'Caso' },
    }] } }));
    imagen = vi.fn(() => of(new Blob(['imagen'])));
    alerta = vi.fn();
    error = vi.fn();
  });

  it('crea desde un resultado fallido guardado y envía los desarrolladores elegidos', () => {
    const fixture = iniciar({ empresa: '7', ejecucion: '3', detalle: '10' });
    const componente = fixture.componentInstance;
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    expect(componente.origen()?.detalle).toBe(10);
    expect(fixture.nativeElement.querySelector('[role="dialog"] #inc-form-title')?.textContent).toContain('Crear incidencia');
    componente.titulo = ' Error de acceso ';
    componente.prioridad = 2;
    componente.seleccionados = [5];
    componente.guardar();
    expect(crear).toHaveBeenCalledWith({
      CodigoEjecucionPruebaDetalle: 10, CodigoPrioridad: 2, Titulo: 'Error de acceso',
      Descripcion: '', CodigoUsuarios: [5],
    }, 7);
    expect(navegar).toHaveBeenCalledWith(['/ejecuciones-de-prueba'], {
      queryParams: { empresa: 7, ejecucion: 3, detalle: 10 },
      replaceUrl: true,
    });
    expect(componente.origen()).toBeNull();
  });

  it('permite crear desde EjecucionPrueba y asignar desarrolladores sin cargar listados', () => {
    usuario = { NombreUsuario: 'qa', Permisos: [{
      NombreRecurso: 'EjecucionPrueba', Permisos: [{ NombrePermiso: 'CrearIncidencia' }],
    }] };
    const fixture = iniciar({ empresa: '7', ejecucion: '3', detalle: '10' });
    const componente = fixture.componentInstance;

    expect(componente.origen()?.detalle).toBe(10);
    expect(prioridades).toHaveBeenCalledOnce();
    expect(desarrolladores).toHaveBeenCalledWith(7);
    expect(listado).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Asignar desarrolladores');

    const selectorDev = fixture.nativeElement.querySelector('#inc-desarrolladores input[type="checkbox"]') as HTMLInputElement;
    selectorDev.checked = true;
    selectorDev.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(componente.seleccionados).toEqual([5]);
    componente.titulo = 'Error desde ejecución';
    componente.prioridad = 2;
    componente.guardar();
    expect(crear).toHaveBeenCalledWith({
      CodigoEjecucionPruebaDetalle: 10, CodigoPrioridad: 2, Titulo: 'Error desde ejecución',
      Descripcion: '', CodigoUsuarios: [5],
    }, 7);
    fixture.destroy();
  });

  it('regresa a la ejecución y al caso de origen al cancelar', () => {
    usuario = { NombreUsuario: 'qa', Permisos: [{
      NombreRecurso: 'EjecucionPrueba', Permisos: [{ NombrePermiso: 'CrearIncidencia' }],
    }] };
    const fixture = iniciar({ empresa: '7', ejecucion: '3', detalle: '10' });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    fixture.componentInstance.cancelarFormulario();

    expect(navegar).toHaveBeenCalledWith(['/ejecuciones-de-prueba'], {
      queryParams: { empresa: 7, ejecucion: 3, detalle: 10 },
      replaceUrl: true,
    });
    expect(fixture.componentInstance.origen()).toBeNull();
    fixture.destroy();
  });

  it('no muestra selector de listado y utiliza el listado autorizado', () => {
    usuario = { NombreUsuario: 'dev', Permisos: [{ NombreRecurso: 'Incidencia', Permisos: [
      { NombrePermiso: 'ListadoMisIncidencias' }, { NombrePermiso: 'VerIncidencia' },
    ] }] };
    const fixture = iniciar();
    expect(listado).toHaveBeenCalledWith(7, true, expect.anything());
    const botones = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    expect(botones.some((boton) => ['Todas', 'Mis incidencias'].includes(boton.textContent?.trim() ?? ''))).toBe(false);
  });

  it('abre el detalle en un modal con la información antes del seguimiento y permite cerrarlo', () => {
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    const modal = fixture.nativeElement.querySelector('.detail-modal') as HTMLElement;
    expect(modal.getAttribute('role')).toBe('dialog');
    expect(modal.querySelector('#inc-detail-title')?.textContent?.trim()).toBe('INC-1 Falla');
    expect(modal.querySelector('#inc-detail-title')?.nextElementSibling?.tagName.toLowerCase()).toBe('app-estado-incidencia');
    expect(modal.querySelector('.detail-header .detail-context')?.textContent).toContain('E-3');
    expect(modal.textContent?.indexOf('Evidencias')).toBeLessThan(modal.textContent?.indexOf('Seguimiento') ?? -1);
    expect(modal.querySelector('app-estado-incidencia .estado-1')?.textContent).toContain('Abierta');
    expect(modal.querySelector('.evidence-comment.comment-bubble')?.textContent).toContain('Evidencia');
    modal.parentElement?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    modal.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-modal')).not.toBeNull();
    (modal.querySelector('[aria-label="Cerrar detalle"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-modal')).toBeNull();
  });

  it('muestra el caso actual y relaciona sus pasos con los registros de ejecución sin permisos adicionales', () => {
    usuario = { NombreUsuario: 'dev', Permisos: [{ NombreRecurso: 'Incidencia', Permisos: [
      { NombrePermiso: 'VerIncidencia' }, { NombrePermiso: 'ListadoMisIncidencias' },
    ] }] };
    const conPasos: IncidenciaRespuesta = {
      ...incidencia,
      CasoPrueba: {
        CodigoCasoPrueba: 2, CodigoExterno: 'CP-2', Titulo: 'Acceso', Carpeta: null,
        Precondiciones: 'Usuario registrado',
        PasosOriginales: [
          { CodigoCasoPruebaPaso: 101, Orden: 1, Accion: 'Ingresar', ResultadoEsperado: 'Acceso' },
          { CodigoCasoPruebaPaso: 102, Orden: 2, Accion: 'Confirmar', ResultadoEsperado: null },
        ],
      },
      Detalle: {
        ...incidencia.Detalle!,
        PasosEjecucion: [
          { CodigoEjecucionPruebaPaso: 201, CodigoCasoPruebaPaso: 101, Orden: 1, CodigoResultadoEjecucion: 3,
            Resultado: { CodigoResultadoEjecucion: 3, Nombre: 'Fallido' }, AccionRealizada: 'Ingresó',
            ResultadoObtenido: 'Error de acceso', Comentario: 'No abre' },
          { CodigoEjecucionPruebaPaso: 202, CodigoCasoPruebaPaso: 999, Orden: 3, CodigoResultadoEjecucion: null,
            Resultado: null, AccionRealizada: null, ResultadoObtenido: 'Registro anterior', Comentario: null },
        ],
      },
    };
    obtener.mockReturnValue(of(conPasos));
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    const contexto: HTMLElement = fixture.nativeElement.querySelector('.case-context-card');
    expect(contexto.textContent).toContain('Usuario registrado');
    expect(contexto.textContent).toContain('pueden haber cambiado');
    const pasos = contexto.querySelectorAll('.case-step');
    expect(pasos.length).toBe(3);
    expect(pasos[0].textContent).toContain('Ingresar');
    expect(pasos[0].textContent).toContain('Acceso');
    expect(pasos[0].textContent).toContain('Fallido');
    expect(pasos[0].textContent).toContain('Ingresó');
    expect(pasos[0].textContent).toContain('Error de acceso');
    expect(pasos[0].textContent).toContain('No abre');
    expect(pasos[1].textContent).toContain('Sin registro de ejecución');
    expect(pasos[1].textContent).toContain('No especificado');
    expect(pasos[2].textContent).toContain('Paso original no disponible');
    expect(pasos[2].textContent).toContain('Registro anterior');
    expect(pasos[2].textContent).toContain('Resultado no disponible');
    expect(obtenerEjecucion).not.toHaveBeenCalled();
  });

  it('distingue datos vacíos de información no disponible en el contexto de la prueba', () => {
    const sinPasos: IncidenciaRespuesta = {
      ...incidencia,
      CasoPrueba: { CodigoCasoPrueba: 2, CodigoExterno: 'CP-2', Titulo: 'Caso', Carpeta: null,
        Precondiciones: null, PasosOriginales: [] },
      Detalle: { ...incidencia.Detalle!, PasosEjecucion: [] },
    };
    obtener.mockReturnValue(of(sinPasos));
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    let contexto: HTMLElement = fixture.nativeElement.querySelector('.case-context-card');
    expect(contexto.textContent).toContain('Sin precondiciones');
    expect(contexto.textContent).toContain('No hay pasos registrados');
    obtener.mockReturnValue(of(incidencia));
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    contexto = fixture.nativeElement.querySelector('.case-context-card');
    expect(contexto.textContent).toContain('No disponibles para este caso');
    expect(contexto.textContent).toContain('Los pasos originales no están disponibles');
    expect(contexto.textContent).toContain('Los registros de ejecución de los pasos no están disponibles');
    expect(contexto.textContent).not.toContain('No hay pasos registrados');
  });

  it('abre la edición desde el registro y vuelve al listado al cancelarla', () => {
    listado.mockReturnValue(of([incidencia]));
    const fixture = iniciar();
    (fixture.nativeElement.querySelector('.incidence-edit-trigger') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#inc-form-title')?.textContent).toContain('Editar incidencia');
    expect(fixture.nativeElement.querySelector('.detail-modal')).toBeNull();
    (fixture.nativeElement.querySelector('[aria-label="Cerrar formulario"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-modal')).toBeNull();
    expect(fixture.componentInstance.detalle()).toBeNull();
  });

  it('el botón de detalle no abre la edición de la fila', () => {
    listado.mockReturnValue(of([incidencia]));
    const fixture = iniciar();
    const boton = fixture.nativeElement.querySelector('tbody button.btn-outline-primary') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail-modal')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.form-modal')).toBeNull();
    expect(fixture.nativeElement.querySelector('.detail-modal .btn-outline-primary')).toBeNull();
  });

  it('edita desde la fila sin requerir permiso para ver el detalle', () => {
    usuario = { NombreUsuario: 'qa', Permisos: [{ NombreRecurso: 'Incidencia', Permisos: [
      { NombrePermiso: 'ListadoIncidencia' }, { NombrePermiso: 'EditarIncidencia' },
    ] }] };
    listado.mockReturnValue(of([incidencia]));
    const fixture = iniciar();
    (fixture.nativeElement.querySelector('tbody tr') as HTMLTableRowElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#inc-form-title')?.textContent).toContain('Editar incidencia');
    expect(obtener).not.toHaveBeenCalled();
    fixture.componentInstance.titulo = 'Título modificado';
    fixture.componentInstance.guardar();
    fixture.detectChanges();
    expect(editar).toHaveBeenCalledWith(1, { Titulo: 'Título modificado' }, 7);
    expect(fixture.nativeElement.querySelector('.detail-modal')).toBeNull();
    expect(fixture.nativeElement.querySelector('.form-modal')).toBeNull();
  });

  it('filtra por un estado seleccionado', async () => {
    const fixture = iniciar();
    await fixture.whenStable();
    const select = fixture.nativeElement.querySelector('#filtro-estado') as HTMLSelectElement;
    select.value = '3';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.list-panel form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    expect(listado).toHaveBeenLastCalledWith(7, false, expect.objectContaining({ Estado: '3' }));
  });

  it('conserva el contexto, historial y cambio de estado en el detalle rediseñado', () => {
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    const modal = fixture.nativeElement.querySelector('.detail-modal') as HTMLElement;
    expect(modal.querySelector('.detail-overview')?.textContent).toContain('Alta');
    expect(modal.querySelector('.detail-context')?.textContent).toContain('E-3');
    (modal.querySelector('.detail-context button') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(historial).toHaveBeenCalledWith(1, 7);
    expect(modal.querySelector('.history-card')?.textContent).toContain('Fallido');
    const botonHistorial = modal.querySelector('.history-toggle') as HTMLButtonElement;
    expect(botonHistorial.getAttribute('aria-expanded')).toBe('true');
    expect(botonHistorial.textContent).toContain('Ocultar historial');
    botonHistorial.click();
    fixture.detectChanges();
    expect(modal.querySelector('.history-card')).toBeNull();
    expect(botonHistorial.getAttribute('aria-expanded')).toBe('false');
    botonHistorial.click();
    fixture.detectChanges();
    expect(modal.querySelector('.history-card')?.textContent).toContain('Fallido');
    expect(historial).toHaveBeenCalledTimes(1);
    const select = modal.querySelector('#nuevo-estado') as HTMLSelectElement;
    select.value = Array.from(select.options).find((opcion) => opcion.textContent?.trim() === 'Resuelta')!.value;
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(cambiarEstado).toHaveBeenCalledWith(1, 3, 7);
  });

  it('mantiene oculto el historial si se cierra mientras carga y permite volver a mostrarlo', () => {
    const respuesta = new Subject<HistorialIncidencia>();
    historial.mockReturnValue(respuesta);
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    const boton = fixture.nativeElement.querySelector('.history-toggle') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.history-card [role="status"]')).not.toBeNull();
    boton.click();
    respuesta.next({ CasoPrueba: null, Ejecuciones: [] });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.history-card')).toBeNull();
    boton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.history-card')?.textContent).toContain('Sin ejecuciones registradas');
    expect(historial).toHaveBeenCalledTimes(1);
  });

  it('distingue autores y mantiene el mismo color para sus comentarios', () => {
    const comentario = incidencia.Evidencias!.Comentarios[0];
    obtener.mockReturnValue(of({
      ...incidencia,
      Evidencias: { EnlaceDefecto: null, Comentarios: [
        comentario,
        { ...comentario, CodigoComentario: 10, NombreUsuario: 'otro', Imagenes: [] },
        { ...comentario, CodigoComentario: 11, Imagenes: [] },
      ] },
    }));
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    const autores: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll('.evidence-meta .comment-author');
    expect(autores.length).toBe(3);
    expect(autores[0].style.backgroundColor).toBeTruthy();
    expect(autores[0].style.backgroundColor).toBe(autores[2].style.backgroundColor);
    expect(autores[0].style.backgroundColor).not.toBe(autores[1].style.backgroundColor);
  });

  it('rechaza un origen que no tiene resultado fallido', () => {
    obtenerEjecucion.mockReturnValue(of({ data: { Detalles: [{
      CodigoEjecucionPruebaDetalle: 10, Resultado: { Nombre: 'Aprobado' },
    }] } }));
    const fixture = iniciar({ empresa: '7', ejecucion: '3', detalle: '10' });
    expect(fixture.componentInstance.origen()).toBeNull();
    expect(alerta).toHaveBeenCalled();
    expect(crear).not.toHaveBeenCalled();
  });

  it('no solicita catálogos ni listados no autorizados y permite editar sin cambiar prioridad', () => {
    usuario = { NombreUsuario: 'qa', Permisos: [{ NombreRecurso: 'Incidencia', Permisos: [
      { NombrePermiso: 'ListadoMisIncidencias' }, { NombrePermiso: 'VerIncidencia' }, { NombrePermiso: 'EditarIncidencia' },
    ] }] };
    const fixture = iniciar();
    const componente = fixture.componentInstance;
    expect(listado).toHaveBeenCalledWith(7, true, expect.anything());
    expect(prioridades).not.toHaveBeenCalled();
    expect(desarrolladores).not.toHaveBeenCalled();
    componente.abrirDetalle(1);
    expect(imagen).toHaveBeenCalledWith(1, 8, 9, 7);
    componente.editarIncidencia(incidencia);
    componente.titulo = 'Nuevo título';
    componente.guardar();
    expect(editar).toHaveBeenCalledWith(1, { Titulo: 'Nuevo título' }, 7);
  });

  it('carga prioridades para filtrar y crear con permiso de Incidencia sin permiso de CasosDePrueba', () => {
    usuario = { NombreUsuario: 'qa', Permisos: [{ NombreRecurso: 'Incidencia', Permisos: [
      { NombrePermiso: 'ListadoIncidencia' }, { NombrePermiso: 'CrearIncidencia' }, { NombrePermiso: 'ListadoPrioridad' },
    ] }] };
    prioridades.mockReturnValue(of([
      { CodigoPrioridad: 2, NombrePrioridad: 'Alta', Estatus: 1 },
      { CodigoPrioridad: 3, NombrePrioridad: 'Inactiva', Estatus: 0 },
    ]));
    const fixture = iniciar({ empresa: '7', ejecucion: '3', detalle: '10' });
    expect(prioridades).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.prioridades().map((p) => p.NombrePrioridad)).toEqual(['Alta']);
    expect((fixture.nativeElement.querySelector('#inc-prioridad') as HTMLSelectElement).disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('#inc-prioridad').textContent).toContain('Alta');
    expect(fixture.nativeElement.querySelector('#filtro-prioridad').textContent).toContain('Alta');
  });

  it('no consulta prioridades con permiso solo de CasosDePrueba', async () => {
    usuario = { NombreUsuario: 'qa', Permisos: [
      { NombreRecurso: 'Incidencia', Permisos: [{ NombrePermiso: 'ListadoIncidencia' }] },
      { NombreRecurso: 'CasosDePrueba', Permisos: [{ NombrePermiso: 'ListadoPrioridad' }] },
    ] };
    const fixture = iniciar();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(prioridades).not.toHaveBeenCalled();
    expect(fixture.componentInstance.errorCatalogo()).toContain('ListadoPrioridad de Incidencias');
    expect((fixture.nativeElement.querySelector('#filtro-prioridad') as HTMLSelectElement).disabled).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('Reintentar');
  });

  it('permite reintentar la consulta de prioridades de Incidencia cuando falla', () => {
    usuario = { NombreUsuario: 'qa', Permisos: [{ NombreRecurso: 'Incidencia', Permisos: [
      { NombrePermiso: 'ListadoIncidencia' }, { NombrePermiso: 'ListadoPrioridad' },
    ] }] };
    prioridades.mockReturnValueOnce(throwError(() => new Error('Error'))).mockReturnValue(of([{ CodigoPrioridad: 2, NombrePrioridad: 'Alta' }]));
    const fixture = iniciar();
    expect(error).toHaveBeenCalled();
    const reintentar = Array.from(fixture.nativeElement.querySelectorAll('button'))
      .find((boton) => (boton as HTMLButtonElement).textContent?.trim() === 'Reintentar') as HTMLButtonElement;
    reintentar.click();
    fixture.detectChanges();
    expect(prioridades).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.errorCatalogo()).toBe('');
    expect((fixture.nativeElement.querySelector('#filtro-prioridad') as HTMLSelectElement).disabled).toBe(false);
  });

  it('ignora listados anteriores al cambiar de empresa', () => {
    const anterior = new Subject<IncidenciaRespuesta[]>();
    listado.mockReturnValueOnce(anterior).mockReturnValueOnce(of([incidencia]));
    const fixture = iniciar();
    empresa.set(8);
    fixture.detectChanges();
    anterior.next([]);
    expect(fixture.componentInstance.incidencias()).toEqual([incidencia]);
    expect(listado).toHaveBeenLastCalledWith(8, false, expect.anything());
  });

  it('asigna y retira inmediatamente desde el desplegable sin perder las evidencias', () => {
    const otro = { CodigoUsuario: 8, NombreUsuario: 'otro', NombreCompleto: null, ApellidoCompleto: null };
    const asignada = { ...incidencia, UsuariosAsignados: [...incidencia.UsuariosAsignados, { Usuario: otro, FechaAsignacion: '' }] };
    const asignacionPendiente = new Subject<IncidenciaRespuesta>();
    desarrolladores.mockReturnValue(of([
      { CodigoUsuario: 5, NombreUsuario: 'dev', NombreCompleto: null, ApellidoCompleto: null },
      otro,
    ]));
    asignar.mockReturnValue(asignacionPendiente);
    retirar.mockReturnValue(of(incidencia));
    const fixture = iniciar();
    const componente = fixture.componentInstance;
    componente.abrirDetalle(1);
    fixture.detectChanges();
    const selector = fixture.nativeElement.querySelector('.assignment-select') as HTMLDetailsElement;
    selector.open = true;
    const checks = selector.querySelectorAll('input[type="checkbox"]') as NodeListOf<HTMLInputElement>;
    expect(checks[0].checked).toBe(true);
    expect(checks[1].checked).toBe(false);
    checks[1].click();
    expect(asignar).toHaveBeenCalledWith(1, [8], 7);
    expect(checks[1].checked).toBe(false);
    expect(componente.guardando()).toBe(true);
    asignacionPendiente.next(asignada);
    asignacionPendiente.complete();
    fixture.detectChanges();
    expect(selector.open).toBe(true);
    expect(checks[1].checked).toBe(true);
    expect(componente.detalle()?.Evidencias).toEqual(incidencia.Evidencias);
    checks[1].click();
    expect(retirar).toHaveBeenCalledWith(1, 8, 7);
    fixture.detectChanges();
    expect(checks[1].checked).toBe(false);
  });

  it('restaura los valores si falla un cambio de estado o asignación', async () => {
    desarrolladores.mockReturnValue(of([
      { CodigoUsuario: 5, NombreUsuario: 'dev', NombreCompleto: null, ApellidoCompleto: null },
      { CodigoUsuario: 8, NombreUsuario: 'otro', NombreCompleto: null, ApellidoCompleto: null },
    ]));
    cambiarEstado.mockReturnValue(throwError(() => new Error('Error de estado')));
    asignar.mockReturnValue(throwError(() => new Error('Error de asignación')));
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    const estado = fixture.nativeElement.querySelector('#nuevo-estado') as HTMLSelectElement;
    estado.value = Array.from(estado.options).find((opcion) => opcion.textContent?.trim() === 'Resuelta')!.value;
    estado.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.estadoNuevo).toBe(1);
    expect(estado.selectedOptions[0].textContent?.trim()).toBe('Abierta');
    const check = fixture.nativeElement.querySelectorAll('.assignment-select input')[1] as HTMLInputElement;
    check.click();
    fixture.detectChanges();
    expect(check.checked).toBe(false);
    expect(error).toHaveBeenCalledTimes(2);
  });

  it('mantiene asignados ausentes del catálogo y respeta permisos de asignación y retirada', () => {
    usuario = { NombreUsuario: 'qa', Permisos: [{ NombreRecurso: 'Incidencia', Permisos: [
      { NombrePermiso: 'VerIncidencia' }, { NombrePermiso: 'AsignarIncidencia' },
    ] }] };
    desarrolladores.mockReturnValue(of([{ CodigoUsuario: 8, NombreUsuario: 'otro', NombreCompleto: null, ApellidoCompleto: null }]));
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    const checks = fixture.nativeElement.querySelectorAll('.assignment-select input') as NodeListOf<HTMLInputElement>;
    expect(checks).toHaveLength(2);
    expect(checks[0].checked).toBe(true);
    expect(checks[0].disabled).toBe(true);
    expect(checks[1].disabled).toBe(false);
  });

  it('cierra el detalle y actualiza la lista si el backend deniega el acceso tras retirar al usuario actual', () => {
    usuario = { CodigoUsuario: 5, NombreUsuario: 'dev', SuperAdmin: 1 };
    retirar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    const fixture = iniciar();
    fixture.componentInstance.abrirDetalle(1);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.assignment-select input') as HTMLInputElement).click();
    expect(retirar).toHaveBeenCalledWith(1, 5, 7);
    expect(fixture.componentInstance.detalle()).toBeNull();
    expect(listado).toHaveBeenCalledTimes(2);
    expect(error).toHaveBeenCalled();
  });

  it('descarta respuestas antiguas cuando se cambian los filtros', () => {
    const anterior = new Subject<IncidenciaRespuesta[]>();
    listado.mockReturnValueOnce(anterior).mockReturnValueOnce(of([incidencia]));
    const fixture = iniciar();
    const componente = fixture.componentInstance;
    componente.filtros.Estado = '1,5';
    componente.cargarListado();
    anterior.next([]);
    expect(componente.incidencias()).toEqual([incidencia]);
    expect(listado).toHaveBeenLastCalledWith(7, false, expect.objectContaining({ Estado: '1,5' }));
  });

  it('muestra la imagen con permiso de incidencia, sin permiso de ejecución, y libera la URL', () => {
    const crearUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:evidencia');
    const revocar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    try {
      usuario = { NombreUsuario: 'dev', Permisos: [{ NombreRecurso: 'Incidencia', Permisos: [
        { NombrePermiso: 'ListadoMisIncidencias' }, { NombrePermiso: 'VerIncidencia' },
      ] }] };
      obtener.mockReturnValue(of({ ...incidencia, Ejecucion: null, Detalle: null }));
      const fixture = iniciar();
      const componente = fixture.componentInstance;
      componente.abrirDetalle(1);
      fixture.detectChanges();
      expect(imagen).toHaveBeenCalledWith(1, 8, 9, 7);
      expect(componente.urls().get(9)).toBe('blob:evidencia');
      expect(fixture.nativeElement.querySelector('img')?.getAttribute('src')).toBe('blob:evidencia');
      (fixture.nativeElement.querySelector('app-visor-imagen .miniatura') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[aria-label="Imagen ampliada: captura.png"]')).not.toBeNull();
      (fixture.nativeElement.querySelector('[aria-label="Cerrar imagen"]') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[aria-label="Imagen ampliada: captura.png"]')).toBeNull();
      expect(fixture.nativeElement.querySelector('.detail-modal')).not.toBeNull();
      (fixture.nativeElement.querySelector('app-visor-imagen .miniatura') as HTMLButtonElement).click();
      fixture.detectChanges();
      (fixture.nativeElement.querySelector('[aria-label="Cerrar imagen"]') as HTMLButtonElement)
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('[aria-label="Imagen ampliada: captura.png"]')).toBeNull();
      expect(fixture.nativeElement.querySelector('.detail-modal')).not.toBeNull();
      componente.cerrarDetalle();
      expect(revocar).toHaveBeenCalledWith('blob:evidencia');
    } finally {
      crearUrl.mockRestore();
      revocar.mockRestore();
    }
  });

  it('muestra el error de descarga y permite reintentar sin perder el contexto', () => {
    imagen.mockReturnValueOnce(throwError(() => new Error('No autorizado'))).mockReturnValue(of(new Blob(['imagen'])));
    const crearUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:evidencia');
    const revocar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    try {
      const fixture = iniciar();
      const componente = fixture.componentInstance;
      componente.abrirDetalle(1);
      expect(error).toHaveBeenCalled();
      expect(componente.imagenesFallidas().has(9)).toBe(true);
      componente.reintentarImagen(8, 9);
      expect(imagen).toHaveBeenLastCalledWith(1, 8, 9, 7);
      expect(componente.imagenesFallidas().has(9)).toBe(false);
      expect(componente.urls().get(9)).toBe('blob:evidencia');
      fixture.destroy();
    } finally {
      crearUrl.mockRestore();
      revocar.mockRestore();
    }
  });

  it('conserva el formulario si falla la creación', () => {
    crear.mockReturnValue(throwError(() => new Error('Error de prueba')));
    const fixture = iniciar({ empresa: '7', ejecucion: '3', detalle: '10' });
    const componente = fixture.componentInstance;
    componente.titulo = 'Falla';
    componente.prioridad = 2;
    componente.guardar();
    expect(componente.origen()?.detalle).toBe(10);
    expect(componente.titulo).toBe('Falla');
    expect(error).toHaveBeenCalled();
  });
});
