import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PlayersService } from '../../core/players.service';
import { TournamentEventsService, TournamentDrawRecord, EventRegistration, DrawMatch } from '../../core/tournament-events.service';
import { TournamentsService } from '../../core/tournaments.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';

@Component({
  selector: 'app-event-draw',
  imports: [RouterLink, DatePipe, FormsModule, DataGridDirective],
  template: `
    <a routerLink="/tournaments">&larr; Tournaments</a>
    <h2>{{ eventName() || 'Tournament event draw' }}</h2>
    <p class="note">{{ tournamentName() }} - Register players for this event, then generate a draw using its selected match format.</p>
    @if (draw() && store.isOfficial()) { <p class="note">Official access: you can record results for ready matches in this event.</p> }

    @if (error()) { <p class="err">{{ error() }}</p> }

    <div class="card">
      <div class="row-head"><div><h3>{{ isDoubles() ? 'Registered teams' : 'Registered players' }}</h3><p class="note">{{ registrations().length }} {{ isDoubles() ? 'team(s)' : 'player(s)' }} registered</p></div>
        @if (!draw() && store.canAdmin()) { <button class="btn" [disabled]="registrations().length < 2 || busy()" (click)="generate()">Generate knockout draw</button> }
      </div>
      @if (store.canAdmin() && (!draw() || draw()?.canEditRoundOne)) {
        <div class="row register-row"><label class="field">Player
          <select #player><option value="">Select a player</option>@for (p of availablePlayers(); track p.id) { <option [value]="p.id">{{ p.name }}@if (p.club) { - {{ p.club }} }</option> }</select>
        </label>
        <label class="field" [hidden]="!isDoubles()">Partner
          <select #partner><option value="">Select partner</option>@for (p of availablePlayers(); track p.id) { <option [value]="p.id">{{ p.name }}@if (p.club) { - {{ p.club }} }</option> }</select>
        </label>
        <label class="field">Seed (optional)<input #seed type="number" min="1" placeholder="Auto"></label>
          <button class="btn alt" [disabled]="busy()" (click)="register(player.value,partner.value,seed.value)">{{ draw() ? 'Add team and rebuild draw' : (isDoubles() ? 'Add team to event' : 'Add to event') }}</button>
          <a routerLink="/players">Add a player profile</a>
        </div>
        @if (draw()) { <p class="note warning">Adding a player rebuilds the bracket and may change pairings. This is available only before any first-round match has started.</p> }
      }
      <div class="scroll"><table appDataGrid><thead><tr><th>Seed</th><th>{{ isDoubles() ? 'Team' : 'Player' }}</th><th>Partner</th><th>Club</th><th>Membership</th><th>Payment</th>@if (!draw() && store.canAdmin()) { <th>Action</th> }</tr></thead><tbody>
        @for (r of registrations(); track r.id) { <tr><td>{{ r.seed || '-' }}</td><td>{{ r.player?.name || 'Player unavailable' }}</td><td>{{ r.partner?.name || (isDoubles() ? 'Partner missing' : '-') }}</td><td>{{ r.player?.club || '-' }}</td><td>{{ r.player?.membership || '-' }}</td><td>@if (store.canAdmin()) { <div class="payment"><select #payment [value]="r.paymentStatus"><option value="Pending">Pending</option><option value="Paid">Paid</option><option value="Waived">Waived</option><option value="Refunded">Refunded</option></select><button class="btn alt" [disabled]="busy()" (click)="updatePayment(r,payment.value)">Save</button></div> } @else { {{ r.paymentStatus }} }</td>@if (!draw() && store.canAdmin()) { <td><button class="btn alt" (click)="withdraw(r.playerId)">Remove</button></td> }</tr> }
        @empty { <tr><td [attr.colspan]="!draw() && store.canAdmin() ? 7 : 6">No players registered for this event.</td></tr> }
      </tbody>
      </table></div>
      @if (!draw() && store.isOfficial()) { <p class="note">This event draw has not been generated yet. Ask an Admin or Organizer to register players and generate it.</p> }
    </div>

    @if (draw(); as current) {
      <div class="draw-head"><div><h3>{{ current.format === 'RoundRobin' ? 'Round robin schedule' : 'Knockout draw' }}</h3><p class="note">Generated {{ current.generatedAt | date:'medium' }} · {{ current.format === 'RoundRobin' ? 'Round robin' : 'Knockout' }}.</p></div><span class="badge">{{ current.status }}</span></div>
      @if (current.format === 'RoundRobin' && current.standings.length) {
        <div class="card standings"><h3>Standings</h3><div class="scroll"><table appDataGrid><thead><tr><th>#</th><th>Player</th><th>Played</th><th>Won</th><th>Lost</th><th>Games</th><th>Points</th></tr></thead><tbody>
          @for (row of current.standings; track row.player.id; let i = $index) { <tr><td>{{ i + 1 }}</td><td>{{ row.teamName }}</td><td>{{ row.played }}</td><td>{{ row.wins }}</td><td>{{ row.losses }}</td><td>{{ row.gamesFor }}–{{ row.gamesAgainst }}</td><td>{{ row.pointsFor }}–{{ row.pointsAgainst }}</td></tr> }
        </tbody></table></div><p class="note">Ranked by match wins, then game difference, then point difference.</p></div>
      }
      @if (store.canAdmin() && current.format === 'Knockout' && current.canEditRoundOne) {
        <div class="card edit-draw"><h3>Manage first-round draw</h3><p class="note">Swap any two players before round one begins. Byes and later-round slots will be recalculated.</p>
          <div class="row register-row"><label class="field">Player to move<select #swapFirst><option value="">Select player</option>@for (r of registrations(); track r.id) { <option [value]="r.playerId">{{ r.player?.name || 'Player' }}</option> }</select></label>
          <label class="field">Swap with<select #swapSecond><option value="">Select player</option>@for (r of registrations(); track r.id) { <option [value]="r.playerId">{{ r.player?.name || 'Player' }}</option> }</select></label>
          <button class="btn alt" [disabled]="busy()" (click)="swap(swapFirst.value,swapSecond.value);swapFirst.value='';swapSecond.value=''">Swap players</button></div>
        </div>
      }
      <div class="scroll"><div class="bracket">
        @for (round of rounds(); track round.roundNumber) {
          <div class="round"><h3>{{ current.format === 'RoundRobin' ? 'Round ' + round.roundNumber : round.label }}</h3>
            @for (m of round.matches; track m.id) {
              <article class="match">
                <div class="player" [class.winner]="m.winnerId === m.player1Id"><span>{{ teamName(m.player1,m.player1Partner) || (m.status === 'Bye' ? 'Bye' : 'To be decided') }}</span>@if (m.winnerId === m.player1Id) { <b>Winner</b> }</div>
                <div class="player" [class.winner]="m.winnerId === m.player2Id"><span>{{ teamName(m.player2,m.player2Partner) || (m.status === 'Bye' ? 'Bye' : 'To be decided') }}</span>@if (m.winnerId === m.player2Id) { <b>Winner</b> }</div>
                <small>{{ m.status }} @if (m.score) { - {{ m.score }} }</small>
                @if ((m.status === 'Ready' || m.status === 'InProgress' || m.status === 'Complete' || m.status === 'Retired' || m.status === 'Walkover') && canUpdateResults()) {
                  <a class="btn alt scoring-link" [routerLink]="['/tournaments', id(), 'events', eventId(), 'matches', m.id, 'scoring']">{{ m.status === 'Complete' || m.status === 'Retired' || m.status === 'Walkover' ? 'View score and point history' : 'Open scoring console' }}</a>
                }
              </article>
            }
          </div>
        }
      </div></div>
    }
  `,
  styles: `
    .card{margin-top:18px}.row-head,.draw-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.row-head h3,.draw-head h3{margin:0}.row-head .note,.draw-head .note{margin:3px 0 0}.register-row{align-items:end;margin-top:16px}.register-row>a{font-size:14px}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field select,.field input{min-width:180px}.payment{display:flex;align-items:center;gap:5px}.payment select{min-width:100px}.payment .btn{padding:5px 8px}.err{color:#b42318}.badge{border:1px solid var(--line);border-radius:12px;padding:3px 10px}.draw-head{margin:22px 0 12px}.bracket{display:flex;gap:18px;min-width:max-content;padding:6px 0 16px}.round{display:flex;flex-direction:column;justify-content:space-around;gap:14px;width:245px}.round>h3{font-size:15px;color:var(--mute)}.match{background:var(--surf);border:1px solid var(--line);border-radius:8px;padding:9px;display:grid;gap:5px}.player{display:flex;justify-content:space-between;gap:8px;padding:5px}.player+.player{border-top:1px solid var(--line)}.winner{background:var(--win);font-weight:700}.match small{color:var(--mute)}.scoring-link{display:block;text-align:center;text-decoration:none;font-size:12px;padding:7px 8px}.edit-draw{padding:16px}.edit-draw h3{margin:0}.warning{font-size:13px}.standings{padding:16px}.standings h3{margin-top:0}.standings .note{margin-bottom:0}.standings table{min-width:620px}@media(max-width:640px){.row-head,.draw-head{align-items:flex-start;flex-direction:column}}
  `,
})
export class EventDraw implements OnInit {
  readonly id = input.required<string>();
  readonly eventId = input.required<string>();
  private readonly tournaments = inject(TournamentsService);
  private readonly api = inject(TournamentEventsService);
  protected readonly store = inject(Store);
  protected readonly players = inject(PlayersService);
  protected readonly eventName = signal('');
  protected readonly tournamentName = signal('');
  protected readonly registrations = signal<EventRegistration[]>([]);
  protected readonly draw = signal<TournamentDrawRecord | null>(null);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly canUpdateResults = computed(() => this.store.canAdmin() || this.store.isOfficial());
  protected readonly isDoubles = computed(() => /doubles/i.test(this.eventName()));
  protected readonly availablePlayers = computed(() => {
    const registered = new Set(this.registrations().flatMap((r) => [r.playerId, r.partnerPlayerId].filter((id): id is string => !!id)));
    return this.players.rows().filter((p) => !registered.has(p.id));
  });
  protected readonly rounds = computed(() => {
    const matches = this.draw()?.matches ?? [];
    const max = Math.max(0, ...matches.map((m) => m.roundNumber));
    return Array.from({ length: max }, (_, i) => {
      const roundNumber = i + 1;
      const left = max - roundNumber;
      const label = left === 0 ? 'Final' : left === 1 ? 'Semi-finals' : left === 2 ? 'Quarter-finals' : `Round of ${2 ** (left + 1)}`;
      return { roundNumber, label, matches: matches.filter((m) => m.roundNumber === roundNumber) };
    });
  });

