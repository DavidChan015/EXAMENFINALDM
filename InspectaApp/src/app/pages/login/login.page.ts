import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonNote,
  IonTitle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    FormsModule,
    IonButton,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonNote,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly loadingController = inject(LoadingController);
  private readonly toastController = inject(ToastController);

  credentials = { email: '', password: '' };
  submitting = signal(false);

  submit(form: NgForm): void {
    if (form.invalid || this.submitting()) {
      form.control.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    void this.login();
  }

  private returnUrl(): string {
    const requested = this.route.snapshot.queryParamMap.get('returnUrl');
    return requested?.startsWith('/') && !requested.startsWith('//')
      ? requested
      : '/inspecciones';
  }

  private async login(): Promise<void> {
    let loading: HTMLIonLoadingElement | null = null;
    try {
      loading = await this.loadingController.create({ message: 'Iniciando sesión...' });
      await loading.present();
      await firstValueFrom(this.auth.login(this.credentials.email.trim(), this.credentials.password));
      await loading.dismiss();
      loading = null;
      this.submitting.set(false);
      await this.showToast('Sesión iniciada correctamente.', 'success');
      await this.router.navigateByUrl(this.returnUrl(), { replaceUrl: true });
    } catch (error) {
      if (loading) {
        await loading.dismiss();
      }
      this.submitting.set(false);
      await this.showToast(this.errorMessage(error), 'danger');
    }
  }

  private errorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.error?.message ?? 'No se pudo iniciar sesión. Revisa tus credenciales y la conexión.';
    }
    return 'Ocurrió un error inesperado al iniciar sesión.';
  }

  private async showToast(message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await this.toastController.create({
      message,
      color,
      duration: 2800,
      position: 'bottom',
    });
    await toast.present();
  }
}
