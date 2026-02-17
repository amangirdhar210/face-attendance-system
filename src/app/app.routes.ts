import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'attendance'
  },
  {
    path: 'users',
    loadComponent: () => import('./features/users/users.page').then((m) => m.UsersPage)
  },
  {
    path: 'enrollment',
    loadComponent: () =>
      import('./features/enrollment/enrollment.page').then((m) => m.EnrollmentPage)
  },
  {
    path: 'attendance',
    loadComponent: () =>
      import('./features/attendance/attendance.page').then((m) => m.AttendancePage)
  }
];