  ngOnInit() {
    this.players.load();
    this.tournaments.get(this.id()).subscribe({
      next: (tournament) => {
        this.tournamentName.set(tournament.name);
        this.eventName.set(tournament.events.find((event) => event.id === this.eventId())?.name ?? 'Event not found');
      },
      error: () => this.error.set('Could not load tournament information.'),
    });
    this.reloadRegistrations();
    this.reloadDraw();
  }

  protected register(playerId: string, partnerPlayerId: string, seedText: string) {
    if (!playerId) { this.error.set('Select a player first.'); return; }
    if (this.isDoubles() && !partnerPlayerId) { this.error.set('Select a partner for this doubles event.'); return; }
    if (this.isDoubles() && playerId === partnerPlayerId) { this.error.set('Choose two different players for the team.'); return; }
    this.busy.set(true); this.error.set('');
    const seed = seedText ? Number(seedText) : undefined;
    this.api.register(this.id(), this.eventId(), playerId, this.isDoubles() ? partnerPlayerId : undefined, seed).subscribe({
      next: () => {
        this.reloadRegistrations();
        if (this.draw()) {
          this.api.generate(this.id(), this.eventId()).subscribe({
            next: (draw) => { this.draw.set(draw); this.busy.set(false); },
            error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
          });
        } else this.busy.set(false);
      },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  protected teamName(player: { name: string } | null, partner: { name: string } | null) {
    if (!player) return '';
    return partner ? `${player.name} / ${partner.name}` : player.name;
  }

  protected swap(firstPlayerId: string, secondPlayerId: string) {
    if (!firstPlayerId || !secondPlayerId) { this.error.set('Choose both players to swap.'); return; }
    if (firstPlayerId === secondPlayerId) { this.error.set('Choose two different players to swap.'); return; }
    this.busy.set(true); this.error.set('');
    this.api.swapPlayers(this.id(), this.eventId(), firstPlayerId, secondPlayerId).subscribe({
      next: (draw) => { this.draw.set(draw); this.reloadRegistrations(); this.busy.set(false); },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  protected withdraw(playerId: string) {
    this.api.withdraw(this.id(), this.eventId(), playerId).subscribe({
      next: () => this.reloadRegistrations(),
      error: (e) => this.error.set(this.message(e)),
    });
  }

  protected updatePayment(registration: EventRegistration, value: string) {
    if (!['Pending', 'Paid', 'Waived', 'Refunded'].includes(value)) return;
    this.busy.set(true); this.error.set('');
    this.api.updatePaymentStatus(this.id(), this.eventId(), registration.id, value as EventRegistration['paymentStatus']).subscribe({
      next: (updated) => {
        this.registrations.update((rows) => rows.map((row) => row.id === updated.id ? { ...row, paymentStatus: updated.paymentStatus } : row));
        this.busy.set(false);
      },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  protected generate() {
    this.busy.set(true); this.error.set('');
    this.api.generate(this.id(), this.eventId()).subscribe({
      next: (draw) => { this.draw.set(draw); this.busy.set(false); },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  protected saveResult(match: DrawMatch, winnerId: string, score: string) {
    this.api.result(this.id(), this.eventId(), match.id, winnerId, score).subscribe({
      next: (draw) => this.draw.set(draw),
      error: (e) => this.error.set(this.message(e)),
    });
  }

  private reloadRegistrations() {
    this.api.registrations(this.id(), this.eventId()).subscribe({
      next: (rows) => this.registrations.set(rows),
      error: (e) => this.error.set(this.message(e)),
    });
  }

  private reloadDraw() {
    this.api.getDraw(this.id(), this.eventId()).subscribe({
      next: (draw) => this.draw.set(draw),
      error: (e) => { if (e.status === 404) this.draw.set(null); else this.error.set(this.message(e)); },
    });
  }

  private message(error: any) {
    const message = error.error?.message;
    return Array.isArray(message) ? message.join(' ') : message || 'The request failed. Check the API and database.';
  }
}
