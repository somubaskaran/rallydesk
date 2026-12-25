import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CoachingService } from '../../core/coaching.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

@Component({
  selector: 'app-coaching-batches',
  imports: [FormsModule, DataGridDirective],
  template: `
    <header class="page-head"><div><p class="eyebrow">Coaching</p><h1>Batches</h1><p class="note">Create and review coaching groups, coaches, schedules, and capacity.</p></div></header>
    @if (error()) { <p class="err">{{ error() }}</p> } @if (success()) { <p class="success">{{ success() }}</p> }
    @if (canManage()) {
      <section class="card"><h2>Create coaching batch</h2><form class="grid" (ngSubmit)="createBatch()">
        <label class="field">Batch name<input name="name" [(ngModel)]="draft.name" required maxlength="120" placeholder="Juniors U-15"></label>
        <label class="field">Coach<input name="coach" [(ngModel)]="draft.coach" required maxlength="120" placeholder="Coach name"></label>
        <label class="field">Schedule<input name="schedule" [(ngModel)]="draft.schedule" required maxlength="160" placeholder="Tue / Thu · 5:00 pm"></label>
        <label class="field">Student capacity<input name="capacity" [(ngModel)]="draft.capacity" type="number" min="1" max="500" required></label>
        <button class="btn" [disabled]="busy()">{{ busy() ? 'Creating…' : 'Create batch' }}</button>
      </form></section>
    }
    <section class="card"><div class="section-head"><div><h2>All batches</h2><p class="note">{{ coaching.batches().length }} coaching batch(es)</p></div><button class="secondary" type="button" (click)="coaching.load()">Refresh</button></div>
      <div class="scroll"><table appDataGrid><thead><tr><th>Batch</th><th>Coach</th><th>Schedule</th><th>Students</th><th>Available places</th><th>Status</th></tr></thead><tbody>
        @for (batch of coaching.batches(); track batch.id) { <tr [attr.data-created-at]="batch.createdAt" [attr.data-record-id]="batch.id"><td>{{ batch.name }}</td><td>{{ batch.coach }}</td><td>{{ batch.schedule }}</td><td>{{ batch.enrolled }}</td><td>{{ batch.capacity - batch.enrolled }}</td><td>{{ batch.status }}</td></tr> }
        @empty { <tr><td colspan="6">No coaching batches created yet.</td></tr> }
      </tbody></table></div>
    </section>
  `,
  styles: `:host{display:block}.page-head{margin:8px 0 20px}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}h1{font-size:30px;margin:0}.note{color:var(--mute)}.page-head .note{margin:4px 0}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.card h2{margin:0 0 8px;font-size:20px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;align-items:end;margin-top:14px}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field input{min-width:0;width:100%}.btn{justify-self:start}.section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.section-head h2{margin:0}.section-head p{margin:3px 0 0}.secondary{padding:8px 12px;border:1px solid var(--line);border-radius:6px;background:var(--surf);cursor:pointer}.scroll{overflow:auto}table{min-width:650px}.err{color:#b42318}.success{color:#16804a}@media(max-width:600px){.section-head{align-items:flex-start;flex-direction:column}}`,
})
export class CoachingBatches implements OnInit {
  protected readonly coaching = inject(CoachingService);
  protected readonly store = inject(Store);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected draft = { name: '', coach: '', schedule: '', capacity: 20 };

  ngOnInit() { this.coaching.load(); }
  protected canManage() { return ['Admin', 'Organizer', 'Coach'].includes(this.store.role()); }
  protected async createBatch() {
    if (!(await this.confirmation.confirm('Create this coaching batch?'))) return;
    this.busy.set(true); this.error.set(''); this.success.set('');
    this.coaching.createBatch(this.draft.name, this.draft.coach, this.draft.schedule, Number(this.draft.capacity)).subscribe({
      next: () => { this.draft = { name: '', coach: '', schedule: '', capacity: 20 }; this.busy.set(false); this.success.set('Coaching batch created.'); this.coaching.load(); },
      error: (e) => { this.busy.set(false); const text = e.error?.message; this.error.set(Array.isArray(text) ? text.join(' ') : text || 'Could not create the coaching batch.'); },
    });
  }
}
