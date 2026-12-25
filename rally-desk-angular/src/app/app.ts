import { Component, OnInit, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { Role, Store } from './core/store';
import { ConfirmDialog } from './shared/confirm-dialog';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ConfirmDialog],
  template: `
    @if (auth.user(); as current) {
      <div class="shell">
        <nav id="main-menu" aria-label="Main" [class.mobile-open]="mobileMenuOpen" (click)="closeMobileMenu()">
          <div class="brand">Rally<b>Desk</b></div>
          @if (current.activeRole === 'Player') {
            <a routerLink="/tournaments" routerLinkActive="on">Tournaments</a>
            <a routerLink="/players" routerLinkActive="on">Players</a>
          } @else if (current.activeRole === 'Coach') {
            <div class="menu-parent">Coaching</div>
            <a class="sub-link" routerLink="/ops/coaching/students" routerLinkActive="on">Students</a>
            <a class="sub-link" routerLink="/ops/coaching/batches" routerLinkActive="on">Batches</a>
          } @else if (current.activeRole === 'Organizer') {
            <a routerLink="/tournaments" routerLinkActive="on">Tournaments</a>
            <a routerLink="/players" routerLinkActive="on">Players</a>
          } @else {
            <a routerLink="/dashboard" routerLinkActive="on">Dashboard</a>
            <a routerLink="/tournaments" routerLinkActive="on">Tournaments</a>
            @if (store.isOfficial()) { <a routerLink="/officials" routerLinkActive="on">Officials desk</a> }
            <a routerLink="/players" routerLinkActive="on">Players</a>
            @if (canAccessMemberships(current.activeRole)) {
              <div class="sep">Court memberships</div>
              <a routerLink="/members" routerLinkActive="on">Members</a>
              <a routerLink="/membership-batches" routerLinkActive="on">Court batches</a>
            }
            <div class="sep">Court services</div>
            @for (m of store.enabled(); track m.key) {
              @if (m.key === 'coaching') {
                <div class="menu-parent">{{ m.name }}</div>
                <a class="sub-link" routerLink="/ops/coaching/students" routerLinkActive="on">Students</a>
                <a class="sub-link" routerLink="/ops/coaching/batches" routerLinkActive="on">Batches</a>
              } @else { <a [routerLink]="['/ops', m.key]" routerLinkActive="on">{{ m.name }}</a> }
            }
            @empty { <span class="none">None enabled</span> }
            @if (current.roles.includes('Admin')) {
              <div class="sep">Administration</div>
              <a routerLink="/admin" routerLinkActive="on">Modules and users</a>
              <a routerLink="/admin/dynamodb-items" routerLinkActive="on">DynamoDB items</a>
              <a routerLink="/admin/mysql-players" routerLinkActive="on">MySQL players</a>
            }
          }
        </nav>
        @if (mobileMenuOpen) {
          <button type="button" class="menu-backdrop" aria-label="Close navigation menu" (click)="closeMobileMenu()"></button>
        }
        <main>
          <div class="top">
            <button type="button" class="menu-toggle icon-button" (click)="toggleMobileMenu()" [attr.aria-expanded]="mobileMenuOpen" aria-controls="main-menu" [attr.aria-label]="mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'" [attr.title]="mobileMenuOpen ? 'Close menu' : 'Open menu'">
              @if (mobileMenuOpen) {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
              } @else {
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
              }
            </button>
            <span class="identity">{{ current.displayName }}</span>
            <label class="role-label">Active role
              <select [value]="current.activeRole" (change)="switchRole($any($event.target).value)">
                @for (role of current.roles; track role) { <option [value]="role">{{ role }}</option> }
              </select>
            </label>
            <button type="button" class="logout icon-button" (click)="logout()" aria-label="Sign out" title="Sign out">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg>
            </button>
          </div>
          <router-outlet />
        </main>
      </div>
    } @else { <router-outlet /> }
    <app-confirm-dialog />
  `,
  styles: `
    .shell{display:grid;grid-template-columns:230px 1fr;min-height:100vh}nav{background:var(--court2);padding:20px 14px;display:flex;flex-direction:column;gap:4px}.brand{font:700 26px "Barlow Semi Condensed",sans-serif;color:#e8f4f2;padding:0 10px 14px}.brand b{color:var(--hi)}nav a{padding:9px 12px;border-radius:6px;font-weight:600;color:#cfe3e0;text-decoration:none}nav a:hover{background:rgba(255,255,255,.08)}nav a.on{background:var(--hi);color:#14262b}.menu-parent{padding:9px 12px 4px;font-weight:700;color:#e8f4f2}.sub-link{padding-left:24px!important;font-size:14px}.sep{font-size:13px;color:#8fb3b0;padding:14px 12px 4px}.none{font-size:14px;color:#8fb3b0;padding:0 12px}main{padding:24px 28px;min-width:0}.top{display:flex;justify-content:flex-end;align-items:center;gap:12px;margin-bottom:14px}.identity{font-weight:700;text-transform: capitalize;}.role-label{display:flex;align-items:center;gap:7px;color:var(--mute);font-size:13px}.icon-button{width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);border-radius:6px;background:var(--surf);padding:8px;cursor:pointer;color:var(--ink,#21363a)}.icon-button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.menu-toggle{display:none}.menu-backdrop{display:none}@media(max-width:900px){.shell{display:block;min-height:100vh}nav{position:fixed;z-index:1001;inset:0 auto 0 0;width:min(280px,82vw);height:100dvh;box-sizing:border-box;overflow-y:auto;transform:translateX(-105%);transition:transform .22s ease;box-shadow:0 0 0 transparent;padding:18px 14px;gap:4px}nav.mobile-open{transform:translateX(0);box-shadow:8px 0 28px rgba(0,0,0,.25)}.menu-backdrop{display:block;position:fixed;z-index:1000;inset:0;width:100%;height:100%;border:0;background:rgba(9,20,23,.55)}.brand{padding-bottom:12px}.sep{display:block}main{padding:16px;position:relative;z-index:0}.top{justify-content:flex-start;flex-wrap:wrap}.menu-toggle{display:inline-flex;align-items:center;min-height:38px}.identity{margin-right:auto}}
  `,
})
export class App implements OnInit {
  protected mobileMenuOpen = false;
  protected readonly store = inject(Store);
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected canAccessMemberships(role: Role) { return ['Admin', 'Organizer', 'Manager', 'Receptionist'].includes(role); }

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (user) this.store.role.set(user.activeRole);
    });
  }

  ngOnInit() {
    this.auth.restore().subscribe();
  }

  protected toggleMobileMenu() { this.mobileMenuOpen = !this.mobileMenuOpen; }

  protected closeMobileMenu() { this.mobileMenuOpen = false; }

  protected switchRole(role: Role) {
    this.auth.switchRole(role).subscribe({ next: (session) => {
      this.store.role.set(session.user.activeRole);
      if (session.user.activeRole === 'Coach') this.router.navigate(['/ops/coaching/students']);
      else if (session.user.activeRole === 'Organizer') this.router.navigate(['/tournaments']);
      else if (session.user.activeRole === 'Player') this.router.navigate(['/tournaments']);
    } });
  }

  protected logout() {
    this.auth.logout();
    this.store.role.set('Player');
    this.router.navigateByUrl('/login');
  }
}
