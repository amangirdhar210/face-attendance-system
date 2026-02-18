import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ViewChild, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';

import { ApiClientService, EnrollUserResponse, UserResponse } from '../../core/api/api-client.service';
import { WebcamCaptureComponent } from '../../shared/webcam/webcam-capture.component';

@Component({
  selector: 'app-enrollment-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    WebcamCaptureComponent
  ],
  templateUrl: './enrollment.page.html',
  styleUrl: './enrollment.page.scss'
})
export class EnrollmentPage {
  private readonly api = inject(ApiClientService);
  private readonly snack = inject(MatSnackBar);

  @ViewChild(WebcamCaptureComponent)
  private webcam?: WebcamCaptureComponent;

  protected readonly users = signal<UserResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly result = signal<EnrollUserResponse | null>(null);

  protected readonly userId = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required]
  });

  constructor() {
    this.refreshUsers();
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

  refreshUsers() {
    this.api.listUsers().subscribe({
      next: (u) => this.users.set(u),
      error: (err) =>
        this.snack.open(`Failed to load users. ${this.formatHttpError(err)}`, 'Dismiss', {
          duration: 6000
        })
    });
  }

  async enroll() {
    this.result.set(null);
    if (this.userId.invalid) return;
    if (!this.webcam) return;

    const capture = await this.webcam.capture();
    if (!capture) {
      this.snack.open('Please capture an image first', 'Dismiss', { duration: 2500 });
      return;
    }

    const userId = this.userId.value;
    this.loading.set(true);
    this.api
      .enrollUser(userId, capture.blob)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (r) => {
          this.result.set(r);
          this.snack.open('Enrollment successful', 'OK', { duration: 2500 });
        },
        error: (err) => {
          const detail = (err as any)?.error?.detail;
          if ((err as any)?.status === 409 && detail?.existing_user_id) {
            this.snack.open(
              `Duplicate face: already registered as ${detail.existing_user_id}`,
              'Dismiss',
              { duration: 5000 }
            );
            return;
          }
          this.snack.open(`Enrollment failed. ${this.formatHttpError(err)}`, 'Dismiss', {
            duration: 6000
          });
        }
      });
  }
}

