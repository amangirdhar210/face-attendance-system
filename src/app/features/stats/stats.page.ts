import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { ApiClientService, UserResponse, UserStatsResponse } from '../../core/api/api-client.service';

@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatFormFieldModule
  ],
  templateUrl: './stats.page.html',
  styleUrl: './stats.page.scss'
})
export class StatsPage implements OnInit {
  private readonly api = inject(ApiClientService);

  protected readonly users = signal<UserResponse[]>([]);
  protected readonly selectedUser = signal<string | null>(null);
  protected readonly stats = signal<UserStatsResponse | null>(null);
  protected readonly loading = signal(false);

  readonly displayedColumns = ['date', 'first_scan', 'last_scan', 'scan_count'];

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
    this.api.listUsers().subscribe({
      next: (users) => {
        this.users.set(users);
        if (users.length > 0) {
          this.selectUser(users[0].user_id);
        }
      }
    });
  }

  selectUser(userId: string) {
    this.selectedUser.set(userId);
    this.loadStats(userId);
  }

  loadStats(userId: string) {
    this.loading.set(true);
    this.api.getUserStats(userId).subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }
}
