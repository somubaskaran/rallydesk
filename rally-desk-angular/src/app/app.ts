import { Component, OnInit, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { Role, Store } from './core/store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (auth.user(); as current) {
      <div class="shell">
        <nav aria-label="Main">
          <div class="brand">Rally<b>Desk</b></div>
          @if (current.activeRole === 'Coach') {
            <div class="menu-parent">Coaching</div>
            <a class="sub-link" routerLink="/ops/coaching/students" routerLinkActive="on">Students</a>
            <a class="sub-link" routerLink="/ops/coaching/batches" routerLinkActive="on">Batches</a>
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
            @if (current.roles.includes('Admin') || current.roles.includes('Organizer')) {
              <div class="sep">Administration</div>
              <a routerLink="/admin" routerLinkActive="on">Modules and users</a>
            }
          }
        </nav>
        <main>
          <div class="top"><span class="identity">{{ current.displayName }}</span>
            <label class="role-label">Active role
              <select [value]="current.activeRole" (change)="switchRole($any($event.target).value)">
                @for (role of current.roles; track role) { <option [value]="role">{{ role }}</option> }
              </select>
            </label>
            <button type="button" class="logout" (click)="logout()">Sign out</button>
          </div>
          <router-outlet />
        </main>
      </div>
    } @else { <router-outlet /> }
  `,
  styles: `
    .shell{display:grid;grid-template-columns:230px 1fr;min-height:100vh}nav{background:var(--court2);padding:20px 14px;display:flex;flex-direction:column;gap:4px}.brand{font:700 26px "Barlow Semi Condensed",sans-serif;color:#e8f4f2;padding:0 10px 14px}.brand b{color:var(--hi)}nav a{padding:9px 12px;border-radius:6px;font-weight:600;color:#cfe3e0;text-decoration:none}nav a:hover{background:rgba(255,255,255,.08)}nav a.on{background:var(--hi);color:#14262b}.menu-parent{padding:9px 12px 4px;font-weight:700;color:#e8f4f2}.sub-link{padding-left:24px!important;font-size:14px}.sep{font-size:13px;color:#8fb3b0;padding:14px 12px 4px}.none{font-size:14px;color:#8fb3b0;padding:0 12px}main{padding:24px 28px;min-width:0}.top{display:flex;justify-content:flex-end;align-items:center;gap:12px;margin-bottom:14px}.identity{font-weight:700}.role-label{display:flex;align-items:center;gap:7px;color:var(--mute);font-size:13px}.logout{border:1px solid var(--line);border-radius:6px;background:var(--surf);padding:7px 10px;cursor:pointer}@media(max-width:760px){.shell{grid-template-columns:1fr}nav{flex-direction:row;flex-wrap:wrap}.brand,.sep{display:none}main{padding:16px}.top{flex-wrap:wrap}}
  `,
})
export class App implements OnInit {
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

  protected switchRole(role: Role) {
    this.auth.switchRole(role).subscribe({ next: (session) => {
      this.store.role.set(session.user.activeRole);
      if (session.user.activeRole === 'Coach') this.router.navigate(['/ops/coaching/students']);
    } });
  }

  protected logout() {
    this.auth.logout();
    this.store.role.set('Player');
    this.router.navigateByUrl('/login');
  }
}
