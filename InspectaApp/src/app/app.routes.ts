import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((module) => module.LoginPage),
  },
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile.page').then((module) => module.ProfilePage),
  },
  {
    path: 'inspecciones',
    pathMatch: 'full',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inspections/inspection-list.page').then((module) => module.InspectionListPage),
  },
  {
    path: 'inspecciones/nueva',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inspections/new-inspection.page').then((module) => module.NewInspectionPage),
  },
  {
    path: 'inspecciones/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/inspections/inspection-detail.page').then((module) => module.InspectionDetailPage),
  },
  { path: '', pathMatch: 'full', redirectTo: 'inspecciones' },
  { path: '**', redirectTo: 'inspecciones' },
];
