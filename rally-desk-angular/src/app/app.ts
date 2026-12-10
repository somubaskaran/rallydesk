import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Role, Store } from './core/store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <nav aria-label="Main">
        <div class="brand">Rally<b>Desk</b></div>
        <a routerLink="/dashboard" routerLinkActive="on">Dashboard</a>
        <a routerLink="/tournaments" routerLinkActive="on">Tournaments</a>
        @if (store.isOfficial()) { <a routerLink="/officials" routerLinkActive="on">Officials desk</a> }
        <a routerLink="/players" routerLinkActive="on">Players</a>
        <div class="sep">Court services</div>
        @for (m of store.enabled(); track m.key) {
          <a [routerLink]="['/ops', m.key]" routerLinkActive="on">{{ m.name }}</a>
        } @empty {
          <span class="none">None enabled</span>
        }
        <div class="sep">Administration</div>
        <a routerLink="/admin" routerLinkActive="on">Modules and roles</a>
      </nav>
      <main>
        <div class="top">
          <label class="note">Signed in as
            <select (change)="store.role.set($any($event.target).value)">
              @for (r of store.roles; track r) { <option [selected]="r === store.role()">{{ r }}</option> }
            </select>
          </label>
        </div>
        <router-outlet />
      </main>
    </div>
  `,
  styles: `
    .shell{display:grid;grid-template-columns:230px 1fr;min-height:100vh}
    nav{background:var(--court2);padding:20px 14px;display:flex;flex-direction:column;gap:4px}
    .brand{font:700 26px "Barlow Semi Condensed",sans-serif;color:#e8f4f2;padding:0 10px 14px}
    .brand b{color:var(--hi)}
    nav a{padding:9px 12px;border-radius:6px;font-weight:600;color:#cfe3e0;text-decoration:none}
    nav a:hover{background:rgba(255,255,255,.08)}
    nav a.on{background:var(--hi);color:#14262b}
    .sep{font-size:13px;color:#8fb3b0;padding:14px 12px 4px}
    .none{font-size:14px;color:#8fb3b0;padding:0 12px}
    main{padding:24px 28px;min-width:0}
    .top{display:flex;justify-content:flex-end;margin-bottom:14px}
    @media (max-width:760px){.shell{grid-template-columns:1fr}nav{flex-direction:row;flex-wrap:wrap}.brand,.sep{display:none}main{padding:16px}}
  `,
})
export class App {
  protected readonly store = inject(Store);
}
