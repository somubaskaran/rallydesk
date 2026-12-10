import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatchScoring, TournamentEventsService } from '../../core/tournament-events.service';
import { Store } from '../../core/store';

@Component({
  selector: 'app-match-scoring',
  imports: [RouterLink, DatePipe],
  template: `
    <a [routerLink]="['/tournaments', id(), 'events', eventId(), 'draw']">&larr; Back to event draw</a>
    <header><div><p class="eyebrow">UMPIRE / REFEREE CONSOLE</p><h2>Live match scoring</h2><p class="note">Record each rally point. The match result and bracket advance automatically.</p></div><span class="status">{{ scoring()?.match?.status || 'Loading' }}</span></header>
    @if (error()) { <p class="error">{{ error() }}</p> }
    @if (scoring(); as s) {
      <section class="scoreboard card">
        <div class="games"><span>Games</span><b>{{ s.gamesPlayer1 }} <small>–</small> {{ s.gamesPlayer2 }}</b></div>
        <div class="players">
          <article><h3>{{ s.match.player1?.name || 'Player 1' }}</h3><strong>{{ s.player1Score }}</strong><small>Current game · {{ s.gamesPlayer1 }} games won</small>
            @if (canScore() && s.match.status === 'Ready') { <button class="btn" [disabled]="busy()" (click)="award(s.match.player1Id)">+ Point to {{ s.match.player1?.name || 'Player 1' }}</button> }
          </article>
          <div class="versus">VS</div>
          <article><h3>{{ s.match.player2?.name || 'Player 2' }}</h3><strong>{{ s.player2Score }}</strong><small>Current game · {{ s.gamesPlayer2 }} games won</small>
            @if (canScore() && s.match.status === 'Ready') { <button class="btn" [disabled]="busy()" (click)="award(s.match.player2Id)">+ Point to {{ s.match.player2?.name || 'Player 2' }}</button> }
          </article>
        </div>
        @if (s.match.status === 'Complete') { <p class="complete">Match complete · Winner: {{ s.match.winner?.name || '—' }}</p> }
        @if (canScore() && s.points.length) { <button class="btn alt undo" [disabled]="busy()" (click)="undo()">Undo last point</button> }
        @if (!canScore()) { <p class="note">Scoring controls are available to Admin, Organizer, Umpire and Referee roles.</p> }
      </section>

      <section class="card history"><h3>Game results</h3>
        @if (s.games.length) { @for (game of s.games; track game.gameNumber) { <div class="game-row"><b>Game {{ game.gameNumber }}</b><span>{{ game.player1Score }} – {{ game.player2Score }}</span><span>Winner: {{ game.winnerId === s.match.player1Id ? s.match.player1?.name : s.match.player2?.name }}</span></div> } }
        @else { <p class="note">No games completed yet.</p> }
      </section>

      <section class="card history"><h3>Point-by-point log</h3>
        @if (s.points.length) { <div class="scroll"><table><thead><tr><th>Game</th><th>Rally</th><th>Point to</th><th>Score after point</th><th>Recorded</th></tr></thead><tbody>
          @for (point of s.points; track point.id) { <tr><td>{{ point.gameNumber }}</td><td>{{ point.rallyNumber }}</td><td>{{ point.pointWinner?.name || 'Player' }}</td><td>{{ point.player1Score }} – {{ point.player2Score }}</td><td>{{ point.recordedAt | date:'shortTime' }}</td></tr> }
        </tbody></table></div> } @else { <p class="note">Points recorded by the official will appear here.</p> }
      </section>
    }
  `,
  styles: `
    header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:18px 0}h2{margin:0}.eyebrow{font-size:11px;letter-spacing:.12em;color:var(--mute);font-weight:700;margin:0 0 5px}.note{color:var(--mute)}.status{border:1px solid var(--line);border-radius:99px;padding:5px 12px;font-size:13px}.card{margin:14px 0}.scoreboard{text-align:center;padding:22px}.games{display:flex;justify-content:center;align-items:center;gap:12px;color:var(--mute)}.games b{font-size:24px;color:var(--ink)}.games small{font-size:16px;color:var(--mute)}.players{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:18px;margin:22px auto;max-width:760px}.players article{display:flex;flex-direction:column;align-items:center;gap:9px;padding:14px}.players h3{margin:0}.players strong{font-size:72px;line-height:1.1}.players small{color:var(--mute)}.players button{min-width:220px}.versus{color:var(--mute);font-weight:700}.undo{margin-top:6px}.complete{font-weight:700;color:var(--win-ink,#16794b)}.error{color:#b42318}.history{padding:18px}.history h3{margin:0 0 12px}.game-row{display:grid;grid-template-columns:110px 100px 1fr;padding:10px 0;border-top:1px solid var(--line)}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:9px;border-bottom:1px solid var(--line);white-space:nowrap}.scroll{overflow:auto}@media(max-width:620px){.players{grid-template-columns:1fr;gap:5px}.versus{padding:2px}.players strong{font-size:58px}.players button{width:100%;min-width:0}.game-row{grid-template-columns:70px 60px 1fr;font-size:13px}header{align-items:flex-start}}
  `,
})
export class Scoring implements OnInit {
  readonly id = input.required<string>();
  readonly eventId = input.required<string>();
  readonly matchId = input.required<string>();
  private readonly api = inject(TournamentEventsService);
  protected readonly store = inject(Store);
  protected readonly scoring = signal<MatchScoring | null>(null);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly canScore = computed(() => this.store.canAdmin() || this.store.isOfficial());

  ngOnInit() { this.reload(); }

  protected award(playerId: string | null) {
    if (!playerId || this.busy()) return;
    this.busy.set(true); this.error.set('');
    this.api.point(this.id(), this.eventId(), this.matchId(), playerId).subscribe({
      next: (value) => { this.scoring.set(value); this.busy.set(false); },
      error: (e) => { this.error.set(this.message(e)); this.busy.set(false); },
    });
  }

  protected undo() {
    this.busy.set(true); this.error.set('');
    this.api.undoLastPoint(this.id(), this.eventId(), this.matchId()).subscribe({
      next: (value) => { this.scoring.set(value); this.busy.set(false); },
      error: (e) => { this.error.set(this.message(e)); this.busy.set(false); },
    });
  }

  private reload() {
    this.api.scoring(this.id(), this.eventId(), this.matchId()).subscribe({
      next: (value) => this.scoring.set(value),
      error: (e) => this.error.set(this.message(e)),
    });
  }

  private message(error: any) {
    const message = error.error?.message;
    return Array.isArray(message) ? message.join(' ') : message || 'Could not load scoring. Check the API and database.';
  }
}
