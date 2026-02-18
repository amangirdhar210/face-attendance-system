import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  signal
} from '@angular/core';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';

export interface CapturedImage {
  blob: Blob;
  previewUrl: string;
}

@Component({
  selector: 'app-webcam-capture',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule],
  templateUrl: './webcam-capture.component.html',
  styleUrl: './webcam-capture.component.scss'
})
export class WebcamCaptureComponent implements AfterViewInit, OnDestroy {
  @ViewChild('video', { static: true })
  private readonly videoRef!: ElementRef<HTMLVideoElement>;

  protected readonly isStreaming = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly captured = signal<CapturedImage | null>(null);

  protected readonly hasCapture = computed(() => this.captured() !== null);

  private stream: MediaStream | null = null;

  async ngAfterViewInit() {
    await this.start();
  }

  ngOnDestroy() {
    this.stop();
    const c = this.captured();
    if (c) URL.revokeObjectURL(c.previewUrl);
  }

  async start() {
    this.error.set(null);
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      const video = this.videoRef.nativeElement;
      video.srcObject = this.stream;
      await video.play();
      this.isStreaming.set(true);
    } catch (e) {
      this.error.set('Failed to access webcam. Please allow camera permissions.');
      this.isStreaming.set(false);
    }
  }

  stop() {
    this.isStreaming.set(false);
    if (this.stream) {
      for (const t of this.stream.getTracks()) t.stop();
    }
    this.stream = null;
  }

  async capture(): Promise<CapturedImage | null> {
    if (!this.isStreaming()) return null;
    const video = this.videoRef.nativeElement;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
    );
    if (!blob) return null;

    const prev = this.captured();
    if (prev) URL.revokeObjectURL(prev.previewUrl);

    const previewUrl = URL.createObjectURL(blob);
    const result = { blob, previewUrl };
    this.captured.set(result);
    return result;
  }

  clearCapture() {
    const prev = this.captured();
    if (prev) URL.revokeObjectURL(prev.previewUrl);
    this.captured.set(null);
  }
}

