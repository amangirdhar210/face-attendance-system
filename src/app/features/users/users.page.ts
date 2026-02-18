import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { finalize } from 'rxjs';

import { ApiClientService, UserResponse } from '../../core/api/api-client.service';

@Component({
  selector: 'app-users-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatSnackBarModule
  ],
  templateUrl: './users.page.html',
  styleUrl: './users.page.scss'
})
export class UsersPage {
  private readonly api = inject(ApiClientService);
  private readonly snack = inject(MatSnackBar);
  private readonly router = inject(Router);

  protected readonly users = signal<UserResponse[]>([]);
  protected readonly loading = signal(false);

  protected readonly userId = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(64)]
  });
  protected readonly displayName = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(128)]
  });

  constructor() {
    this.refresh();
  }

  private formatHttpError(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return 'Cannot reach backend (network/CORS). Check FastAPI is running on http://127.0.0.1:8000.';
      }
      const detail = (err.error && (err.error.detail ?? err.error.message)) ?? null;
      const detailText = typeof detail === 'string' ? detail : null;
      return detailText ? `HTTP ${err.status}: ${detailText}` : `HTTP ${err.status}: ${err.statusText}`;
    }
    return 'Unknown error.';
  }

  refresh() {
    this.loading.set(true);
    this.api
      .listUsers()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (u) => this.users.set(u),
        error: (err) =>
          this.snack.open(`Failed to load users. ${this.formatHttpError(err)}`, 'Dismiss', {
            duration: 6000
          })
      });
  }

  create() {
    if (this.userId.invalid || this.displayName.invalid) return;
    const user_id = this.userId.value.trim();
    const display_name = this.displayName.value.trim();
    if (!user_id || !display_name) return;

    this.loading.set(true);
    this.api
      .createUser(user_id, display_name)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.snack.open('User created', 'OK', { duration: 2000 });
          this.userId.setValue('');
          this.displayName.setValue('');
          this.refresh();
        },
        error: (err) =>
          this.snack.open(`Failed to create user. ${this.formatHttpError(err)}`, 'Dismiss', {
            duration: 6000
          })
      });
  }

  viewStats(userId: string) {
    this.router.navigate(['/stats', userId]);
  }

  deleteUser(userId: string, displayName: string) {
    if (!confirm(`Are you sure you want to delete user "${displayName}" (${userId})? This action cannot be undone.`)) {
      return;
    }

    this.loading.set(true);
    this.api
      .deleteUser(userId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: () => {
          this.snack.open(`User "${displayName}" deleted successfully`, 'OK', { duration: 2000 });
          this.refresh();
        },
        error: (err) =>
          this.snack.open(`Failed to delete user. ${this.formatHttpError(err)}`, 'Dismiss', {
            duration: 6000
          })
      });
  }
}

