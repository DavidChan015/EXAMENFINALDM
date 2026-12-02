import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { IonApp, IonButton, IonIcon, IonRouterOutlet } from '@ionic/angular';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  standalone: true,
  imports: [IonApp, IonButton, IonIcon, IonRouterOutlet],
  styleUrl: './app.component.scss',
})
export class AppComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);

  showNewInspectionButton = signal(false);

  constructor() {
    this.updateNewInspectionButton();
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.updateNewInspectionButton());
  }

  async openNewInspection(): Promise<void> {
    const navigated = await this.router.navigateByUrl('/inspecciones/nueva');
    if (navigated) {
      this.showNewInspectionButton.set(false);
    }
  }

  private updateNewInspectionButton(): void {
    const path = this.router.url.split(/[?#]/, 1)[0].replace(/\/+$/, '');
    this.showNewInspectionButton.set(path === '/perfil' || path === '/inspecciones');
  }
}
