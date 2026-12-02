import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { of } from 'rxjs';
import { InspectionService } from '../../services/inspection.service';
import { NewInspectionPage } from './new-inspection.page';

describe('NewInspectionPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewInspectionPage],
      providers: [
        provideRouter([]),
        provideIonicAngular(),
        {
          provide: InspectionService,
          useValue: { getTypes: () => of([]) },
        },
      ],
    }).compileComponents();
  });

  it('updates and validates the site name entered in ion-input', () => {
    const fixture = TestBed.createComponent(NewInspectionPage);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('ion-input');
    expect(input).not.toBeNull();
    input?.dispatchEvent(new CustomEvent('ionInput', {
      detail: { value: 'Bodega central' },
      bubbles: true,
    }));
    fixture.detectChanges();

    expect(fixture.componentInstance.form.controls.siteName.value).toBe('Bodega central');
    expect(fixture.componentInstance.form.controls.siteName.hasError('required')).toBe(false);
  });
});
