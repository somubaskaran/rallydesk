import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '../../core/store';
import { PlayersService } from '../../core/players.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  template: `
    <div class="heading"><div><p class="eyebrow">VENUE OVERVIEW</p><h2>Good day, {{ greeting() }}</h2><p class="note">Your tournament and club activity at a glance.</p></div><a class="btn" routerLink="/tournaments/new">+ New tournament</a></div>
    <div class="stats">
      <a class="stat" routerLink="/players"><span>Registered players</span><strong>{{ players.rows().length }}</strong><small>View player directory →</small></a>
      <a class="stat" routerLink="/tournament"><span>Matches played</span><strong>{{ store.stats().played }}</strong><small>{{ store.stats().left }} matches remaining →</small></a>
      <a class="stat" routerLink="/tournaments"><span>Current champion</span><strong class="champion">{{ store.champion() || '—' }}</strong><small>{{ store.rounds().length ? 'Tournament draw' : 'Generate a draw to begin' }} →</small></a>
      <a class="stat" routerLink="/admin"><span>Enabled services</span><strong>{{ store.enabled().length }}</strong><small>Configure venue modules →</small></a>
    </div>
    <div class="grid">
      <section class="card"><div class="section-head"><div><h3>Tournament desk</h3><p class="note">Continue where you left off</p></div><a routerLink="/tournaments">All tournaments →</a></div>
        <div class="action"><span class="icon">🏆</span><div><b>Tournament events</b><small>Create an event, review registrations and manage draws.</small></div><a class="btn alt" routerLink="/tournaments">Open</a></div>
        <div class="action"><span class="icon">🏸</span><div><b>Event draws and results</b><small>Open a tournament event to manage its draw or submit a result.</small></div><a class="btn alt" routerLink="/tournaments">Open</a></div>
        <div class="action"><span class="icon">👥</span><div><b>Player directory</b><small>Review registered players and add new entries.</small></div><a class="btn alt" routerLink="/players">Open</a></div>
      </section>
      <section class="card"><div class="section-head"><div><h3>Court services</h3><p class="note">Turn on the services your venue uses</p></div><a routerLink="/admin">Manage →</a></div>
        @for (m of store.modules(); track m.key) { <div class="service"><span class="dot" [class.active]="m.on"></span><div><b>{{ m.name }}</b><small>{{ m.on ? 'Available in the navigation' : 'Not enabled' }}</small></div>@if (m.on) { <a [routerLink]="['/ops', m.key]">Open →</a> }</div> }
        @if (!store.modules().length) { <p class="note">No services configured.</p> }
      </section>
    </div>
    <p class="footnote">RallyDesk demo workspace · Changes are saved in this browser.</p>
  `,
  styles: `
    .heading{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:22px}.eyebrow{font-size:11px;letter-spacing:1.5px;color:var(--hi);font-weight:800;margin:0 0 5px}.heading h2{margin:0 0 5px}.heading .note{margin:0}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin:18px 0}.stat{display:flex;flex-direction:column;gap:8px;text-decoration:none;color:inherit;background:white;border:1px solid #e1e9e7;border-radius:10px;padding:18px;box-shadow:0 3px 12px #18352c08}.stat>span{font-size:13px;color:#627571}.stat strong{font-size:28px;color:#183c36}.stat .champion{font-size:20px}.stat small{color:#697c78}.grid{display:grid;grid-template-columns:1.1fr .9fr;gap:16px}.card{background:white;border:1px solid #e1e9e7;border-radius:10px;padding:20px}.section-head{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px}.section-head h3{margin:0 0 4px}.section-head .note{margin:0}.section-head>a,.service>a{color:#18766b;font-size:13px;font-weight:700;text-decoration:none}.action,.service{display:flex;align-items:center;gap:12px;border-top:1px solid #edf1f0;padding:14px 0}.action>div,.service>div{display:flex;flex:1;flex-direction:column;gap:4px}.action small,.service small{color:#758580;font-size:12px}.action .btn{white-space:nowrap}.icon{font-size:21px;width:34px}.dot{width:9px;height:9px;border-radius:50%;background:#bec9c5}.dot.active{background:#39a77a}.footnote{font-size:12px;color:#82908c;margin-top:18px}@media(max-width:900px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.grid{grid-template-columns:1fr}}@media(max-width:540px){.heading{align-items:flex-start;flex-direction:column}.stats{gap:8px}.stat{padding:13px}.action{flex-wrap:wrap}.action>div{min-width:150px}}
  `,
})
export class Dashboard implements OnInit {
  protected readonly store = inject(Store);
  protected readonly players = inject(PlayersService);
  protected readonly greeting = computed(() => this.store.role());
  ngOnInit() { this.players.load(); }
}
