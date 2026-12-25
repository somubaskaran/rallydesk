import { Component, OnDestroy, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatchScoring, TournamentEventsService } from '../../core/tournament-events.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

@Component({
  selector: 'app-match-scoring',
  imports: [RouterLink, DatePipe, DataGridDirective],
  template: `
    <a [routerLink]="['/tournaments', id(), 'events', eventId(), 'draw']">&larr; Back to event draw</a>
    <header><div><p class="eyebrow">MATCH SCORING CONSOLE</p><h2>Live match scoring</h2><p class="note">An Admin or Organizer configures the match. Admins, Organizers, Umpires and Referees can start matches and record points.</p></div><span class="status">{{ scoring()?.match?.status || 'Loading' }}</span></header>
    @if (error()) { <p class="error">{{ error() }}</p> }
    @if (scoring(); as s) {
      @if (canAdmin() && s.match.status === 'Ready') {
        <section class="card setup"><h3>Confirm match setup</h3><p class="note">Choose the number of games, points to win each game, and assign an official.</p>
          <div class="setup-grid">
            <label>Match format<select #bestOf [value]="s.match.bestOf"><option value="1">Single game</option><option value="3">Best of 3</option><option value="5">Best of 5</option></select></label>
            <label>Points per game<select #pointTarget [value]="s.match.pointsToWin"><option value="15">15 points</option><option value="21">21 points</option><option value="30">30 points</option></select></label>
            <label>Assigned umpire / referee<input #officialName [value]="s.match.assignedOfficialName || ''" maxlength="120" placeholder="Enter official's name"></label>
            <button class="btn" [disabled]="busy()" (click)="configure(bestOf.value,pointTarget.value,officialName.value)">{{ s.match.setupConfirmed ? 'Update setup' : 'Confirm setup' }}</button>
          </div>
        </section>
      }
      @if (s.match.setupConfirmed) { <p class="note setup-summary">{{ s.match.bestOf === 1 ? 'Single game' : 'Best of ' + s.match.bestOf }} · {{ s.match.pointsToWin }} points per game · Official: {{ s.match.assignedOfficialName }}</p> }
      @if (s.match.status === 'Ready') {
        <section class="card waiting"><h3>Waiting to start</h3>
          @if (!s.match.setupConfirmed) { <p class="note">An Admin or Organizer must confirm the match setup and assign an official.</p> }
          @else if (canScore()) { <p class="note">Start the match when both players are ready.</p><button class="btn" [disabled]="busy()" (click)="startMatch()">Start match</button> }
          @else { <p class="note">Waiting for {{ s.match.assignedOfficialName }} to start the match.</p> }
        </section>
      }
      <section class="scoreboard card">
        <div class="games"><span>Games</span><b>{{ s.gamesPlayer1 }} <small>–</small> {{ s.gamesPlayer2 }}</b></div>
        <div class="players">
          <article><h3>{{ sideName(s.match,1) || 'Team 1' }}</h3><strong>{{ s.player1Score }}</strong><small>Current game · {{ s.gamesPlayer1 }} games won</small>
            @if (canScore() && s.match.status === 'InProgress') { <button class="btn" [disabled]="busy()" (click)="award(s.match.player1Id)">@if (scoringPointFor() === s.match.player1Id) { <span class="point-progress" role="status"><span class="spinner" aria-hidden="true"></span> Recording…</span> } @else { + Point to {{ sideName(s.match,1) || 'Team 1' }} }</button> }
          </article>
          <div class="versus">VS</div>
          <article><h3>{{ sideName(s.match,2) || 'Team 2' }}</h3><strong>{{ s.player2Score }}</strong><small>Current game · {{ s.gamesPlayer2 }} games won</small>
            @if (canScore() && s.match.status === 'InProgress') { <button class="btn" [disabled]="busy()" (click)="award(s.match.player2Id)">@if (scoringPointFor() === s.match.player2Id) { <span class="point-progress" role="status"><span class="spinner" aria-hidden="true"></span> Recording…</span> } @else { + Point to {{ sideName(s.match,2) || 'Team 2' }} }</button> }
          </article>
        </div>
        @if (s.match.status === 'Complete') { <p class="complete">Match complete · Winner: {{ winnerName(s.match) || '—' }}</p> }
        @if (canScore() && s.points.length) { <button class="btn alt undo" [disabled]="busy()" (click)="undo()">Undo last point</button> }
        @if (!canScore()) { <p class="note">Read-only live score. Updates automatically every 5 seconds.</p> }
      </section>

      <section class="card history"><h3>Set results</h3>
        @if (s.games.length) { @for (game of s.games; track game.gameNumber) { <div class="game-row"><b>Game {{ game.gameNumber }}</b><span>{{ game.player1Score }} – {{ game.player2Score }}</span><span>Winner: {{ teamNameForId(s.match,game.winnerId) }}</span></div> } }
        @else { <p class="note">No sets completed yet.</p> }
      </section>

      <section class="card history"><h3>Point-by-point log</h3>
        <div class="set-tabs" role="tablist" aria-label="Score by set">
          @for (setNumber of setNumbers(); track setNumber) { <button type="button" role="tab" class="set-tab" [class.active]="activeSet() === setNumber" [attr.aria-selected]="activeSet() === setNumber" (click)="selectSet(setNumber)">Set {{ setNumber }} <small>{{ pointCount(setNumber) }} pts</small></button> }
        </div>
        @if (pointCount(activeSet())) { <div class="scroll"><table appDataGrid><thead><tr><th>Set</th><th>Rally</th><th>Point to</th><th>Score after point</th><th>Recorded</th></tr></thead><tbody>
          @for (point of latestPoints(); track point.id) { <tr [attr.data-created-at]="point.recordedAt" [attr.data-record-id]="point.id" [hidden]="point.gameNumber !== activeSet()"><td>Set {{ point.gameNumber }}</td><td>{{ point.rallyNumber }}</td><td>{{ teamNameForId(s.match,point.pointWinnerId) }}</td><td>{{ point.player1Score }} – {{ point.player2Score }}</td><td>{{ point.recordedAt | date:'shortTime' }}</td></tr> }
        </tbody></table></div> } @else { <p class="note empty-log">No points have been recorded for Set {{ activeSet() }} yet.</p> }
      </section>
    }
  `,
  styles: `
    header{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:18px 0}h2{margin:0}.eyebrow{font-size:11px;letter-spacing:.12em;color:var(--mute);font-weight:700;margin:0 0 5px}.note{color:var(--mute)}.status{border:1px solid var(--line);border-radius:99px;padding:5px 12px;font-size:13px}.card{margin:14px 0}.setup,.waiting{padding:18px}.setup h3,.waiting h3{margin:0 0 6px}.setup-grid{display:grid;grid-template-columns:repeat(4,minmax(140px,1fr));align-items:end;gap:12px}.setup-grid label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600}.setup-grid select,.setup-grid input{min-width:0;width:100%}.waiting p{margin:8px 0}.setup-summary{font-weight:600}.scoreboard{text-align:center;padding:22px}.games{display:flex;justify-content:center;align-items:center;gap:12px;color:var(--mute)}.games b{font-size:24px;color:var(--ink)}.games small{font-size:16px;color:var(--mute)}.players{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:18px;margin:22px auto;max-width:760px}.players article{display:flex;flex-direction:column;align-items:center;gap:9px;padding:14px}.players h3{margin:0}.players strong{font-size:72px;line-height:1.1}.players small{color:var(--mute)}.players button{min-width:220px}.point-progress{display:inline-flex;align-items:center;gap:7px}.spinner{width:14px;height:14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;display:inline-block;animation:spin .7s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.versus{color:var(--mute);font-weight:700}.undo{margin-top:6px}.complete{font-weight:700;color:var(--win-ink,#16794b)}.error{color:#b42318}.history{padding:18px}.history h3{margin:0 0 12px}.game-row{display:grid;grid-template-columns:110px 100px 1fr;padding:10px 0;border-top:1px solid var(--line)}.set-tabs{display:flex;gap:8px;overflow:auto;margin:4px 0 14px;border-bottom:1px solid var(--line)}.set-tab{border:0;border-bottom:3px solid transparent;background:transparent;padding:9px 14px;color:var(--mute);font-weight:700;white-space:nowrap;cursor:pointer}.set-tab small{display:block;font-weight:400;font-size:11px}.set-tab.active{border-bottom-color:var(--accent,#16876d);color:var(--ink)}.empty-log{margin:16px 0}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:9px;border-bottom:1px solid var(--line);white-space:nowrap}.scroll{overflow:auto}@media(max-width:760px){.setup-grid{grid-template-columns:1fr 1fr}}@media(max-width:620px){.players{grid-template-columns:1fr;gap:5px}.versus{padding:2px}.players strong{font-size:58px}.players button{width:100%;min-width:0}.game-row{grid-template-columns:70px 60px 1fr;font-size:13px}header{align-items:flex-start}.setup-grid{grid-template-columns:1fr}}
  `,
})
export class Scoring implements OnInit, OnDestroy {
  readonly id = input.required<string>();
  readonly eventId = input.required<string>();
  readonly matchId = input.required<string>();
  private readonly api = inject(TournamentEventsService);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly store = inject(Store);
  protected readonly scoring = signal<MatchScoring | null>(null);
  protected readonly latestPoints = computed(() => [...(this.scoring()?.points ?? [])]
    .sort((a, b) => Date.parse(b.recordedAt) - Date.parse(a.recordedAt) || b.gameNumber - a.gameNumber || b.rallyNumber - a.rallyNumber));
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly scoringPointFor = signal<string | null>(null);
  protected readonly activeSet = signal(1);
  protected readonly canScore = computed(() => this.store.canAdmin() || this.store.isOfficial());
  protected readonly canAdmin = computed(() => this.store.canAdmin());
  private refreshTimer?: ReturnType<typeof setInterval>;
  private reloadInProgress = false;
  protected readonly setNumbers = computed(() => {
    const value = this.scoring();
    const maxSet = Math.max(1, value?.currentGameNumber ?? 1, ...(value?.points.map((point) => point.gameNumber) ?? []));
    return Array.from({ length: maxSet }, (_, index) => index + 1);
  });

