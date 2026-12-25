import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MySqlPlayer, MySqlPlayersService } from '../../core/mysql-players.service';
import { DataGridDirective } from '../../shared/data-grid.directive';

@Component({
  selector: 'app-mysql-players',
  imports: [FormsModule, DataGridDirective],
  template: `
    <header class="page-head">
      <div>
        <p class="eyebrow">Administration</p>
        <h1>MySQL players</h1>
        <p class="note">Read up to 100 records from the RDS players table.</p>
      </div>
    </header>

    <section class="card">
      <form class="request-form" (ngSubmit)="loadPlayers()">
        <label class="field">API bearer token
          <input
            type="password"
            name="apiToken"
            [(ngModel)]="token"
            autocomplete="off"
            required
            placeholder="Enter the Lambda ITEMS_API_TOKEN">
        </label>
        <button class="btn" type="submit" [disabled]="loading() || !token.trim()">
          {{ loading() ? 'Loading…' : 'Check connection and load players' }}
        </button>
      </form>
      <p class="note token-note">The token is kept in memory only and is not saved by this page.</p>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    </section>

    @if (loaded()) {
      <section class="card results">
        <div class="section-head">
          <div>
            <h2>Player records</h2>
            <p class="note">{{ players().length }} player(s) loaded</p>
          </div>
        </div>
        @if (players().length) {
          <div class="table-wrap">
            <table appDataGrid>
              <thead>
                <tr>
                  <th>Name</th><th>Club</th><th>Email</th><th>Phone</th><th>Category</th>
                  <th>Age group</th><th>Skill level</th><th>Playing hand</th><th>Membership</th>
                  <th>Coach</th><th>Membership expiry</th>
                </tr>
              </thead>
              <tbody>
                @for (player of players(); track player.id) {
                  <tr [attr.data-created-at]="player.createdAt" [attr.data-record-id]="player.id">
                    <td>{{ player.name }}</td><td>{{ player.club }}</td><td>{{ player.email }}</td>
                    <td>{{ player.phone }}</td><td>{{ player.category }}</td><td>{{ player.ageGroup }}</td>
                    <td>{{ player.skillLevel }}</td><td>{{ player.playingHand }}</td>
                    <td>{{ player.membership }}</td><td>{{ player.coach }}</td>
                    <td>{{ displayDate(player.membershipExpiresAt) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p class="note">The players table returned no records.</p>
        }
      </section>
    }
  `,
  styles: `
    :host{display:block}.page-head{margin:8px 0 18px}.eyebrow{color:var(--hi);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 5px}h1{margin:0;font-size:30px}.note{color:var(--mute)}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.request-form{display:flex;align-items:end;gap:12px;flex-wrap:wrap}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600;flex:1;min-width:240px}.field input{width:100%;min-width:0}.token-note{font-size:13px;margin:10px 0 0}.error{color:#b42318}.section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}.section-head h2{margin:0}.section-head p{margin:3px 0}.btn{font:600 15px "Source Sans 3",sans-serif;background:var(--court);color:#fff;border:0;border-radius:6px;padding:8px 14px;cursor:pointer}.btn:disabled{opacity:.6;cursor:default}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:1120px}th,td{text-align:left;padding:9px 12px;border-bottom:1px solid var(--line);vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere}th{color:var(--mute);font-size:13px}
    @media(max-width:600px){.section-head{align-items:flex-start;flex-direction:column}.request-form>.btn{width:100%}}
  `,
})
export class MySqlPlayersPage {
  private readonly mysqlPlayers = inject(MySqlPlayersService);
  protected token = '';
  protected readonly loading = signal(false);
  protected readonly loaded = signal(false);
  protected readonly error = signal('');
  protected readonly players = signal<MySqlPlayer[]>([]);

  protected loadPlayers() {
    const token = this.token.trim();
    if (!token) {
      this.error.set('Enter the API bearer token first.');
      return;
    }

    this.loading.set(true);
    this.error.set('');
    this.mysqlPlayers.getPlayers(token).subscribe({
      next: (response) => {
        this.players.set([...(response.players ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)));
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(this.errorMessage(error));
      },
    });
  }

  protected displayDate(value: string | null) {
    return value ? value.slice(0, 10) : '';
  }

  private errorMessage(error: HttpErrorResponse) {
    if (error.status === 0) return 'Could not reach the API. Check the Function URL CORS origins and Authorization header.';
    if (error.status === 401) return 'The bearer token was rejected. Check the Lambda ITEMS_API_TOKEN value.';
    if (error.status === 503) return 'The players endpoint is not configured. Check Lambda environment variables.';
    if (error.status === 500) return 'Could not read the MySQL players table. Check Lambda CloudWatch logs and database settings.';
    return `Request failed (${error.status}): ${error.error?.error || error.message}`;
  }
}
