import { Injectable, signal } from '@angular/core';

export interface ConfirmationRequest {
  title: string;
  message: string;
  confirmLabel: string;
  resolve: (confirmed: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  readonly request = signal<ConfirmationRequest | null>(null);

  confirm(message: string, title = 'Confirm action', confirmLabel = 'Confirm'): Promise<boolean> {
    if (this.request()) return Promise.resolve(false);
    return new Promise((resolve) => this.request.set({ title, message, confirmLabel, resolve }));
  }

  resolve(confirmed: boolean) {
    const request = this.request();
    if (!request) return;
    this.request.set(null);
    request.resolve(confirmed);
  }
}
