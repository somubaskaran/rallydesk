import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MembershipBatchInput, MembershipBatchRecord, MembershipsService } from '../../core/memberships.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

@Component({
  selector: 'app-membership-batches',
  imports: [FormsModule, RouterLink, DataGridDirective],
  template: `
    <header class="page-head"><div><p class="eyebrow">Court membership</p><h1>Court batches</h1><p class="note">Reserve recurring court times for member groups, for example Court 1 · weekdays · 6:00–7:00 a.m.</p></div>
      @if (canManage()) { <button class="btn" (click)="startCreate()">{{ editingId() ? 'Cancel edit' : 'Create batch' }}</button> }
    </header>
    @if (error()) { <p class="err">{{ error() }}</p> } @if (success()) { <p class="success">{{ success() }}</p> }
    @if (showForm() && canManage()) {
      <section class="card"><h2>{{ editingId() ? 'Edit recurring batch' : 'Create recurring batch' }}</h2>
        <form class="grid" (ngSubmit)="saveBatch()">
          <label class="field">Batch name<input name="name" [(ngModel)]="draft.name" required maxlength="120" placeholder="Morning members"></label>
          <label class="field">Court<select name="court" [(ngModel)]="draft.court"><option>Court 1</option><option>Court 2</option><option>Court 3</option><option>Court 4</option></select></label>
          <label class="field">Start time<input name="startTime" [(ngModel)]="draft.startTime" type="time" required></label>
          <label class="field">End time<input name="endTime" [(ngModel)]="draft.endTime" type="time" required></label>
          <label class="field">Member capacity<input name="capacity" [(ngModel)]="draft.capacity" type="number" min="1" max="500" required></label>
          <label class="field">Monthly member fee<input name="monthlyFee" [(ngModel)]="draft.monthlyFee" type="number" min="0" step="0.01" required></label>
          <fieldset><legend>Repeat on</legend><div class="days">@for (day of weekdays; track day) { <label><input type="checkbox" [checked]="days().includes(day)" (change)="toggleDay(day, $any($event.target).checked)">{{ day }}</label> }</div></fieldset>
          <label class="field">Batch status<select name="status" [(ngModel)]="draft.status"><option>Active</option><option>Inactive</option></select></label>
          <div class="actions"><button class="btn" [disabled]="busy() || days().length === 0">{{ busy() ? 'Saving…' : (editingId() ? 'Save batch' : 'Create batch') }}</button>@if (editingId()) { <button type="button" class="secondary" (click)="cancelEdit()">Cancel</button> }</div>
        </form>
      </section>
    }
    <section class="card"><div class="section-head"><div><h2>Recurring court schedule</h2><p class="note">{{ memberships.batches().length }} batch(es)</p></div><button class="secondary" type="button" (click)="load()">Refresh</button></div>
      <div class="scroll"><table appDataGrid><thead><tr><th>Batch</th><th>Court</th><th>Days</th><th>Time</th><th>Members</th><th>Monthly fee</th><th>Status</th>@if (canManage()) { <th>Action</th> }</tr></thead><tbody>
        @for (batch of memberships.batches(); track batch.id) { <tr [attr.data-created-at]="batch.createdAt" [attr.data-record-id]="batch.id"><td><a class="batch-link" [routerLink]="['/members']" [queryParams]="{ batchId: batch.id }">{{ batch.name }}</a></td><td>{{ batch.court }}</td><td>{{ dayNames(batch.daysOfWeek) }}</td><td>{{ batch.startTime.slice(0,5) }}–{{ batch.endTime.slice(0,5) }}</td><td>{{ batch.memberCount }} / {{ batch.capacity }}</td><td>₹{{ batch.monthlyFee }}</td><td>{{ batch.status }}</td>@if (canManage()) { <td><button type="button" class="secondary" (click)="edit(batch)">Edit</button></td> }</tr> }
        @empty { <tr><td [attr.colspan]="canManage() ? 8 : 7">No court batches created yet.</td></tr> }
      </tbody></table></div>
    </section>
  `,
  styles: `:host{display:block}.page-head{display:flex;justify-content:space-between;align-items:center;gap:14px;margin:8px 0 18px}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}h1{font-size:30px;margin:0}.note{color:var(--mute)}.page-head .note{margin:4px 0}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.card h2{font-size:20px;margin:0 0 12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;align-items:end}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field input,.field select{width:100%;min-width:0}fieldset{grid-column:1/-1;border:1px solid var(--line);border-radius:7px;padding:10px 12px}legend{font-weight:700}.days{display:flex;gap:10px 18px;flex-wrap:wrap}.days label{display:flex;gap:5px;align-items:center}.actions{grid-column:1/-1;display:flex;gap:8px}.secondary{padding:8px 12px;background:var(--surf);border:1px solid var(--line);border-radius:6px;cursor:pointer}.section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.section-head h2{margin:0}.section-head p{margin:3px 0}.scroll{overflow:auto}table{min-width:750px}td{vertical-align:middle}.batch-link{color:var(--court);font-weight:700;text-decoration:none}.batch-link:hover{text-decoration:underline}.batch-link:focus-visible{outline:2px solid var(--court);outline-offset:3px}.err{color:#b42318}.success{color:#16804a}@media(max-width:600px){.page-head,.section-head{align-items:flex-start;flex-direction:column}}`,
})
export class MembershipBatches implements OnInit {
  protected readonly memberships = inject(MembershipsService);
  protected readonly store = inject(Store);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly weekdays = WEEKDAYS;
  protected readonly days = signal<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  protected readonly showForm = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected draft = this.blankDraft();

