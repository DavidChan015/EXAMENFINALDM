import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonChip,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonImg,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonRow,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';
import { InspectionPhoto, InspectionRecord, InspectionService } from '../../services/inspection.service';

@Component({
  selector: 'app-inspection-detail',
  standalone: true,
  imports: [
    DatePipe,
    IonBackButton,
    IonButton,
    IonButtons,
    IonCard,
    IonCardContent,
    IonChip,
    IonCol,
    IonContent,
    IonGrid,
    IonHeader,
    IonIcon,
    IonImg,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonNote,
    IonRow,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './inspection-detail.page.html',
  styleUrl: './inspection-detail.page.scss',
})
export class InspectionDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly inspectionService = inject(InspectionService);
  private readonly loadingController = inject(LoadingController);
  private readonly toastController = inject(ToastController);
  private readonly alertController = inject(AlertController);

  inspection = signal<InspectionRecord | null>(null);
  selectedPhoto = signal<InspectionPhoto | null>(null);
  photoModalOpen = signal(false);
  loading = signal(false);
  deleting = signal(false);
  loadError = signal<string | null>(null);

  ionViewWillEnter(): void {
    void this.load();
  }

  async load(): Promise<void> {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isSafeInteger(id) || id < 1) {
      await this.notFound();
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);
    this.inspection.set(null);
    const overlay = await this.loadingController.create({ message: 'Cargando inspección...' });
    await overlay.present();
    try {
      const record = await firstValueFrom(this.inspectionService.get(id));
      this.inspection.set(record);
      void this.attachPhotoPreviews(record).then(({ photos, failed }) => {
        this.inspection.update((current) => current?.id === record.id
          ? { ...current, fotografias: photos }
          : current);
        if (failed) {
          void this.showToast('Una o más fotografías no se pudieron cargar.', 'warning');
        }
      }).catch((error: unknown) => {
        console.error('No se pudieron preparar las fotografías de inspección:', error);
      });
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        await this.notFound();
      } else {
        const message = this.errorMessage(error);
        this.loadError.set(message);
        await this.showToast(message, 'danger');
      }
    } finally {
      this.loading.set(false);
      await overlay.dismiss();
    }
  }

  openPhoto(photo: InspectionPhoto): void {
    if (!photo.displayUrl) {
      return;
    }
    this.selectedPhoto.set(photo);
    this.photoModalOpen.set(true);
  }

  async confirmDelete(): Promise<void> {
    const inspection = this.inspection();
    if (!inspection || this.deleting()) {
      return;
    }

    const alert = await this.alertController.create({
      header: 'Eliminar inspección',
      message: `¿Quieres eliminar la inspección ${inspection.codigo}? Esta acción no se puede deshacer.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Eliminar', role: 'destructive' },
      ],
    });
    await alert.present();
    const result = await alert.onDidDismiss();
    if (result.role !== 'destructive') {
      return;
    }

    this.deleting.set(true);
    try {
      await firstValueFrom(this.inspectionService.delete(inspection.id));
      await this.router.navigate(['/inspecciones'], {
        state: { flashMessage: `Inspección ${inspection.codigo} eliminada.` },
      });
    } catch (error) {
      await this.showToast(this.errorMessage(error), 'danger');
    } finally {
      this.deleting.set(false);
    }
  }

  private async notFound(): Promise<void> {
    await this.router.navigate(['/inspecciones'], {
      state: { flashMessage: 'No se encontró esa inspección.' },
    });
  }

  private async attachPhotoPreviews(
    record: InspectionRecord,
  ): Promise<{ photos: InspectionPhoto[]; failed: boolean }> {
    let failed = false;
    const photos = await Promise.all(record.fotografias.map(async (photo) => {
      try {
        const displayUrl = await firstValueFrom(this.inspectionService.loadPhoto(photo.url));
        return { ...photo, displayUrl };
      } catch {
        failed = true;
        return photo;
      }
    }));
    return { photos, failed };
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.error?.message ?? 'No se pudo completar la solicitud. Revisa la conexión.';
    }
    return error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
  }

  private async showToast(message: string, color: 'success' | 'danger' | 'warning'): Promise<void> {
    const toast = await this.toastController.create({ message, color, duration: 2800, position: 'bottom' });
    await toast.present();
  }
}
