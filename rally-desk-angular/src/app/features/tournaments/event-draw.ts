import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PlayersService } from '../../core/players.service';
import { TournamentEventsService, TournamentDrawRecord, EventRegistration, DrawMatch } from '../../core/tournament-events.service';
import { TournamentsService } from '../../core/tournaments.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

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
        @for (r of registrations(); track r.id) { <tr [attr.data-created-at]="r.registeredAt" [attr.data-record-id]="r.id"><td>{{ r.seed || '-' }}</td><td>@if (r.player) { <a class="player-link" [routerLink]="['/players',r.player.id]">{{ r.player.name }}</a> } @else { Player unavailable }</td><td>@if (r.partner) { <a class="player-link" [routerLink]="['/players',r.partner.id]">{{ r.partner.name }}</a> } @else { {{ isDoubles() ? 'Partner missing' : '-' }} }</td><td>{{ r.player?.club || '-' }}</td><td>{{ r.player?.membership || '-' }}</td><td>@if (store.canAdmin()) { <div class="payment"><select #payment [value]="r.paymentStatus"><option value="Pending">Pending</option><option value="Paid">Paid</option><option value="Waived">Waived</option><option value="Refunded">Refunded</option></select><button class="btn alt" [disabled]="busy()" (click)="updatePayment(r,payment.value)">Save</button></div> } @else { {{ r.paymentStatus }} }</td>@if (!draw() && store.canAdmin()) { <td><button class="btn alt" (click)="withdraw(r.playerId)">Remove</button></td> }</tr> }
        @empty { <tr><td [attr.colspan]="!draw() && store.canAdmin() ? 7 : 6">No players registered for this event.</td></tr> }
      </tbody>
      </table></div>
      @if (!draw() && store.isOfficial()) { <p class="note">This event draw has not been generated yet. Ask an Admin or Organizer to register players and generate it.</p> }
    </div>

    @if (draw(); as current) {
      <div class="draw-head"><div><h3>{{ current.format === 'RoundRobin' ? 'Round robin schedule' : 'Knockout draw' }}</h3><p class="note">Generated {{ current.generatedAt | date:'medium' }} · {{ current.format === 'RoundRobin' ? 'Round robin' : 'Knockout' }}.</p></div>
        <div class="draw-actions"><span class="badge">{{ current.status }}</span><button class="btn alt" type="button" [disabled]="!current.matches.length || exporting()" (click)="exportFixtures()">{{ exporting() ? 'Preparing workbook…' : 'Export fixtures (.xlsx)' }}</button></div>
      </div>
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
                @if (m.status === 'Ready' || m.status === 'InProgress' || m.status === 'Complete' || m.status === 'Retired' || m.status === 'Walkover') {
                  <a class="btn alt scoring-link" [routerLink]="['/tournaments', id(), 'events', eventId(), 'matches', m.id, 'scoring']">{{ m.status === 'Complete' || m.status === 'Retired' || m.status === 'Walkover' ? 'View score and point history' : (canUpdateResults() ? 'Open scoring console' : 'View live score') }}</a>
                }
              </article>
            }
          </div>
        }
      </div></div>
    }
  `,
  styles: `
    .card{margin-top:18px}.row-head,.draw-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.row-head h3,.draw-head h3{margin:0}.row-head .note,.draw-head .note{margin:3px 0 0}.draw-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.register-row{align-items:end;margin-top:16px}.register-row>a{font-size:14px}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field select,.field input{min-width:180px}.payment{display:flex;align-items:center;gap:5px}.payment select{min-width:100px}.payment .btn{padding:5px 8px}.player-link{color:var(--court);font-weight:650;text-decoration:none}.player-link:hover{text-decoration:underline}.err{color:#b42318}.badge{border:1px solid var(--line);border-radius:12px;padding:3px 10px}.draw-head{margin:22px 0 12px}.bracket{display:flex;gap:18px;min-width:max-content;padding:6px 0 16px}.round{display:flex;flex-direction:column;justify-content:space-around;gap:14px;width:245px}.round>h3{font-size:15px;color:var(--mute)}.match{background:var(--surf);border:1px solid var(--line);border-radius:8px;padding:9px;display:grid;gap:5px}.player{display:flex;justify-content:space-between;gap:8px;padding:5px}.player+.player{border-top:1px solid var(--line)}.winner{background:var(--win);font-weight:700}.match small{color:var(--mute)}.scoring-link{display:block;text-align:center;text-decoration:none;font-size:12px;padding:7px 8px}.edit-draw{padding:16px}.edit-draw h3{margin:0}.warning{font-size:13px}.standings{padding:16px}.standings h3{margin-top:0}.standings .note{margin-bottom:0}.standings table{min-width:620px}@media(max-width:640px){.row-head,.draw-head{align-items:flex-start;flex-direction:column}}
  `,
})
export class EventDraw implements OnInit {
  readonly id = input.required<string>();
  readonly eventId = input.required<string>();
  private readonly tournaments = inject(TournamentsService);
  private readonly api = inject(TournamentEventsService);
  protected readonly store = inject(Store);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly players = inject(PlayersService);
  protected readonly eventName = signal('');
  protected readonly tournamentName = signal('');
  protected readonly registrations = signal<EventRegistration[]>([]);
  protected readonly draw = signal<TournamentDrawRecord | null>(null);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly exporting = signal(false);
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

  protected async register(playerId: string, partnerPlayerId: string, seedText: string) {
    if (!playerId) { this.error.set('Select a player first.'); return; }
    if (this.isDoubles() && !partnerPlayerId) { this.error.set('Select a partner for this doubles event.'); return; }
    if (this.isDoubles() && playerId === partnerPlayerId) { this.error.set('Choose two different players for the team.'); return; }
    if (!(await this.confirmation.confirm(this.draw()
      ? 'Add this entry and rebuild the draw? Pairings may change.'
      : `Add this ${this.isDoubles() ? 'team' : 'player'} to the event?`))) return;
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

  protected async exportFixtures() {
    const draw = this.draw();
    if (!draw) {
      this.error.set('Generate a draw before exporting fixtures.');
      return;
    }

    this.error.set('');
    this.exporting.set(true);
    try {
      const exceljsModule = await import('exceljs') as typeof import('exceljs') & { default?: typeof import('exceljs') };
      const Workbook = exceljsModule.default?.Workbook ?? exceljsModule.Workbook;
      if (typeof Workbook !== 'function') throw new Error('Excel workbook support is unavailable in this environment.');
      const workbook = new Workbook();
      workbook.creator = 'RallyDesk';
      workbook.created = new Date();

      const rounds = this.rounds();
      const roundLabels = new Map(rounds.map((round) => [round.roundNumber, round.label]));
      const fixtureRows = [...draw.matches]
        .sort((a, b) => a.roundNumber - b.roundNumber || a.matchNumber - b.matchNumber)
        .map((match) => {
          const player1 = this.teamName(match.player1, match.player1Partner) || (match.status === 'Bye' ? 'Bye' : 'To be decided');
          const player2 = this.teamName(match.player2, match.player2Partner) || (match.status === 'Bye' ? 'Bye' : 'To be decided');
          const scheduledAt = match.scheduledAt ? new Date(match.scheduledAt) : null;
          const validScheduledAt = scheduledAt && Number.isFinite(scheduledAt.getTime()) ? scheduledAt : null;
          return {
            match,
            round: draw.format === 'RoundRobin' ? `Round ${match.roundNumber}` : roundLabels.get(match.roundNumber) ?? `Round ${match.roundNumber}`,
            player1,
            player2,
            winner: match.winnerId === match.player1Id ? player1 : match.winnerId === match.player2Id ? player2 : match.winner?.name ?? '',
            scheduledAt: validScheduledAt,
          };
        });
      const fixtureById = new Map(fixtureRows.map((row) => [row.match.id, row]));
      const drawSheet = workbook.addWorksheet('Draw');
      const roundCount = Math.max(rounds.length, 1);
      drawSheet.columns = Array.from({ length: roundCount }, () => ({ width: 38 }));
      drawSheet.mergeCells(1, 1, 1, roundCount);
      drawSheet.mergeCells(2, 1, 2, roundCount);
      drawSheet.getCell('A1').value = `${this.tournamentName()} — ${this.eventName()}`;
      drawSheet.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
      drawSheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B464C' } };
      drawSheet.getCell('A1').alignment = { vertical: 'middle' };
      drawSheet.getRow(1).height = 32;
      drawSheet.getCell('A2').value = `${draw.format === 'RoundRobin' ? 'Round robin schedule' : 'Knockout draw'} · ${draw.status} · Generated ${new Date(draw.generatedAt).toLocaleString()}`;
      drawSheet.getCell('A2').font = { italic: true, color: { argb: 'FF5B6E72' } };
      drawSheet.getCell('A2').alignment = { vertical: 'middle' };
      drawSheet.getRow(2).height = 24;
      drawSheet.views = [{ state: 'frozen', ySplit: 4, showGridLines: false, zoomScale: 80 }];
      drawSheet.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

      const cardBorder = { style: 'thin' as const, color: { argb: 'FFCFDAD8' } };
      const sideBorders = { left: cardBorder, right: cardBorder };
      const teamFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFFFFFFF' } };
      const winnerFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFE3F3D0' } };
      const titleFill = { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF0F5C63' } };

      rounds.forEach((round, roundIndex) => {
        const header = drawSheet.getCell(4, roundIndex + 1);
        header.value = draw.format === 'RoundRobin' ? `Round ${round.roundNumber}` : round.label;
        header.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
        header.fill = titleFill;
        header.alignment = { vertical: 'middle', horizontal: 'center' };
        header.border = { bottom: cardBorder };
        round.matches.forEach((match, matchIndex) => {
          const fixture = fixtureById.get(match.id);
          if (!fixture) return;
          const row = draw.format === 'RoundRobin'
            ? 5 + matchIndex * 5
            : 5 + 2 * (2 ** roundIndex - 1) + (match.matchNumber - 1) * 4 * (2 ** roundIndex);
          const column = roundIndex + 1;
          const player1Cell = drawSheet.getCell(row, column);
          const player2Cell = drawSheet.getCell(row + 1, column);
          const resultCell = drawSheet.getCell(row + 2, column);
          const detailsCell = drawSheet.getCell(row + 3, column);
          const isPlayer1Winner = !!match.winnerId && match.winnerId === match.player1Id;
          const isPlayer2Winner = !!match.winnerId && match.winnerId === match.player2Id;

          player1Cell.value = fixture.player1;
          player2Cell.value = fixture.player2;
          player1Cell.font = { bold: isPlayer1Winner, color: { argb: isPlayer1Winner ? 'FF16794B' : 'FF14262B' } };
          player2Cell.font = { bold: isPlayer2Winner, color: { argb: isPlayer2Winner ? 'FF16794B' : 'FF14262B' } };
          player1Cell.fill = isPlayer1Winner ? winnerFill : teamFill;
          player2Cell.fill = isPlayer2Winner ? winnerFill : teamFill;
          player1Cell.border = { ...sideBorders, top: cardBorder };
          player2Cell.border = { ...sideBorders, bottom: cardBorder };
          player1Cell.alignment = { vertical: 'middle', wrapText: true };
          player2Cell.alignment = { vertical: 'middle', wrapText: true };
          drawSheet.getRow(row).height = 30;
          drawSheet.getRow(row + 1).height = 30;

          resultCell.value = `Match ${match.matchNumber} · ${match.status}${match.score ? ` · ${match.score}` : ''}`;
          resultCell.font = { bold: true, color: { argb: 'FF14262B' } };
          resultCell.fill = ['Complete', 'Retired', 'Walkover'].includes(match.status)
            ? winnerFill
            : match.status === 'InProgress'
              ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } }
              : teamFill;
          resultCell.border = sideBorders;
          resultCell.alignment = { vertical: 'middle', wrapText: true };
          drawSheet.getRow(row + 2).height = 22;

          const schedule = fixture.scheduledAt ? fixture.scheduledAt.toLocaleString() : 'Not scheduled';
          const court = match.court || 'Court not assigned';
          const official = match.assignedOfficialName || 'Official not assigned';
          detailsCell.value = `${court} · ${schedule} · ${official}`;
          detailsCell.font = { size: 9, color: { argb: 'FF5B6E72' } };
          detailsCell.alignment = { vertical: 'middle', wrapText: true };
          detailsCell.border = { ...sideBorders, bottom: cardBorder };
          drawSheet.getRow(row + 3).height = 30;
        });
      });

      const fixturesSheet = workbook.addWorksheet('Fixtures');
      fixturesSheet.columns = [
        { header: 'Round', key: 'round', width: 22 },
        { header: 'Match', key: 'match', width: 10 },
        { header: 'Player / team 1', key: 'player1', width: 30 },
        { header: 'Player / team 2', key: 'player2', width: 30 },
        { header: 'Status', key: 'status', width: 16 },
        { header: 'Score', key: 'score', width: 18 },
        { header: 'Winner', key: 'winner', width: 30 },
        { header: 'Court', key: 'court', width: 18 },
        { header: 'Scheduled at', key: 'scheduledAt', width: 22, style: { numFmt: 'yyyy-mm-dd hh:mm' } },
        { header: 'Official', key: 'official', width: 26 },
        { header: 'Match rules', key: 'rules', width: 26 },
      ];
      fixtureRows.forEach(({ match, round, player1, player2, winner, scheduledAt }) => {
        fixturesSheet.addRow({
          round,
          match: match.matchNumber,
          player1,
          player2,
          status: match.status,
          score: match.score ?? '',
          winner,
          court: match.court ?? '',
          scheduledAt: scheduledAt ?? '',
          official: match.assignedOfficialName ?? '',
          rules: `${match.bestOf === 1 ? 'Single game' : `Best of ${match.bestOf}`}, ${match.pointsToWin} points`,
        });
      });

      const fixturesHeader = fixturesSheet.getRow(1);
      fixturesHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      fixturesHeader.fill = titleFill;
      fixturesHeader.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      fixturesHeader.height = 30;
      fixturesSheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        row.height = 32;
        row.alignment = { vertical: 'middle', wrapText: true };
        row.eachCell((cell, columnNumber) => {
          cell.border = { bottom: cardBorder };
          if (rowNumber % 2 === 0) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F7F6' } };
          if ([2, 5, 6].includes(columnNumber)) cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        });
        const statusCell = row.getCell(5);
        if (['Complete', 'Retired', 'Walkover'].includes(String(statusCell.value))) {
          statusCell.font = { bold: true, color: { argb: 'FF16794B' } };
        }
        if (row.getCell(7).value) row.getCell(7).fill = winnerFill;
      });
      fixturesSheet.autoFilter = { from: 'A1', to: 'K1' };
      fixturesSheet.views = [{ state: 'frozen', ySplit: 1 }];
      fixturesSheet.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 };

      const detailsSheet = workbook.addWorksheet('Event details');
      detailsSheet.columns = [{ width: 22 }, { width: 42 }];
      detailsSheet.mergeCells('A1:B1');
      detailsSheet.getCell('A1').value = 'Tournament event';
      detailsSheet.getCell('A1').font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
      detailsSheet.getCell('A1').fill = titleFill;
      detailsSheet.getRow(1).height = 28;
      detailsSheet.addRows([
        ['Tournament', this.tournamentName()],
        ['Event', this.eventName()],
        ['Format', draw.format],
        ['Draw status', draw.status],
        ['Generated at', new Date(draw.generatedAt)],
      ]);
      detailsSheet.getColumn(1).font = { bold: true };
      detailsSheet.getCell('B6').numFmt = 'yyyy-mm-dd hh:mm';
      detailsSheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
          row.height = 24;
          row.eachCell((cell) => { cell.border = { bottom: cardBorder }; });
        }
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${this.exportFilePart(this.tournamentName())}-${this.exportFilePart(this.eventName())}-fixtures.xlsx`;
      document.body.append(link);
      try {
        link.click();
      } finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 0);
      }
    } catch (error) {
      this.error.set(error instanceof Error ? `Could not export fixtures: ${error.message}` : 'Could not export fixtures.');
    } finally {
      this.exporting.set(false);
    }
  }

  private exportFilePart(value: string) {
    return value.replace(/[<>:"\/\\|?*\u0000-\u001F]/g, '-').trim().replace(/\s+/g, '-').replace(/-+/g, '-') || 'tournament';
  }

  protected async swap(firstPlayerId: string, secondPlayerId: string) {
    if (!firstPlayerId || !secondPlayerId) { this.error.set('Choose both players to swap.'); return; }
    if (firstPlayerId === secondPlayerId) { this.error.set('Choose two different players to swap.'); return; }
    if (!(await this.confirmation.confirm('Swap these players in the first-round draw?'))) return;
    this.busy.set(true); this.error.set('');
    this.api.swapPlayers(this.id(), this.eventId(), firstPlayerId, secondPlayerId).subscribe({
      next: (draw) => { this.draw.set(draw); this.reloadRegistrations(); this.busy.set(false); },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  protected async withdraw(playerId: string) {
    const registration = this.registrations().find((row) => row.playerId === playerId);
    if (!(await this.confirmation.confirm(`Remove ${registration?.player?.name ?? 'this player'} from the event?`))) return;
    this.api.withdraw(this.id(), this.eventId(), playerId).subscribe({
      next: () => this.reloadRegistrations(),
      error: (e) => this.error.set(this.message(e)),
    });
  }

  protected async updatePayment(registration: EventRegistration, value: string) {
    if (!['Pending', 'Paid', 'Waived', 'Refunded'].includes(value)) return;
    if (!(await this.confirmation.confirm(`Save the payment status "${value}" for this registration?`))) return;
    this.busy.set(true); this.error.set('');
    this.api.updatePaymentStatus(this.id(), this.eventId(), registration.id, value as EventRegistration['paymentStatus']).subscribe({
      next: (updated) => {
        this.registrations.update((rows) => rows.map((row) => row.id === updated.id ? { ...row, paymentStatus: updated.paymentStatus } : row));
        this.busy.set(false);
      },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  protected async generate() {
    if (!(await this.confirmation.confirm('Generate the draw for this event?'))) return;
    this.busy.set(true); this.error.set('');
    this.api.generate(this.id(), this.eventId()).subscribe({
      next: (draw) => { this.draw.set(draw); this.busy.set(false); },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  protected async saveResult(match: DrawMatch, winnerId: string, score: string) {
    if (!(await this.confirmation.confirm('Save this match result?'))) return;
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
