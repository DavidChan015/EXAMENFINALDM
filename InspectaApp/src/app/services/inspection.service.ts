import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { environment } from '../../environments/environment';

export type InspectionStatus = 'Conforme' | 'No conforme';
export type InspectionSeverity = 'Baja' | 'Media' | 'Alta' | 'Crítica';

export interface InspectionType {
  id: number;
  nombre: string;
}

export interface InspectionPhoto {
  id: number;
  url: string;
  displayUrl?: string;
}

export interface InspectionRecord {
  id: number;
  codigo: string;
  usuario_id: number;
  tipo_inspeccion_id: number;
  nombre_sitio: string;
  fecha_inspeccion: string;
  estado: InspectionStatus;
  severidad: InspectionSeverity | null;
  observaciones: string | null;
  requiere_seguimiento: boolean;
  fecha_seguimiento: string | null;
  tipo_inspeccion: InspectionType;
  fotografias: InspectionPhoto[];
}

@Injectable({ providedIn: 'root' })
export class InspectionService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  private readonly imageUrls = new Map<string, string>();

  getTypes(): Observable<InspectionType[]> {
    return this.http.get<InspectionType[]>(`${this.apiUrl}/tipos-inspeccion`);
  }

  list(): Observable<InspectionRecord[]> {
    return this.http.get<InspectionRecord[]>(`${this.apiUrl}/inspecciones`);
  }

  get(id: number): Observable<InspectionRecord> {
    return this.http.get<InspectionRecord>(`${this.apiUrl}/inspecciones/${id}`);
  }

  create(data: FormData): Observable<InspectionRecord> {
    return this.http.post<InspectionRecord>(`${this.apiUrl}/inspecciones`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/inspecciones/${id}`);
  }

  loadPhoto(url: string): Observable<string> {
    const cached = this.imageUrls.get(url);
    if (cached) {
      return of(cached);
    }

    return this.http.get(`${this.apiUrl}${url}`, { responseType: 'blob' }).pipe(
      map((blob) => {
        const displayUrl = URL.createObjectURL(blob);
        this.imageUrls.set(url, displayUrl);
        return displayUrl;
      }),
    );
  }
}
