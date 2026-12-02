import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonNote,
  IonTitle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';
import { AuthService } from '../../services/auth.service';
import { ProfileService, ProfileUpdate } from '../../services/profile.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonList,
    IonNote,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
})
export class ProfilePage {
  private readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly loadingController = inject(LoadingController);
  private readonly toastController = inject(ToastController);

  profile = signal<ProfileUpdate>({
    nombre_completo: '',
    telefono: '',
    cargo: '',
    zona_asignada: '',
  });
  email = signal('');
  saving = signal(false);

  ionViewWillEnter(): void {
    void this.loadProfile();
  }

  async loadProfile(): Promise<void> {
    const loading = await this.loadingController.create({ message: 'Cargando perfil...' });
    await loading.present();

    try {
      const profile = await firstValueFrom(this.profileService.getProfile());
      this.profile.set({
        nombre_completo: profile.nombre_completo,
        telefono: profile.telefono,
        cargo: profile.cargo,
        zona_asignada: profile.zona_asignada,
      });
      this.email.set(profile.email);
    } catch (error) {
      await this.showToast(this.errorMessage(error), 'danger');
    } finally {
      await loading.dismiss();
    }
  }

  async save(form: NgForm): Promise<void> {
    if (form.invalid || this.saving()) {
      form.control.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    try {
      const profile = await firstValueFrom(this.profileService.updateProfile(this.profile()));
      this.profile.set({
        nombre_completo: profile.nombre_completo,
        telefono: profile.telefono,
        cargo: profile.cargo,
        zona_asignada: profile.zona_asignada,
      });
      await this.showToast('Perfil actualizado correctamente.', 'success');
    } catch (error) {
      await this.showToast(this.errorMessage(error), 'danger');
    } finally {
      this.saving.set(false);
    }
  }

  updateProfileField(field: keyof ProfileUpdate, value: string): void {
    this.profile.update((profile) => ({ ...profile, [field]: value }));
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.error?.message ?? 'No se pudo completar la solicitud.';
    }
    return 'Ocurrió un error inesperado.';
  }

  private async showToast(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toastController.create({ message, color, duration: 2800, position: 'bottom' });
    await toast.present();
  }
}
