import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ViewChild, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';

import { ApiClientService, ScanAttendanceResponse, ScanDailyAttendanceResponse, SessionResponse } from '../../core/api/api-client.service';
import { WebcamCaptureComponent } from '../../shared/webcam/webcam-capture.component';

@Component({
  selector: 'app-attendance-page',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSnackBarModule,
    MatListModule,
    MatProgressSpinnerModule,
    WebcamCaptureComponent
  ],
  templateUrl: './attendance.page.html',
  styleUrl: './attendance.page.scss'
})
export class AttendancePage {
  private readonly api = inject(ApiClientService);
  private readonly snack = inject(MatSnackBar);

  protected readonly Date = Date; // For use in template

  @ViewChild(WebcamCaptureComponent)
  private webcam?: WebcamCaptureComponent;

  protected readonly sessionName = new FormControl('Session', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(128)]
  });

  protected readonly session = signal<SessionResponse | null>(null);
  protected readonly busy = signal(false);
  protected readonly scans = signal<ScanAttendanceResponse[]>([]);
  protected readonly dailyScans = signal<ScanDailyAttendanceResponse[]>([]);
  protected readonly useDateBased = signal(true); // Default to date-based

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

  startSession() {
    if (this.sessionName.invalid) return;
    this.busy.set(true);
    this.api
      .startSession(this.sessionName.value.trim())
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (s) => {
          this.session.set(s);
          this.scans.set([]);
          this.snack.open('Session started', 'OK', { duration: 2000 });
        },
        error: (err) =>
          this.snack.open(`Failed to start session. ${this.formatHttpError(err)}`, 'Dismiss', {
            duration: 6000
          })
      });
  }

  endSession() {
    const session = this.session();
    if (!session) return;
    this.busy.set(true);
    this.api
      .endSession(session.session_id)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          this.session.set(null);
          this.snack.open('Session ended', 'OK', { duration: 2000 });
        },
        error: (err) =>
          this.snack.open(`Failed to end session. ${this.formatHttpError(err)}`, 'Dismiss', {
            duration: 6000
          })
      });
  }

  async scan() {
    if (this.useDateBased()) {
      return this.scanDaily();
    }

    const session = this.session();
    if (!session) {
      this.snack.open('Start a session first', 'Dismiss', { duration: 2500 });
      return;
    }
    if (!this.webcam) return;

    const capture = await this.webcam.capture();
    if (!capture) {
      this.snack.open('Could not capture image', 'Dismiss', { duration: 2500 });
      return;
    }

    this.busy.set(true);
    this.api
      .scanAttendance(session.session_id, capture.blob)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (r) => {
          this.scans.set([r, ...this.scans()]);
          if (r.matched_user_id) {
            const conf = r.confidence ? ` (${(r.confidence * 100).toFixed(1)}%)` : '';
            const msg = r.attendance_marked
              ? `Marked: ${r.matched_user_id}${conf}`
              : `Seen (cooldown): ${r.matched_user_id}${conf}`;
            this.snack.open(msg, 'OK', { duration: 2500 });
          } else {
            this.snack.open('Unknown face', 'OK', { duration: 2500 });
          }
        },
        error: (err) =>
          this.snack.open(`Scan failed. ${this.formatHttpError(err)}`, 'Dismiss', { duration: 6000 })
      });
  }

  async scanDaily() {
    if (!this.webcam) return;

    const capture = await this.webcam.capture();
    if (!capture) {
      this.snack.open('Could not capture image', 'Dismiss', { duration: 2500 });
      return;
    }

    this.busy.set(true);
    this.api
      .scanDailyAttendance(capture.blob)
      .pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: (r) => {
          this.dailyScans.set([r, ...this.dailyScans()]);
          if (r.matched_user_id) {
            const conf = r.confidence ? ` (${(r.confidence * 100).toFixed(1)}%)` : '';
            const firstScan = r.is_first_scan_today ? ' [First scan today]' : '';
            const msg = r.attendance_marked
              ? `✓ ${r.matched_user_id}${conf}${firstScan}`
              : `Seen (cooldown): ${r.matched_user_id}${conf}`;
            this.snack.open(msg, 'OK', { duration: 3000 });
          } else {
            this.snack.open('Unknown face', 'OK', { duration: 2500 });
          }
        },
        error: (err) =>
          this.snack.open(`Scan failed. ${this.formatHttpError(err)}`, 'Dismiss', { duration: 6000 })
      });
  }
}

