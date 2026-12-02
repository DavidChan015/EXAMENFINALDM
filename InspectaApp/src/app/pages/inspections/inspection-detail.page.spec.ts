import { ActivatedRoute, provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { LoadingController, provideIonicAngular } from '@ionic/angular';
import { of } from 'rxjs';
import { InspectionRecord, InspectionService } from '../../services/inspection.service';
import { InspectionDetailPage } from './inspection-detail.page';

describe('InspectionDetailPage', () => {
  const inspection: InspectionRecord = {
    id: 12,
    codigo: 'INS-3947-012',
    usuario_id: 1,
    tipo_inspeccion_id: 2,
    nombre_sitio: 'Bodega central',
    fecha_inspeccion: '2026-11-30',
    estado: 'No conforme',
    severidad: 'Alta',
    observaciones: 'Se encontró una salida de emergencia obstruida.',
    requiere_seguimiento: true,
    fecha_seguimiento: '2026-12-05',
    tipo_inspeccion: { id: 2, nombre: 'Bodegas' },
    fotografias: [],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InspectionDetailPage],
      providers: [
        provideRouter([]),
        provideIonicAngular(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '12' } } },
        },
        {
          provide: InspectionService,
          useValue: {
            get: () => of(inspection),
            loadPhoto: (url: string) => of(url),
          },
        },
        {
          provide: LoadingController,
          useValue: {
            create: async () => ({ present: async () => undefined, dismiss: async () => undefined }),
          },
        },
      ],
    }).compileComponents();
  });

  it('renders the inspection data returned by the API', async () => {
    const fixture = TestBed.createComponent(InspectionDetailPage);
    fixture.detectChanges();

    await fixture.componentInstance.load();
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent as string;
    expect(content).toContain(inspection.codigo);
    expect(content).toContain(inspection.nombre_sitio);
    expect(content).toContain(inspection.tipo_inspeccion.nombre);
    expect(content).toContain(inspection.observaciones);
    expect(content).toContain(inspection.severidad);
    expect(content).toContain('Sí');

    const deleteButton = fixture.nativeElement.querySelector('.delete-inspection-button');
    expect(deleteButton).not.toBeNull();
    expect(deleteButton.textContent).toContain('Eliminar inspección');
    expect(deleteButton.disabled).toBe(false);
  });
});
