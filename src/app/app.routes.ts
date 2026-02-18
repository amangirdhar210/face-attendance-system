import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'login'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: 'users',
    canActivate: [authGuard],
    loadComponent: () => import('./features/users/users.page').then((m) => m.UsersPage)
  },
  {
    path: 'enrollment',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/enrollment/enrollment.page').then((m) => m.EnrollmentPage)
  },
  {
    path: 'attendance',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/attendance/attendance.page').then((m) => m.AttendancePage)
  },
  {
    path: 'stats/:userId',
    canActivate: [authGuard],
    loadComponent: () => import('./features/stats/stats.page').then((m) => m.StatsPage)
  }
];
