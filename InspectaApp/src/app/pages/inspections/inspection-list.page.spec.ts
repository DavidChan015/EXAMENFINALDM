import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { of, Subject } from 'rxjs';
import { InspectionRecord, InspectionService } from '../../services/inspection.service';
import { InspectorProfile, ProfileService } from '../../services/profile.service';
import { InspectionListPage } from './inspection-list.page';

describe('InspectionListPage', () => {
  const photoPreview = new Subject<string>();
  const profile: InspectorProfile = {
    id: 1,
    email: 'inspector@example.com',
    nombre_completo: 'Inspector Demo',
    telefono: '',
    cargo: '',
    zona_asignada: '',
  };
  const inspection: InspectionRecord = {
    id: 12,
    codigo: 'INS-3947-012',
    usuario_id: 1,
    tipo_inspeccion_id: 2,
    nombre_sitio: 'Bodega central',
    fecha_inspeccion: '2026-11-30',
    estado: 'Conforme',
    severidad: null,
    observaciones: null,
    requiere_seguimiento: false,
    fecha_seguimiento: null,
    tipo_inspeccion: { id: 2, nombre: 'Bodegas' },
    fotografias: [{ id: 5, url: '/uploads/evidencia.jpg' }],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InspectionListPage],
      providers: [
        provideRouter([]),
        provideIonicAngular(),
        {
          provide: ProfileService,
          useValue: { getProfile: () => of(profile) },
        },
        {
          provide: InspectionService,
          useValue: {
            list: () => of([inspection]),
            loadPhoto: () => photoPreview,
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    photoPreview.complete();
  });

  it('shows inspection data without waiting for photo previews', async () => {
    const fixture = TestBed.createComponent(InspectionListPage);
    fixture.detectChanges();

    await fixture.componentInstance.load(false);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(inspection.codigo);
    expect(fixture.nativeElement.textContent).toContain(inspection.nombre_sitio);
    expect(fixture.nativeElement.textContent).toContain(profile.nombre_completo);
    expect(fixture.componentInstance.loading()).toBe(false);

    photoPreview.next('blob:evidence');
  });

  it('uses a filter button instead of a status segment', () => {
    const fixture = TestBed.createComponent(InspectionListPage);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.filter-button')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('ion-segment')).toBeNull();

    fixture.componentInstance.openFilterPopover();
    fixture.detectChanges();
    fixture.componentInstance.selectStatus('No conforme');
    fixture.detectChanges();

    expect(fixture.componentInstance.selectedStatus()).toBe('No conforme');
    expect(fixture.componentInstance.filterPopoverOpen()).toBe(false);
  });
});
