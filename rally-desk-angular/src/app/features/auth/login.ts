import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="auth-page"><div class="auth-card">
      <a class="brand" routerLink="/login">Rally<b>Desk</b></a>
      @if (needsSetup() === null) { <p class="note">Checking account setup…</p> }
      @else if (needsSetup()) {
        <h1>Set up your Admin account</h1><p class="note">Create the first account. You can add other users and assign roles after signing in.</p>
        <form (ngSubmit)="createAdmin()"><label>Display name<input name="displayName" [(ngModel)]="displayName" required maxlength="120" autocomplete="name"></label>
          <label>Email<input name="email" [(ngModel)]="email" type="email" required autocomplete="email"></label>
          <label>Password<input name="password" [(ngModel)]="password" type="password" required minlength="12" autocomplete="new-password"></label>
          <button class="btn" [disabled]="busy()">{{ busy() ? 'Creating account…' : 'Create Admin account' }}</button></form>
      } @else {
        <h1>Sign in</h1><p class="note">Use the email and password provided by your Admin.</p>
        <form (ngSubmit)="signIn()"><label>Email<input name="email" [(ngModel)]="email" type="email" required autocomplete="username"></label>
          <label>Password<input name="password" [(ngModel)]="password" type="password" required autocomplete="current-password"></label>
          <button class="btn" [disabled]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</button></form>
      }
      @if (error()) { <p class="error">{{ error() }}</p> }
    </div></main>
  `,
  styles: `:host{display:block;min-height:100vh;background:#edf2f0}.auth-page{min-height:100vh;display:grid;place-items:center;padding:20px}.auth-card{width:min(100%,440px);background:#fff;padding:30px;border:1px solid #dce5e1;border-radius:14px;box-shadow:0 18px 48px #15362a16}.brand{font-size:26px;font-weight:800;color:#1a3833;text-decoration:none}.brand b{color:#18a47e}.auth-card h1{font-size:24px;margin:26px 0 4px}.note{color:#687a75;line-height:1.5}.auth-card form{display:grid;gap:14px;margin-top:20px}.auth-card label{display:grid;gap:6px;font-size:13px;font-weight:700}.auth-card input{width:100%;box-sizing:border-box}.auth-card button{width:100%;margin-top:4px}.error{color:#b42318;font-size:14px}`,
})
export class Login implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly needsSetup = signal<boolean | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected displayName = '';
  protected email = '';
  protected password = '';

  ngOnInit() {
    this.auth.bootstrapStatus().subscribe({ next: (result) => this.needsSetup.set(result.needsSetup), error: () => this.error.set('Cannot connect to the API.') });
  }

  protected async createAdmin() {
    if (!(await this.confirmation.confirm('Create the initial Admin account?'))) return;
    this.busy.set(true); this.error.set('');
    this.auth.bootstrapAdmin(this.displayName, this.email, this.password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  protected signIn() {
    this.busy.set(true); this.error.set('');
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  private message(error: any) {
    const message = error.error?.message;
    return Array.isArray(message) ? message.join(' ') : message || 'Sign in failed.';
  }
}
