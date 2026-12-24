import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Store } from '../../core/store';
import { TournamentEvent, TournamentInput, TournamentsService } from '../../core/tournaments.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

const dateRules: ValidatorFn = (g): ValidationErrors | null => {
  const v = g.value;
  const e: ValidationErrors = {};
  if (v.startDate && v.endDate && v.endDate < v.startDate) e['endBeforeStart'] = true;
  if (v.startDate && v.registrationDeadline && v.registrationDeadline >= v.startDate) e['deadlineLate'] = true;
  return Object.keys(e).length ? e : null;
};

@Component({
  selector: 'app-tournament-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <h2>{{ id() ? 'Edit tournament' : 'New tournament' }}</h2>
    @if (readOnly()) { <p class="note">Your role can view tournaments but not change them.</p> }
    <form [formGroup]="form" (ngSubmit)="save()" style="margin-top:14px">
      <div class="card">
        <div class="grid">
          <label class="field">Name<input formControlName="name">@if (bad('name')) { <span class="err">Required.</span> }</label>
          <label class="field">Venue<input formControlName="venue">@if (bad('venue')) { <span class="err">Required.</span> }</label>
          <label class="field">Start date<input type="date" formControlName="startDate">@if (bad('startDate')) { <span class="err">Required.</span> }</label>
          <label class="field">End date<input type="date" formControlName="endDate">@if (bad('endDate')) { <span class="err">Required.</span> }</label>
          <label class="field">Registration deadline<input type="date" formControlName="registrationDeadline">@if (bad('registrationDeadline')) { <span class="err">Required.</span> }</label>
          <label class="field">Status
            <select formControlName="status"><option value="draft">Draft</option><option value="open">Open for registration</option></select>
          </label>
        </div>
        @if (form.errors?.['endBeforeStart']) { <p class="err">The end date cannot be before the start date.</p> }
        @if (form.errors?.['deadlineLate']) { <p class="err">The registration deadline must be before the start date.</p> }
      </div>

      <div class="card">
        <h3>Events</h3>
        <div formArrayName="events">
          @for (ev of events.controls; track ev; let i = $index) {
            <div class="grid ev" [formGroupName]="i">
              <label class="field">Event<select formControlName="name">@for (o of eventNames; track o) { <option>{{ o }}</option> }</select></label>
              <label class="field">Age group<select formControlName="ageGroup">@for (o of ageGroups; track o) { <option>{{ o }}</option> }</select></label>
              <label class="field">Match format<select formControlName="format"><option value="Knockout">Knockout</option><option value="RoundRobin">Round robin</option></select></label>
              <label class="field">Entry fee (₹)<input type="number" min="0" formControlName="entryFee">@if (badEv(i, 'entryFee')) { <span class="err">Enter 0 or more.</span> }</label>
              <label class="field">Maximum entries<input type="number" min="2" formControlName="maxEntries">@if (badEv(i, 'maxEntries')) { <span class="err">Enter 2 or more.</span> }</label>
              @if (id() && ev.controls.id.value) { <a class="btn alt" [routerLink]="['/tournaments',id(),'events',ev.controls.id.value,'draw']">Players and draw</a> }
              @if (!readOnly() && events.length > 1) { <button type="button" class="btn alt" (click)="removeEvent(i)">Remove event</button> }
            </div>
          }
        </div>
        @if (!readOnly()) { <div class="row add-event-actions"><button type="button" class="btn alt" (click)="addEvent()">Add event</button></div> }
      </div>

      @if (serverError()) { <p class="err">{{ serverError() }}</p> }
      <div class="row form-actions">
        <a class="btn alt" routerLink="/tournaments">Back to tournaments</a>
        @if (!readOnly()) { <button class="btn" type="submit">Save tournament</button> }
      </div>
    </form>
  `,
  styles: `
    .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    .add-event-actions,.form-actions{justify-content:flex-end}
    @media(max-width:600px){.grid{grid-template-columns:1fr}}
  `,
})
export class TournamentForm implements OnInit {
  readonly id = input<string>();
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly svc = inject(TournamentsService);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly confirmation = inject(ConfirmDialogService);

  protected readonly eventNames = ['Men’s singles', 'Women’s singles', 'Men’s doubles', 'Women’s doubles', 'Mixed doubles'];
  protected readonly ageGroups = ['Open', 'Under 13', 'Under 15', 'Under 17', 'Under 19', '35 and over'];
  protected readonly readOnly = computed(() => !this.store.canAdmin());
  protected readonly serverError = signal('');

  protected readonly form = this.fb.group(
    {
      name: ['', Validators.required],
      venue: ['', Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      registrationDeadline: ['', Validators.required],
      status: this.fb.control<'draft' | 'open'>('draft'),
      events: this.fb.array([this.newEvent()]),
    },
    { validators: dateRules },
  );
  protected get events() { return this.form.controls.events; }

  constructor() {
    effect(() => (this.readOnly() ? this.form.disable() : this.form.enable()));
  }

  ngOnInit() {
    const id = this.id();
    if (!id) return;
    this.svc.get(id).subscribe({
      next: (t) => {
        this.form.patchValue(t);
        this.events.clear();
        t.events.forEach((e) => this.events.push(this.newEvent(e)));
      },
      error: () => this.serverError.set('Could not load this tournament.'),
    });
  }

  private newEvent(e?: Partial<TournamentEvent>) {
    return this.fb.group({
      id: [e?.id ?? ''],
      name: [e?.name ?? 'Men’s singles', Validators.required],
      ageGroup: [e?.ageGroup ?? 'Open', Validators.required],
      format: [e?.format ?? 'Knockout'],
      entryFee: [e?.entryFee ?? 0, [Validators.required, Validators.min(0)]],
      maxEntries: [e?.maxEntries ?? 32, [Validators.required, Validators.min(2)]],
    });
  }

  protected async addEvent() {
    if (await this.confirmation.confirm('Add an event to this tournament?')) this.events.push(this.newEvent());
  }
  protected async removeEvent(i: number) {
    if (!(await this.confirmation.confirm('Remove this event from the tournament form? It will be deleted when you save the tournament.'))) return;
    this.events.removeAt(i);
  }
  protected bad(name: string) { const c = this.form.get(name); return !!c && c.invalid && c.touched; }
  protected badEv(i: number, name: string) { const c = this.events.at(i).get(name); return !!c && c.invalid && c.touched; }

  protected async save() {
    this.serverError.set('');
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    if (!(await this.confirmation.confirm(this.id() ? 'Save changes to this tournament?' : 'Create this tournament?'))) return;
    const v = this.form.getRawValue();
    const body: TournamentInput = { ...v, events: v.events.map((e) => ({ ...e, id: e.id || undefined })) };
    const id = this.id();
    (id ? this.svc.update(id, body) : this.svc.create(body)).subscribe({
      next: () => this.router.navigate(['/tournaments']),
      error: (e: HttpErrorResponse) => {
        const m = e.error?.message;
        this.serverError.set(Array.isArray(m) ? m.join(' ') : m || 'Could not save the tournament. Check that the API is running.');
      },
    });
  }
}
