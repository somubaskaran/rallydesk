import { Component, inject } from '@angular/core';
import { Store } from '../../core/store';

@Component({
  selector: 'app-settings',
  template: `
    <h2>Modules and roles</h2>
    <div class="card">
      <h3>Optional court services</h3>
      <p class="note">
        {{ store.canAdmin() ? 'Admins and organizers can switch on the services this venue needs.' : 'Only Admin or Organizer roles can change modules.' }}
      </p>
      @for (m of store.modules(); track m.key) {
        <label class="tg">
          <span>{{ m.name }}<small>{{ m.desc }}</small></span>
          <input type="checkbox" [checked]="m.on" [disabled]="!store.canAdmin()"
            (change)="store.toggleModule(m.key, $any($event.target).checked)">
        </label>
      }
    </div>
    <div class="card">
      <h3>Roles</h3>
      <p class="note">Admin and Organizer: manage tournaments, players, registrations, draws, and venue modules. Umpire and Referee: view events and submit match scores and results.</p>
    </div>
  `,
})
export class Settings {
  protected readonly store = inject(Store);
}
