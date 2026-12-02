import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { Observable, from, map, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';

const TOKEN_KEY = 'inspecta_auth_token';

export interface LoginResponse {
  token: string;
  usuario: {
    id: number;
    email: string;
    nombre_completo: string;
  };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, password }).pipe(
      switchMap((response) =>
        from(Preferences.set({ key: TOKEN_KEY, value: response.token })).pipe(map(() => response)),
      ),
    );
  }

  async getToken(): Promise<string | null> {
    const { value } = await Preferences.get({ key: TOKEN_KEY });
    return value;
  }

  async isAuthenticated(): Promise<boolean> {
    return (await this.getToken()) !== null;
  }

  async logout(): Promise<void> {
    await Preferences.remove({ key: TOKEN_KEY });
  }
}
