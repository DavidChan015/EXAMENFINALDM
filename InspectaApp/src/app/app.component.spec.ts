import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';

@Component({
  standalone: true,
  template: '',
})
class TestPage {}

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([
          { path: 'login', component: TestPage },
          { path: 'perfil', component: TestPage },
          { path: 'inspecciones', component: TestPage },
          { path: 'inspecciones/nueva', component: TestPage },
          { path: 'inspecciones/:id', component: TestPage },
        ]),
        provideIonicAngular(),
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('shows the new-inspection action on the list and profile, but not on details or the form', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    fixture.detectChanges();

    for (const path of ['/inspecciones', '/perfil']) {
      await router.navigateByUrl(path);
      fixture.detectChanges();
      expect(fixture.componentInstance.showNewInspectionButton(), path).toBe(true);
    }

    for (const path of ['/login', '/inspecciones/123', '/inspecciones/nueva']) {
      await router.navigateByUrl(path);
      fixture.detectChanges();
      expect(fixture.componentInstance.showNewInspectionButton(), path).toBe(false);
    }
  });

  it('navigates to the form before hiding the action', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/inspecciones');
    fixture.detectChanges();

    expect(fixture.componentInstance.showNewInspectionButton()).toBe(true);

    await fixture.componentInstance.openNewInspection();
    fixture.detectChanges();

    expect(router.url).toBe('/inspecciones/nueva');
    expect(fixture.componentInstance.showNewInspectionButton()).toBe(false);
  });
});
