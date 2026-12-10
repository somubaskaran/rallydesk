import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TournamentsService } from '../../core/tournaments.service';

@Component({
  selector: 'app-officials',
  imports: [RouterLink],
  template: `
    <h2>Officials' scoring desk</h2>
    <p class="note">Choose a tournament event to view its draw and submit match scores or results.</p>
    @if (tournaments.error()) { <p class="err">{{ tournaments.error() }}</p> }
    @if (!tournaments.error() && !tournaments.list().length) { <p class="card">No tournaments are available yet.</p> }
    @for (tournament of tournaments.list(); track tournament.id) {
      <section class="card">
        <div class="head"><div><h3>{{ tournament.name }}</h3><p class="note">{{ tournament.venue }} | {{ tournament.startDate }} to {{ tournament.endDate }}</p></div><span class="badge">{{ tournament.status }}</span></div>
        @for (event of tournament.events; track event.id) {
          <div class="event-row"><div><b>{{ event.name }}</b><small>{{ event.ageGroup }} | Entry limit {{ event.maxEntries }}</small></div><a class="btn" [routerLink]="['/tournaments',tournament.id,'events',event.id,'draw']">Open scoring</a></div>
        }
        @empty { <p class="note">This tournament has no events.</p> }
      </section>
    }
  `,
  styles: `.head,.event-row{display:flex;align-items:center;justify-content:space-between;gap:12px}.head h3{margin:0}.head .note{margin:3px 0}.badge{border:1px solid var(--line);border-radius:12px;padding:3px 10px}.event-row{border-top:1px solid var(--line);padding:12px 0}.event-row>div{display:flex;flex-direction:column}.event-row small{color:var(--mute)}@media(max-width:560px){.head,.event-row{align-items:flex-start;flex-direction:column}}`,
})
export class Officials implements OnInit {
  protected readonly tournaments = inject(TournamentsService);
  ngOnInit() { this.tournaments.load(); }
}
