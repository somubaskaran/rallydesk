import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PlayerRecord, PlayerTournamentHistoryRecord, PlayersService } from '../../core/players.service';
import { Store } from '../../core/store';

@Component({
  selector: 'app-player-detail',
  imports: [DatePipe, RouterLink],
  template: `
    <a class="back" routerLink="/players">← Back to players</a>
    <header class="page-head">
      <div><p class="eyebrow">Player directory</p><h1>Player information</h1></div>
      @if (player(); as record) {
        @if (store.role() !== 'Player') { <a class="btn" [routerLink]="['/players', record.id, 'edit']">Edit player</a> }
      }
    </header>
    @if (loading()) {
      <p class="note">Loading player…</p>
    } @else if (error()) {
      <p class="err">{{ error() }}</p>
    } @else if (player(); as record) {
      <section class="card">
        <div class="profile-heading">
          @if (record.profilePhoto) { <img class="profile-photo" [src]="record.profilePhoto" alt="{{ record.name }} profile photo"> }
          @else { <div class="profile-photo placeholder" aria-hidden="true">{{ record.name.slice(0, 1) }}</div> }
          <h2>{{ record.name }}</h2>
        </div>
        <dl class="details">
          <div><dt>Name</dt><dd>{{ record.name }}</dd></div>
          <div><dt>Club</dt><dd>{{ record.club || '—' }}</dd></div>
          <div><dt>Email</dt><dd>{{ record.email || '—' }}</dd></div>
          <div><dt>Phone</dt><dd>{{ record.phone || '—' }}</dd></div>
          <div><dt>Category</dt><dd>{{ record.category || '—' }}</dd></div>
          <div><dt>Age group</dt><dd>{{ record.ageGroup || '—' }}</dd></div>
          <div><dt>Skill level</dt><dd>{{ record.skillLevel || '—' }}</dd></div>
          <div><dt>Playing hand</dt><dd>{{ record.playingHand || '—' }}</dd></div>
          <div><dt>Membership</dt><dd>{{ record.membership || '—' }}</dd></div>
          <div><dt>Membership expiry</dt><dd>{{ record.membershipExpiresAt || '—' }}</dd></div>
          <div><dt>Coach</dt><dd>{{ record.coach || '—' }}</dd></div>
        </dl>
      </section>
      <section class="card history">
        <div class="section-head"><div><h2>Tournament history</h2><p class="note">Events this player has been registered for, including withdrawn entries.</p></div><span class="count">{{ history().length }} entries</span></div>
        @if (historyLoading()) {
          <p class="note">Loading tournament history…</p>
        } @else if (historyError()) {
          <p class="err">{{ historyError() }}</p>
        } @else if (history().length) {
          <div class="scroll"><table>
            <thead><tr><th>Tournament</th><th>Event</th><th>Dates</th><th>Venue</th><th>Partner</th><th>Status</th><th>Payment</th><th>Seed</th><th>Registered</th></tr></thead>
            <tbody>
              @for (entry of history(); track entry.registrationId) {
                <tr>
                  <td>{{ entry.tournamentName }}</td>
                  <td>{{ entry.eventName }}<small>{{ entry.eventAgeGroup }}</small></td>
                  <td>{{ entry.startDate | date:'d MMM y' }} – {{ entry.endDate | date:'d MMM y' }}</td>
                  <td>{{ entry.venue }}</td>
                  <td>{{ entry.partnerName || '—' }}</td>
                  <td><span class="status" [class.withdrawn]="entry.registrationStatus === 'Withdrawn'">{{ entry.registrationStatus }}</span></td>
                  <td>{{ entry.paymentStatus }}</td>
                  <td>{{ entry.seed ?? '—' }}</td>
                  <td>{{ entry.registeredAt | date:'d MMM y, h:mm a' }}</td>
                </tr>
              }
            </tbody>
          </table></div>
        } @else {
          <p class="note">No tournament registrations found for this player.</p>
        }
      </section>
    }
  `,
  styles: `
    :host{display:block}
    .back{display:inline-block;margin:4px 0 14px;color:var(--court);text-decoration:none;font-weight:650}
    .page-head{display:flex;justify-content:space-between;align-items:center;gap:14px;margin:0 0 16px}
    .eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}
    h1{font-size:30px;margin:0}.note{color:var(--mute)}.err{color:#b42318}
    .btn{padding:9px 14px;border-radius:6px;background:var(--hi);color:var(--ink);font-weight:700;text-decoration:none}
    .card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:20px}
    h2{margin:0 0 18px;font-size:22px}
    .profile-heading{display:flex;align-items:center;gap:14px;margin-bottom:18px}.profile-heading h2{margin:0}.profile-photo{width:88px;height:88px;object-fit:cover;border-radius:50%;border:1px solid var(--line)}.profile-photo.placeholder{display:grid;place-items:center;background:var(--win);font-size:30px;font-weight:700;color:var(--court)}
    .details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:0}
    .details>div{min-width:0}.details dt{color:var(--mute);font-size:13px;margin-bottom:4px}
    .details dd{margin:0;font-weight:650;overflow-wrap:anywhere}
    .history{margin-top:16px}.section-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}
    .section-head h2{margin-bottom:4px}.section-head p{margin:0}.count,.status{display:inline-block;padding:4px 9px;border-radius:12px;background:var(--win);font-size:12px;font-weight:650;white-space:nowrap}
    .scroll{overflow:auto}table{width:100%;min-width:900px;border-collapse:collapse;text-align:left}th,td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top}th{font-size:12px;color:var(--mute)}td small{display:block;color:var(--mute);margin-top:3px}.status.withdrawn{background:#fff0f0;color:#a61b1b}
    @media(max-width:600px){.details{grid-template-columns:1fr}.page-head{align-items:flex-start}}
  `,
})
export class PlayerDetail implements OnInit {
  protected readonly store = inject(Store);
  private readonly route = inject(ActivatedRoute);
  private readonly players = inject(PlayersService);
  protected readonly player = signal<PlayerRecord | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly history = signal<PlayerTournamentHistoryRecord[]>([]);
  protected readonly historyLoading = signal(true);
  protected readonly historyError = signal('');

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('Player not found.');
      this.loading.set(false);
      return;
    }

    this.players.get(id).subscribe({
      next: (player) => {
        this.player.set(player);
        this.loading.set(false);
      },
      error: (error) => {
        const message = error.error?.message;
        this.error.set(Array.isArray(message) ? message.join(' ') : message || 'Could not load this player.');
        this.loading.set(false);
      },
    });
    this.players.tournamentHistory(id).subscribe({
      next: (entries) => {
        this.history.set(entries);
        this.historyLoading.set(false);
      },
      error: (error) => {
        const message = error.error?.message;
        this.historyError.set(Array.isArray(message) ? message.join(' ') : message || 'Could not load tournament history.');
        this.historyLoading.set(false);
      },
    });
  }
}
