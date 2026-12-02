import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface InspectorProfile {
  id: number;
  email: string;
  nombre_completo: string;
  telefono: string;
  cargo: string;
  zona_asignada: string;
}

export type ProfileUpdate = Pick<
  InspectorProfile,
  'nombre_completo' | 'telefono' | 'cargo' | 'zona_asignada'
>;

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = `${environment.apiUrl}/perfil`;

  getProfile(): Observable<InspectorProfile> {
    return this.http.get<InspectorProfile>(this.endpoint);
  }

  updateProfile(profile: ProfileUpdate): Observable<InspectorProfile> {
    return this.http.put<InspectorProfile>(this.endpoint, profile);
  }
}
