import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { API_BASE_URL } from '../tokens';

export interface UserResponse {
  user_id: string;
  display_name: string;
  created_at: string;
}

export interface SessionResponse {
  session_id: string;
  name: string;
  started_at: string;
  ended_at: string | null;
}

export interface EnrollUserResponse {
  embedding_id: string;
  user_id: string;
  enrollment_image_s3_key: string;
  created_at: string;
}

export interface ScanAttendanceResponse {
  session_id: string;
  matched_user_id: string | null;
  confidence: number | null;
  snapshot_s3_key: string;
  occurred_at: string;
  attendance_marked: boolean;
}

export interface ScanDailyAttendanceResponse {
  matched_user_id: string | null;
  confidence: number | null;
  snapshot_s3_key: string;
  occurred_at: string;
  attendance_marked: boolean;
  is_first_scan_today: boolean;
}

export interface DailyAttendanceRecord {
  date: string;
  first_scan_at: string;
  last_scan_at: string;
  scan_count: number;
}

export interface UserStatsResponse {
  user_id: string;
  display_name: string;
  total_days_present: number;
  attendance_records: DailyAttendanceRecord[];
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface CurrentUser {
  username: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class ApiClientService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  health() {
    return this.http.get<{ status: string }>(`${this.baseUrl}/health`);
  }

  listUsers() {
    return this.http.get<UserResponse[]>(`${this.baseUrl}/users`);
  }

  createUser(user_id: string, display_name: string) {
    return this.http.post<UserResponse>(`${this.baseUrl}/users`, { user_id, display_name });
  }

  deleteUser(userId: string) {
    return this.http.delete<{ message: string }>(`${this.baseUrl}/users/${encodeURIComponent(userId)}`);
  }

  startSession(name: string) {
    return this.http.post<SessionResponse>(`${this.baseUrl}/sessions`, { name });
  }

  endSession(sessionId: string) {
    return this.http.post<{ session_id: string; ended_at: string }>(
      `${this.baseUrl}/sessions/${encodeURIComponent(sessionId)}/end`,
      {}
    );
  }

  enrollUser(userId: string, image: Blob, filename = 'enrollment.jpg') {
    const form = new FormData();
    form.set('user_id', userId);
    form.set('image', image, filename);
    return this.http.post<EnrollUserResponse>(`${this.baseUrl}/enrollments`, form);
  }

  scanAttendance(sessionId: string, image: Blob, filename = 'scan.jpg') {
    const form = new FormData();
    form.set('session_id', sessionId);
    form.set('image', image, filename);
    return this.http.post<ScanAttendanceResponse>(`${this.baseUrl}/attendance/scan`, form);
  }

  scanDailyAttendance(image: Blob, filename = 'scan.jpg') {
    const form = new FormData();
    form.set('image', image, filename);
    return this.http.post<ScanDailyAttendanceResponse>(`${this.baseUrl}/attendance/scan-daily`, form);
  }

  getUserStats(userId: string) {
    return this.http.get<UserStatsResponse>(`${this.baseUrl}/attendance/stats/${encodeURIComponent(userId)}`);
  }

  login(username: string, password: string) {
    const form = new FormData();
    form.set('username', username);
    form.set('password', password);
    return this.http.post<LoginResponse>(`${this.baseUrl}/auth/login`, form);
  }

  getCurrentUser() {
    return this.http.get<CurrentUser>(`${this.baseUrl}/auth/me`);
  }
}

