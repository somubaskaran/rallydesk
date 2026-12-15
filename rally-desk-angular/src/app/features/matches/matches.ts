import { Component, computed, inject } from '@angular/core';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';

@Component({
  selector: 'app-matches',
  imports: [DataGridDirective],
  template: `
    <h2>Matches</h2>
    @if (!rows().length) {
      <p class="note">No matches yet. Generate the draw first.</p>
    } @else {
      <div class="scroll"><table appDataGrid>
        <thead><tr><th>Round</th><th>Match</th><th>Score</th><th>Status</th></tr></thead>
        <tbody>@for (m of rows(); track $index) {
          <tr><td>{{ m.round }}</td><td>{{ m.title }}</td><td>{{ m.score || '–' }}</td><td>{{ m.status }}</td></tr>
        }</tbody>
      </table></div>
    }
  `,
})
export class Matches {
  private readonly store = inject(Store);
  protected readonly rows = computed(() =>
    this.store.rounds().flatMap((rd, r) =>
      rd.filter((m) => !m.bye).map((m) => ({
        round: this.store.roundName(r),
        title: `${this.store.name(m.p1) || 'TBD'} vs ${this.store.name(m.p2) || 'TBD'}`,
        score: m.score,
        status: m.w ? 'Completed' : m.p1 && m.p2 ? 'Ready to play' : 'Waiting for earlier round',
      })),
    ),
  );
}
