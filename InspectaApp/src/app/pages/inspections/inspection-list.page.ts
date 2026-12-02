import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonImg,
  IonList,
  IonLabel,
  IonPopover,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';
import { InspectorProfile, ProfileService } from '../../services/profile.service';
import { InspectionRecord, InspectionService, InspectionStatus } from '../../services/inspection.service';

type StatusFilter = 'Todas' | InspectionStatus;

@Component({
  selector: 'app-inspection-list',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    IonButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonChip,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonImg,
    IonList,
    IonLabel,
    IonPopover,
    IonRefresher,
    IonRefresherContent,
    IonSearchbar,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './inspection-list.page.html',
  styleUrl: './inspection-list.page.scss',
})
export class InspectionListPage {
  private readonly profileService = inject(ProfileService);
  private readonly inspectionService = inject(InspectionService);
  private readonly loadingController = inject(LoadingController);
  private readonly toastController = inject(ToastController);
  private loadRequest = 0;

  profile = signal<InspectorProfile | null>(null);
  inspections = signal<InspectionRecord[]>([]);
  selectedStatus = signal<StatusFilter>('Todas');
  searchText = signal('');
  loading = signal(false);
  filterPopoverOpen = signal(false);

  ionViewWillEnter(): void {
    const flashMessage: unknown = window.history.state?.flashMessage;
    if (typeof flashMessage === 'string') {
      void this.showToast(flashMessage, 'success');
      window.history.replaceState({}, document.title);
    }
    void this.load();
  }

  get filteredInspections(): InspectionRecord[] {
    const query = this.searchText().trim().toLocaleLowerCase();
    return this.inspections().filter((inspection) => {
      const selectedStatus = this.selectedStatus();
      const matchesStatus = selectedStatus === 'Todas' || inspection.estado === selectedStatus;
      const matchesQuery = !query
        || inspection.codigo.toLocaleLowerCase().includes(query)
        || inspection.nombre_sitio.toLocaleLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }

  async load(showOverlay = true): Promise<void> {
    const request = ++this.loadRequest;
    this.loading.set(true);
    let overlay: HTMLIonLoadingElement | null = null;

    if (showOverlay) {
      overlay = await this.loadingController.create({ message: 'Cargando inspecciones...' });
      await overlay.present();
    }

    try {
      const [profile, inspections] = await Promise.all([
        firstValueFrom(this.profileService.getProfile()),
        firstValueFrom(this.inspectionService.list()),
      ]);
      if (request !== this.loadRequest) {
        return;
      }
      this.profile.set(profile);
      this.inspections.set(inspections);
      void this.attachPhotoPreviews(inspections).then(({ records, failed }) => {
        if (request !== this.loadRequest) {
          return;
        }
        this.inspections.set(records);
        if (failed) {
          void this.showToast('Algunas fotografías no se pudieron cargar.', 'warning');
        }
      }).catch((error: unknown) => {
        console.error('No se pudieron preparar las miniaturas de inspección:', error);
      });
    } catch (error) {
      if (request === this.loadRequest) {
        await this.showToast(this.errorMessage(error), 'danger');
      }
    } finally {
      if (request === this.loadRequest) {
        this.loading.set(false);
      }
      if (overlay) {
        await overlay.dismiss();
      }
    }
  }

  changeStatus(value: string | number | null | undefined): void {
    if (value !== 'Todas' && value !== 'Conforme' && value !== 'No conforme') {
      return;
    }
    this.selectedStatus.set(value);
  }

  openFilterPopover(): void {
    this.filterPopoverOpen.set(true);
  }

  selectStatus(value: StatusFilter): void {
    this.selectedStatus.set(value);
    this.filterPopoverOpen.set(false);
  }

  setSearchText(value: string | null | undefined): void {
    this.searchText.set(value ?? '');
  }

  async refresh(event: Event): Promise<void> {
    try {
      await this.load(false);
    } finally {
      await (event.target as HTMLIonRefresherElement).complete();
    }
  }

  private async attachPhotoPreviews(
    records: InspectionRecord[],
  ): Promise<{ records: InspectionRecord[]; failed: boolean }> {
    let failed = false;
    const withPreviews = await Promise.all(records.map(async (record) => {
      const photos = await Promise.all(record.fotografias.map(async (photo) => {
        try {
          const displayUrl = await firstValueFrom(this.inspectionService.loadPhoto(photo.url));
          return { ...photo, displayUrl };
        } catch {
          failed = true;
          return photo;
        }
      }));
      return { ...record, fotografias: photos };
    }));

    return { records: withPreviews, failed };
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.error?.message ?? 'No se pudieron cargar las inspecciones. Revisa la conexión con el servidor.';
    }
    return 'Ocurrió un error inesperado al cargar las inspecciones.';
  }

  private async showToast(message: string, color: 'success' | 'danger' | 'warning'): Promise<void> {
    const toast = await this.toastController.create({ message, color, duration: 2800, position: 'bottom' });
    await toast.present();
  }
}
