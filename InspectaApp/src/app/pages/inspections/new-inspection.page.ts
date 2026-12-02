import { Component, DestroyRef, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom, startWith } from 'rxjs';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonDatetime,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonNote,
  IonRadio,
  IonRadioGroup,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToggle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';
import { InspectionService, InspectionSeverity, InspectionStatus, InspectionType } from '../../services/inspection.service';
import {
  followUpAfterInspectionValidator,
  notFutureDateValidator,
} from '../../validators/inspection.validators';

type InspectionForm = FormGroup<{
  siteName: FormControl<string>;
  inspectionTypeId: FormControl<number | null>;
  inspectionDate: FormControl<string>;
  status: FormControl<InspectionStatus>;
  severity: FormControl<InspectionSeverity | ''>;
  observations: FormControl<string>;
  requiresFollowUp: FormControl<boolean>;
  followUpDate: FormControl<string>;
}>;

interface CapturedPhoto {
  webPath: string;
  format: string;
}

@Component({
  selector: 'app-new-inspection',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonDatetime,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonNote,
    IonRadio,
    IonRadioGroup,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
  templateUrl: './new-inspection.page.html',
  styleUrl: './new-inspection.page.scss',
})
export class NewInspectionPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly inspectionService = inject(InspectionService);
  private readonly loadingController = inject(LoadingController);
  private readonly toastController = inject(ToastController);
  private readonly router = inject(Router);

  readonly today = this.localToday();
  readonly form: InspectionForm = this.formBuilder.group({
    siteName: this.formBuilder.nonNullable.control('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(60),
    ]),
    inspectionTypeId: this.formBuilder.control<number | null>(null, Validators.required),
    inspectionDate: this.formBuilder.nonNullable.control(this.today, [
      Validators.required,
      notFutureDateValidator,
    ]),
    status: this.formBuilder.nonNullable.control<InspectionStatus>('Conforme', Validators.required),
    severity: this.formBuilder.nonNullable.control<InspectionSeverity | ''>(''),
    observations: this.formBuilder.nonNullable.control(''),
    requiresFollowUp: this.formBuilder.nonNullable.control(false),
    followUpDate: this.formBuilder.nonNullable.control(''),
  }, { validators: followUpAfterInspectionValidator });

  types = signal<InspectionType[]>([]);
  photos = signal<CapturedPhoto[]>([]);
  inspectionDatePickerOpen = false;
  followUpDatePickerOpen = false;
  loadingTypes = signal(false);
  saving = signal(false);

  constructor() {
    this.form.controls.status.valueChanges
      .pipe(startWith(this.form.controls.status.value), takeUntilDestroyed(this.destroyRef))
      .subscribe((status) => this.updateStatusValidators(status));

    this.form.controls.requiresFollowUp.valueChanges
      .pipe(startWith(this.form.controls.requiresFollowUp.value), takeUntilDestroyed(this.destroyRef))
      .subscribe((enabled) => this.updateFollowUpValidators(enabled));

    void this.loadTypes();
  }

  get minimumPhotoCount(): number {
    return this.form.controls.severity.value === 'Crítica' ? 2 : 1;
  }

  get photoRequirementMet(): boolean {
    return this.photos().length >= this.minimumPhotoCount && this.photos().length <= 3;
  }

  get isNonconforming(): boolean {
    return this.form.controls.status.value === 'No conforme';
  }

  get requiresFollowUp(): boolean {
    return this.form.controls.requiresFollowUp.value;
  }

  showError(name: keyof InspectionForm['controls']): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  setSiteName(value: unknown): void {
    const control = this.form.controls.siteName;
    control.setValue(typeof value === 'string' ? value : '');
    control.markAsDirty();
  }

  async capturePhoto(): Promise<void> {
    if (this.photos().length >= 3) {
      await this.showToast('Puedes adjuntar un máximo de 3 fotografías.', 'warning');
      return;
    }

    try {
      let permissions = await Camera.checkPermissions();
      if (permissions.camera !== 'granted') {
        permissions = await Camera.requestPermissions({ permissions: ['camera'] });
      }

      if (permissions.camera !== 'granted') {
        await this.showToast(
          'Se denegó el permiso de cámara. Habilítalo en Ajustes para tomar evidencias.',
          'danger',
        );
        return;
      }

      const photo = await Camera.getPhoto({
        quality: 72,
        width: 1280,
        height: 1280,
        allowEditing: false,
        source: CameraSource.Camera,
        resultType: CameraResultType.Uri,
      });

      if (!photo.webPath) {
        await this.showToast('La cámara no devolvió la fotografía. Inténtalo nuevamente.', 'danger');
        return;
      }

      const webPath = photo.webPath;
      this.photos.update((photos) => [...photos, { webPath, format: photo.format }]);
    } catch (error) {
      await this.showToast(this.errorMessage(error), 'danger');
    }
  }

  removePhoto(index: number): void {
    this.photos.update((photos) => photos.filter((_photo, photoIndex) => photoIndex !== index));
  }

  setInspectionDate(value: string | string[] | null | undefined): void {
    if (typeof value === 'string') {
      this.form.controls.inspectionDate.setValue(value.slice(0, 10));
    }
  }

  setFollowUpDate(value: string | string[] | null | undefined): void {
    if (typeof value === 'string') {
      this.form.controls.followUpDate.setValue(value.slice(0, 10));
    }
  }

  async save(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.saving()) {
      return;
    }

    if (this.form.invalid) {
      await this.showToast('Completa los campos obligatorios antes de guardar.', 'warning');
      return;
    }

    if (!this.photoRequirementMet) {
      await this.showToast(
        this.minimumPhotoCount === 2
          ? 'La severidad Crítica requiere al menos 2 fotografías.'
          : 'Adjunta al menos 1 fotografía de evidencia.',
        'warning',
      );
      return;
    }

    this.saving.set(true);
    let loading: HTMLIonLoadingElement | null = null;

    try {
      loading = await this.loadingController.create({ message: 'Guardando inspección...' });
      await loading.present();

      const value = this.form.getRawValue();
      if (value.inspectionTypeId === null) {
        throw new Error('Selecciona un tipo de inspección.');
      }

      const data = new FormData();
      data.set('nombreSitio', value.siteName.trim());
      data.set('tipoInspeccionId', String(value.inspectionTypeId));
      data.set('fechaInspeccion', value.inspectionDate.slice(0, 10));
      data.set('estado', value.status);
      data.set('requiereSeguimiento', String(value.requiresFollowUp));

      if (value.status === 'No conforme') {
        data.set('severidad', value.severity);
        data.set('observaciones', value.observations.trim());
      }
      if (value.requiresFollowUp) {
        data.set('fechaSeguimiento', value.followUpDate.slice(0, 10));
      }

      for (const [index, photo] of this.photos().entries()) {
        const response = await fetch(photo.webPath);
        if (!response.ok) {
          throw new Error('No se pudo leer una fotografía capturada.');
        }
        const blob = await response.blob();
        const extension = photo.format.toLowerCase() === 'png' ? 'png' : 'jpg';
        data.append('fotos', blob, `evidencia-${index + 1}.${extension}`);
      }

      const created = await firstValueFrom(this.inspectionService.create(data));
      await loading.dismiss();
      loading = null;
      await this.router.navigate(['/inspecciones'], {
        state: { flashMessage: `Inspección ${created.codigo} guardada correctamente.` },
      });
    } catch (error) {
      if (loading) {
        await loading.dismiss();
      }
      await this.showToast(this.errorMessage(error), 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  private async loadTypes(): Promise<void> {
    this.loadingTypes.set(true);
    try {
      this.types.set(await firstValueFrom(this.inspectionService.getTypes()));
    } catch (error) {
      await this.showToast(this.errorMessage(error), 'danger');
    } finally {
      this.loadingTypes.set(false);
    }
  }

  private updateStatusValidators(status: InspectionStatus): void {
    const severity = this.form.controls.severity;
    const observations = this.form.controls.observations;

    if (status === 'No conforme') {
      severity.setValidators([Validators.required]);
      observations.setValidators([Validators.required, Validators.minLength(20)]);
    } else {
      severity.clearValidators();
      observations.clearValidators();
      severity.setValue('', { emitEvent: false });
      observations.setValue('', { emitEvent: false });
    }

    severity.updateValueAndValidity({ emitEvent: false });
    observations.updateValueAndValidity({ emitEvent: false });
  }

  private updateFollowUpValidators(enabled: boolean): void {
    const followUpDate = this.form.controls.followUpDate;
    if (enabled) {
      followUpDate.setValidators([Validators.required]);
    } else {
      followUpDate.clearValidators();
      followUpDate.setValue('', { emitEvent: false });
    }
    followUpDate.updateValueAndValidity({ emitEvent: false });
    this.form.updateValueAndValidity({ emitEvent: false });
  }

  private localToday(): string {
    const now = new Date();
    return [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.error?.message ?? 'No se pudo completar la solicitud. Verifica tu conexión.';
    }
    return error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
  }

  private async showToast(message: string, color: 'success' | 'danger' | 'warning'): Promise<void> {
    const toast = await this.toastController.create({ message, color, duration: 3000, position: 'bottom' });
    await toast.present();
  }
}
