import { AfterViewChecked, Component, ElementRef, HostListener, ViewChild, inject } from '@angular/core';
import { ConfirmDialogService, ConfirmationRequest } from './confirm-dialog.service';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (dialog.request(); as request) {
      <div class="backdrop" (click)="cancel()">
        <section class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message" (click)="$event.stopPropagation()">
          <div class="icon" aria-hidden="true">?</div>
          <h2 id="confirm-title">{{ request.title }}</h2>
          <p id="confirm-message">{{ request.message }}</p>
          <div class="actions">
            <button #cancelButton type="button" class="cancel" (click)="cancel()">Cancel</button>
            <button type="button" class="confirm" (click)="accept()">{{ request.confirmLabel }}</button>
          </div>
        </section>
      </div>
    }
  `,
  styles: `
    .backdrop{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:20px;background:rgba(9,24,27,.62);backdrop-filter:blur(3px)}
    .dialog{width:min(100%,440px);box-sizing:border-box;padding:26px;background:var(--surf);color:var(--ink);border:1px solid var(--line);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.3);animation:appear .16s ease-out}
    .icon{width:38px;height:38px;display:grid;place-items:center;margin-bottom:16px;border-radius:50%;background:var(--hi);color:var(--court2);font-size:22px;font-weight:800}
    h2{margin:0 0 8px;font-size:21px}
    p{margin:0;color:var(--mute);line-height:1.55}
    .actions{display:flex;justify-content:flex-end;gap:10px;margin-top:24px}
    button{min-width:94px;padding:9px 16px;border:1px solid var(--line);border-radius:7px;font:inherit;font-weight:700;cursor:pointer}
    button:focus-visible{outline:3px solid var(--hi);outline-offset:2px}
    .cancel{background:var(--surf);color:var(--ink)}
    .confirm{border-color:var(--court);background:var(--court);color:#fff}
    @keyframes appear{from{opacity:0;transform:translateY(6px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
    @media(prefers-reduced-motion:reduce){.dialog{animation:none}}
  `,
})
export class ConfirmDialog implements AfterViewChecked {
  protected readonly dialog = inject(ConfirmDialogService);
  @ViewChild('cancelButton') private cancelButton?: ElementRef<HTMLButtonElement>;
  private focusedRequest: ConfirmationRequest | null = null;

  ngAfterViewChecked() {
    const request = this.dialog.request();
    if (request && request !== this.focusedRequest) {
      this.focusedRequest = request;
      this.cancelButton?.nativeElement.focus();
    } else if (!request) {
      this.focusedRequest = null;
    }
  }

  @HostListener('document:keydown.escape')
  protected cancelOnEscape() { this.cancel(); }

  protected cancel() { this.dialog.resolve(false); }
  protected accept() { this.dialog.resolve(true); }
}
