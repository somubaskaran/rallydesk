import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PlayerRecord, PlayersService } from '../../core/players.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { Store } from '../../core/store';

@Component({
  selector: 'app-players',
  imports: [FormsModule, RouterLink, DataGridDirective],
  template: `
    <header class="page-head">
      <div><p class="eyebrow">Player directory</p><h1>Players</h1><p class="note">Showing {{ filteredPlayers().length }} of {{ players.rows().length }} players.</p></div>
      <div class="toolbar">
        <label class="field">Player name<input name="nameFilter" type="search" [ngModel]="nameFilter()" (ngModelChange)="nameFilter.set($event)" placeholder="Filter by name"></label>
        <label class="field">Player email<input name="emailFilter" type="search" [ngModel]="emailFilter()" (ngModelChange)="emailFilter.set($event)" placeholder="Filter by email"></label>
        <label class="field">Player phone<input name="phoneFilter" type="search" [ngModel]="phoneFilter()" (ngModelChange)="phoneFilter.set($event)" placeholder="Filter by phone"></label>
        @if (store.role() !== 'Player') { <a class="btn add-player" routerLink="/players/new">Add new player</a> }
      </div>
    </header>
    @if (error()) { <p class="err">{{ error() }}</p> }
    @if (players.error()) { <p class="err">{{ players.error() }}</p> }
    <div class="scroll"><table appDataGrid>
      <thead><tr><th>Name</th><th>Club</th><th>Email</th><th>Phone</th><th>Actions</th></tr></thead>
      <tbody>
        @for (player of filteredPlayers(); track player.id) {
          <tr [attr.data-created-at]="player.createdAt" [attr.data-record-id]="player.id"><td>{{ player.name }}</td><td>{{ player.club || '-' }}</td><td>{{ player.email || '-' }}</td><td>{{ player.phone || '-' }}</td>
            <td class="actions">
              <button type="button" class="icon-action" (click)="view(player)" aria-label="View player {{ player.name }}" title="View player"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button>
              @if (store.role() !== 'Player') {
                <button type="button" class="icon-action" [disabled]="busy()" (click)="edit(player)" aria-label="Edit player {{ player.name }}" title="Edit player"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="m16.5 3.5 4 4L8 20l-5 1 1-5Z"/></svg></button>
                <button type="button" class="icon-action delete-action" [disabled]="busy()" (click)="delete(player)" aria-label="Delete player {{ player.name }}" title="Delete player"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>
              }
            </td>
          </tr>
        } @empty {
          <tr><td colspan="5">{{ players.rows().length ? 'No players match these filters.' : 'No players found in the database yet.' }}</td></tr>
        }
      </tbody>
    </table></div>
  `,
  styles: `
    .page-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin:8px 0 20px}
    .eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}
    h1{font-size:30px;margin:0}.note{color:var(--mute);margin:5px 0}
    .toolbar{display:grid;grid-template-columns:repeat(3,minmax(130px,1fr)) auto;align-items:end;gap:10px}
    .field{display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:650}
    .field input{width:100%;min-width:0;box-sizing:border-box}
    .add-player{white-space:nowrap;text-decoration:none}
    .scroll{overflow:auto}table{min-width:760px}
    .badge{display:inline-block;padding:3px 9px;border-radius:12px;border:1px solid var(--line);font-size:12px}.badge.open{background:var(--win)}
    .actions{display:flex;gap:7px;white-space:nowrap}
    .icon-action{width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);border-radius:6px;background:var(--surf);color:var(--court);cursor:pointer}
    .icon-action svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .icon-action:hover:not(:disabled){background:var(--win)}.icon-action:focus-visible{outline:2px solid var(--court);outline-offset:2px}
    .icon-action:disabled{opacity:.55;cursor:not-allowed}.delete-action{color:#a61b1b}.delete-action:hover:not(:disabled){background:#fff0f0}
    .err{color:#b42318}
    @media(max-width:1100px){.page-head{flex-direction:column}.toolbar{width:100%;grid-template-columns:repeat(3,minmax(0,1fr)) auto}}
    @media(max-width:700px){.toolbar{grid-template-columns:1fr 1fr}.add-player{grid-column:1/-1;justify-self:start}}
  `,
})
export class Players implements OnInit {
  protected readonly store = inject(Store);
  protected readonly players = inject(PlayersService);
  private readonly router = inject(Router);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly nameFilter = signal('');
  protected readonly emailFilter = signal('');
  protected readonly phoneFilter = signal('');
  protected readonly filteredPlayers = computed(() => {
    const name = this.nameFilter().trim().toLowerCase();
    const email = this.emailFilter().trim().toLowerCase();
    const phone = this.phoneFilter().trim().toLowerCase();
    return this.players.rows().filter((player) =>
      (!name || player.name.toLowerCase().includes(name))
      && (!email || (player.email ?? '').toLowerCase().includes(email))
      && (!phone || (player.phone ?? '').toLowerCase().includes(phone)));
  });

  ngOnInit() { this.players.load(); }

  protected view(player: PlayerRecord) {
    this.router.navigate(['/players', player.id]);
  }

  protected edit(player: PlayerRecord) {
    this.router.navigate(['/players', player.id, 'edit']);
  }

  protected async delete(player: PlayerRecord) {
    if (!(await this.confirmation.confirm(`Delete ${player.name}? This cannot be undone.`))) return;
    this.error.set('');
    this.busy.set(true);
    this.players.remove(player.id).subscribe({
      next: () => { this.busy.set(false); this.players.load(); },
      error: (error) => { this.busy.set(false); this.error.set(this.errorMessage(error)); },
    });
  }

  private errorMessage(error: any) {
    const message = error.error?.message;
    return Array.isArray(message) ? message.join(' ') : message || 'Could not delete this player.';
  }
}
