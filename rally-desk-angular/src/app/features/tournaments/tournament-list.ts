import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '../../core/store';
import { TournamentsService } from '../../core/tournaments.service';
import { DataGridDirective } from '../../shared/data-grid.directive';

@Component({
  selector: 'app-tournament-list',
  imports: [RouterLink, DatePipe, DataGridDirective],
  template: `
    <div class="top2">
      <h2>Tournaments</h2>
      @if (store.canAdmin()) { <a class="btn" routerLink="/tournaments/new">New tournament</a> }
    </div>
    @if (svc.error()) { <p class="err">{{ svc.error() }}</p> }
    @else if (!svc.list().length) {
      <p class="note">No tournaments yet. @if (store.canAdmin()) { Create the first one with “New tournament”. }</p>
    } @else {
      <div class="scroll"><table appDataGrid>
        <thead><tr><th>Name</th><th>Venue</th><th>Dates</th><th>Registration closes</th><th>Events</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>@for (t of svc.list(); track t.id) {
          <tr [attr.data-created-at]="t.createdAt" [attr.data-record-id]="t.id">
            <td>{{ t.name }}</td><td>{{ t.venue }}</td>
            <td>{{ t.startDate | date: 'd MMM y' }} – {{ t.endDate | date: 'd MMM y' }}</td>
            <td>{{ t.registrationDeadline | date: 'd MMM y' }}</td>
            <td class="event-links">@for (event of t.events; track event.id) { <a [routerLink]="['/tournaments',t.id,'events',event.id,'draw']">{{ event.name }} - {{ event.ageGroup }}</a> }</td>
            <td><span class="badge" [class.open]="t.status === 'open'">{{ t.status === 'open' ? 'Open' : 'Draft' }}</span></td>
            <td><a [routerLink]="['/tournaments', t.id]">{{ store.canAdmin() ? 'Edit' : 'View' }}</a></td>
          </tr>
        }</tbody>
      </table></div>
    }
  `,
  styles: `.event-links a{display:block;margin:2px 0;font-size:13px}`,
})
export class TournamentList implements OnInit {
  protected readonly store = inject(Store);
  protected readonly svc = inject(TournamentsService);
  ngOnInit() { this.svc.load(); }
}