  ngOnInit() {
    this.reload();
    if (!this.canScore()) this.refreshTimer = setInterval(() => this.reload(), 5000);
  }

  ngOnDestroy() {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  protected async configure(bestOfValue: string, pointsValue: string, officialName: string) {
    if (!officialName.trim()) { this.error.set('Enter the assigned umpire or referee name.'); return; }
    if (!(await this.confirmation.confirm(this.scoring()?.match?.setupConfirmed ? 'Save changes to this match setup?' : 'Confirm this match setup?'))) return;
    this.busy.set(true); this.error.set('');
    this.api.configureMatch(this.id(), this.eventId(), this.matchId(), {
      bestOf: Number(bestOfValue) as 1 | 3 | 5,
      pointsToWin: Number(pointsValue) as 15 | 21 | 30,
      assignedOfficialName: officialName.trim(),
    }).subscribe({
      next: (value) => { this.scoring.set(value); this.busy.set(false); },
      error: (e) => { this.error.set(this.message(e)); this.busy.set(false); },
    });
  }

  protected startMatch() {
    this.busy.set(true); this.error.set('');
    this.api.startMatch(this.id(), this.eventId(), this.matchId()).subscribe({
      next: (value) => { this.setScoring(value); this.busy.set(false); },
      error: (e) => { this.error.set(this.message(e)); this.busy.set(false); },
    });
  }

  protected award(playerId: string | null) {
    if (!playerId || this.busy()) return;
    this.scoringPointFor.set(playerId);
    this.busy.set(true); this.error.set('');
    this.api.point(this.id(), this.eventId(), this.matchId(), playerId).subscribe({
      next: (value) => { this.setScoring(value); this.scoringPointFor.set(null); this.busy.set(false); },
      error: (e) => { this.error.set(this.message(e)); this.scoringPointFor.set(null); this.busy.set(false); },
    });
  }

  protected async undo() {
    if (!(await this.confirmation.confirm('Remove the most recent point?'))) return;
    this.busy.set(true); this.error.set('');
    this.api.undoLastPoint(this.id(), this.eventId(), this.matchId()).subscribe({
      next: (value) => { this.setScoring(value); this.busy.set(false); },
      error: (e) => { this.error.set(this.message(e)); this.busy.set(false); },
    });
  }

  protected selectSet(setNumber: number) { this.activeSet.set(setNumber); }

  protected sideName(match: MatchScoring['match'], side: 1 | 2) {
    const player = side === 1 ? match.player1 : match.player2;
    const partner = side === 1 ? match.player1Partner : match.player2Partner;
    return [player?.name, partner?.name].filter(Boolean).join(' / ');
  }

  protected teamNameForId(match: MatchScoring['match'], id: string) {
    return id === match.player1Id ? this.sideName(match, 1) : this.sideName(match, 2);
  }

  protected winnerName(match: MatchScoring['match']) {
    return match.winnerId ? this.teamNameForId(match, match.winnerId) : '';
  }

  protected pointCount(setNumber: number) {
    return this.scoring()?.points.filter((point) => point.gameNumber === setNumber).length ?? 0;
  }

  private setScoring(value: MatchScoring) {
    this.scoring.set(value);
    this.activeSet.set(value.currentGameNumber);
  }

  private reload() {
    if (this.reloadInProgress) return;
    this.reloadInProgress = true;
    this.api.scoring(this.id(), this.eventId(), this.matchId()).subscribe({
      next: (value) => { this.setScoring(value); this.error.set(''); this.reloadInProgress = false; },
      error: (e) => { this.error.set(this.message(e)); this.reloadInProgress = false; },
    });
  }

  private message(error: any) {
    const message = error.error?.message;
    return Array.isArray(message) ? message.join(' ') : message || 'Could not load scoring. Check the API and database.';
  }
}