  ngOnInit() { this.load(); }
  protected canManage() { return ['Admin', 'Organizer', 'Manager', 'Receptionist'].includes(this.store.role()); }
  protected load() { this.memberships.listBatches().subscribe({ next: (rows) => this.memberships.batches.set(rows), error: (e) => this.error.set(this.message(e)) }); }
  protected dayNames(days: string) { return days.split(',').join(', '); }
  protected toggleDay(day: string, checked: boolean) { this.days.update((current) => checked ? WEEKDAYS.filter((value) => current.includes(value) || value === day) : current.filter((value) => value !== day)); }

  protected startCreate() {
    if (this.editingId()) { this.cancelEdit(); return; }
    this.draft = this.blankDraft(); this.days.set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']); this.showForm.set(!this.showForm()); this.clearMessages();
  }
  protected edit(batch: MembershipBatchRecord) {
    this.editingId.set(batch.id); this.showForm.set(true); this.clearMessages();
    this.days.set(batch.daysOfWeek.split(','));
    this.draft = { name: batch.name, court: batch.court, daysOfWeek: batch.daysOfWeek, startTime: batch.startTime.slice(0,5), endTime: batch.endTime.slice(0,5), capacity: batch.capacity, monthlyFee: Number(batch.monthlyFee), status: batch.status };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  protected cancelEdit() { this.editingId.set(null); this.showForm.set(false); this.draft = this.blankDraft(); this.clearMessages(); }

  protected async saveBatch() {
    if (!this.days().length) { this.error.set('Choose at least one day for this recurring court batch.'); return; }
    if (!(await this.confirmation.confirm(this.editingId() ? 'Save changes to this court batch?' : 'Create this court batch?'))) return;
    const input: MembershipBatchInput = { ...this.draft, daysOfWeek: this.days().join(',') };
    this.busy.set(true); this.clearMessages();
    const id = this.editingId();
    const request = id ? this.memberships.updateBatch(id, input) : this.memberships.createBatch(input);
    request.subscribe({
      next: () => { this.busy.set(false); this.success.set(id ? 'Court batch updated.' : 'Court batch created.'); this.cancelFormOnly(); this.load(); },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }
  private cancelFormOnly() { this.editingId.set(null); this.showForm.set(false); this.draft = this.blankDraft(); }
  private blankDraft(): MembershipBatchInput { return { name: '', court: 'Court 1', daysOfWeek: '', startTime: '06:00', endTime: '07:00', capacity: 20, monthlyFee: 0, status: 'Active' }; }
  private clearMessages() { this.error.set(''); this.success.set(''); }
  private message(error: any) { const text = error.error?.message; return Array.isArray(text) ? text.join(' ') : text || 'Could not save the court batch.'; }
}
