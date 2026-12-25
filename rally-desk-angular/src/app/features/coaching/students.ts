import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CoachingEnrollmentInput, CoachingService } from '../../core/coaching.service';
import { PlayerInput, PlayerRecord, PlayersService } from '../../core/players.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

const blankStudent = (): PlayerInput => ({ name: '', email: '', phone: '', club: '', category: "Men's singles", ageGroup: 'Open', skillLevel: 'Beginner', playingHand: 'Right', membership: 'Active', coach: '', membershipExpiresAt: null });
const blankEnrollment = (): CoachingEnrollmentInput => ({ batchId: '', playerId: '', enrolledAt: new Date().toISOString().slice(0, 10), monthlyFee: 0, paymentStatus: 'Pending', notes: '' });

@Component({
  selector: 'app-coaching-students',
  imports: [FormsModule, DatePipe, DataGridDirective],
  template: `
    <header class="page-head"><div><p class="eyebrow">Coaching</p><h1>Students</h1><p class="note">Student profiles, batch assignments, coaching goals, and fee status.</p></div>
      @if (canManage()) { <button class="btn" (click)="showAdd.update(v => !v)">{{ showAdd() ? 'Close' : 'Add student' }}</button> }
    </header>
    @if (error()) { <p class="err">{{ error() }}</p> } @if (success()) { <p class="success">{{ success() }}</p> }
    @if (showAdd() && canManage()) {
      <section class="card add-card"><h2>Add student to coaching</h2>
        <div class="tabs"><button type="button" [class.selected]="mode() === 'existing'" (click)="mode.set('existing')">Existing player</button><button type="button" [class.selected]="mode() === 'new'" (click)="mode.set('new')">New student profile</button></div>
        @if (mode() === 'existing') {
          <form class="grid" (ngSubmit)="enrollExisting()">
            <label class="field">Student profile<select name="existingPlayer" [(ngModel)]="existing.playerId" required><option value="">Select player</option>@for (p of players.rows(); track p.id) { <option [value]="p.id">{{ p.name }} · {{ p.ageGroup }} · {{ p.phone || p.email || 'No contact' }}</option> }</select></label>
            <label class="field">Coaching batch<select name="existingBatch" [(ngModel)]="existing.batchId" required><option value="">Select batch</option>@for (b of activeBatches(); track b.id) { <option [value]="b.id">{{ b.name }} · {{ b.enrolled }}/{{ b.capacity }}</option> }</select></label>
            <label class="field">Start date<input name="existingDate" [(ngModel)]="existing.enrolledAt" type="date" required></label>
            <label class="field">Monthly fee<input name="existingFee" [(ngModel)]="existing.monthlyFee" type="number" min="0" step="0.01" required></label>
            <label class="field">Payment status<select name="existingPayment" [(ngModel)]="existing.paymentStatus"><option>Pending</option><option>Paid</option><option>Waived</option></select></label>
            <label class="field full">Coaching goals / notes<textarea name="existingNotes" [(ngModel)]="existing.notes" maxlength="500" rows="2"></textarea></label>
            <button class="btn" [disabled]="busy()">Enroll student</button>
          </form>
        } @else {
          <form class="grid" (ngSubmit)="createAndEnroll()">
            <label class="field">Full name<input name="studentName" [(ngModel)]="student.name" required maxlength="120"></label>
            <label class="field">Email<input name="studentEmail" [(ngModel)]="student.email" type="email" maxlength="254"></label>
            <label class="field">Phone<input name="studentPhone" [(ngModel)]="student.phone" type="tel" maxlength="30"></label>
            <label class="field">Club<input name="studentClub" [(ngModel)]="student.club" maxlength="120"></label>
            <label class="field">Age group<select name="studentAge" [(ngModel)]="student.ageGroup"><option>Open</option><option>U-13</option><option>U-15</option><option>U-17</option><option>35+</option><option>45+</option></select></label>
            <label class="field">Skill level<select name="studentLevel" [(ngModel)]="student.skillLevel"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
            <label class="field">Playing hand<select name="studentHand" [(ngModel)]="student.playingHand"><option>Right</option><option>Left</option></select></label>
            <label class="field">Coaching batch<select name="newBatch" [(ngModel)]="newEnrollment.batchId" required><option value="">Select batch</option>@for (b of activeBatches(); track b.id) { <option [value]="b.id">{{ b.name }} · {{ b.enrolled }}/{{ b.capacity }}</option> }</select></label>
            <label class="field">Start date<input name="newDate" [(ngModel)]="newEnrollment.enrolledAt" type="date" required></label>
            <label class="field">Monthly fee<input name="newFee" [(ngModel)]="newEnrollment.monthlyFee" type="number" min="0" step="0.01" required></label>
            <label class="field">Payment status<select name="newPayment" [(ngModel)]="newEnrollment.paymentStatus"><option>Pending</option><option>Paid</option><option>Waived</option></select></label>
            <label class="field full">Coaching goals / notes<textarea name="newNotes" [(ngModel)]="newEnrollment.notes" maxlength="500" rows="2"></textarea></label>
            <button class="btn" [disabled]="busy()">Create profile and enroll</button>
          </form>
        }
      </section>
    }

    <section class="card filters"><h2>Find students</h2><div class="filter-grid">
      <label class="field">Search<input name="studentSearch" [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Name, email, or phone"></label>
      <label class="field">Batch<select name="batchFilter" [ngModel]="batchFilter()" (ngModelChange)="batchFilter.set($event)"><option value="">All batches</option>@for (b of coaching.batches(); track b.id) { <option [value]="b.id">{{ b.name }}</option> }</select></label>
      <label class="field">Age group<select name="ageFilter" [ngModel]="ageFilter()" (ngModelChange)="ageFilter.set($event)"><option value="">All age groups</option>@for (age of ageGroups(); track age) { <option [value]="age">{{ age }}</option> }</select></label>
      <label class="field">Skill level<select name="skillFilter" [ngModel]="skillFilter()" (ngModelChange)="skillFilter.set($event)"><option value="">All skill levels</option>@for (skill of skillLevels(); track skill) { <option [value]="skill">{{ skill }}</option> }</select></label>
      <label class="field">Payment<select name="paymentFilter" [ngModel]="paymentFilter()" (ngModelChange)="paymentFilter.set($event)"><option value="">All payment statuses</option><option>Pending</option><option>Paid</option><option>Waived</option></select></label>
      <label class="field">Student status<select name="statusFilter" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)"><option value="">All students</option><option value="Active">Active</option><option value="Inactive">Inactive</option></select></label>
      <button class="secondary clear" type="button" (click)="clearFilters()">Clear filters</button>
    </div><p class="note count">Showing {{ filteredStudents().length }} of {{ allStudents().length }} enrollments</p></section>

    <div class="card scroll"><table appDataGrid><thead><tr><th>Student</th><th>Contact</th><th>Age group</th><th>Skill</th><th>Batch / coach</th><th>Schedule</th><th>Start date</th><th>Monthly fee</th><th>Payment</th><th>Status</th><th>Coaching goals / notes</th></tr></thead><tbody>
      @for (row of filteredStudents(); track row.id) { <tr [attr.data-created-at]="row.createdAt" [attr.data-record-id]="row.id" class="student-row" role="link" tabindex="0" (click)="openStudent(row.id)" (keydown.enter)="openStudent(row.id)"><td><strong>{{ row.student?.name || 'Profile unavailable' }}</strong><small>{{ row.student?.club || 'No club listed' }}</small></td><td>{{ row.student?.phone || '-' }}<small>{{ row.student?.email || '' }}</small></td><td>{{ row.student?.ageGroup || '-' }}</td><td>{{ row.student?.skillLevel || '-' }}</td><td>{{ row.batchName }}<small>{{ row.coach }}</small></td><td>{{ row.schedule }}</td><td>{{ row.enrolledAt | date:'mediumDate' }}</td><td>₹{{ row.monthlyFee }}</td><td><span class="payment" [class.paid]="row.paymentStatus === 'Paid'">{{ row.paymentStatus }}</span></td><td><span class="student-status" [class.inactive]="row.status !== 'Active'">{{ row.status === 'Active' ? 'Active' : 'Inactive' }}</span></td><td>{{ row.notes || '-' }}</td></tr> }
      @empty { <tr><td colspan="11">No coaching students match these filters.</td></tr> }
    </tbody></table></div>
  `,
  styles: `:host{display:block}.page-head{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:8px 0 18px}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}h1{font-size:30px;margin:0}.note{color:var(--mute)}.page-head .note{margin:4px 0}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.card h2{font-size:20px;margin:0 0 12px}.add-card .note{margin:0 0 12px}.tabs{display:flex;gap:8px;border-bottom:1px solid var(--line);margin-bottom:14px}.tabs button{background:none;border:0;color:var(--mute);padding:9px 12px;cursor:pointer;font:inherit}.tabs .selected{color:var(--court);font-weight:700;border-bottom:2px solid var(--court)}.grid,.filter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px;align-items:end}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field input,.field select,.field textarea{width:100%;min-width:0}.field textarea{font:inherit;border:1px solid var(--line);border-radius:6px;background:var(--surf);color:var(--ink);padding:8px}.full{grid-column:1/-1}.btn{justify-self:start}.filters{padding-bottom:12px}.clear{height:36px}.count{font-size:13px;margin:10px 0 0}.scroll{overflow:auto}table{min-width:1250px}td{vertical-align:top}td small{display:block;color:var(--mute)}.student-row{cursor:pointer}.student-row:hover{background:#f1f6f3}.student-row:focus-visible{outline:2px solid var(--court);outline-offset:-2px}.payment,.student-status{border-radius:12px;background:#f4e9ce;padding:3px 8px;font-size:12px}.payment.paid,.student-status{background:#e3f3d0}.student-status.inactive{background:#e8e9eb;color:#52616b}.err{color:#b42318}.success{color:#16804a}@media(max-width:620px){.page-head{align-items:flex-start;flex-direction:column}}`,
})
export class CoachingStudents implements OnInit {
  protected readonly coaching = inject(CoachingService);
  protected readonly players = inject(PlayersService);
  protected readonly store = inject(Store);
  private readonly confirmation = inject(ConfirmDialogService);
  private readonly router = inject(Router);
  protected readonly showAdd = signal(false);
  protected readonly mode = signal<'existing' | 'new'>('existing');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly search = signal('');
  protected readonly batchFilter = signal('');
  protected readonly ageFilter = signal('');
  protected readonly skillFilter = signal('');
  protected readonly paymentFilter = signal('');
  protected readonly statusFilter = signal('');
  protected readonly activeBatches = computed(() => this.coaching.batches().filter((batch) => batch.status === 'Active' && batch.enrolled < batch.capacity));
  protected readonly allStudents = computed(() => this.coaching.batches()
    .flatMap((batch) => batch.students.map((student) => ({ ...student, batchName: batch.name, coach: batch.coach, schedule: batch.schedule, student: student.student })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)));
  protected readonly ageGroups = computed(() => [...new Set(this.allStudents().map((row) => row.student?.ageGroup).filter((x): x is string => !!x))].sort());
  protected readonly skillLevels = computed(() => [...new Set(this.allStudents().map((row) => row.student?.skillLevel).filter((x): x is string => !!x))].sort());
  protected existing: CoachingEnrollmentInput = blankEnrollment();
  protected newEnrollment: CoachingEnrollmentInput = blankEnrollment();
  protected student: PlayerInput = blankStudent();

  ngOnInit() { this.reload(); }
  protected canManage() { return ['Admin', 'Organizer', 'Coach'].includes(this.store.role()); }
  protected filteredStudents() {
    const query = this.search().trim().toLowerCase();
    return this.allStudents().filter((row) => {
      const player = row.student;
      const matchesSearch = !query || [player?.name, player?.email, player?.phone, player?.club].some((value) => value?.toLowerCase().includes(query));
      const normalizedStatus = row.status === 'Active' ? 'Active' : 'Inactive';
      return matchesSearch && (!this.batchFilter() || row.batchId === this.batchFilter()) && (!this.ageFilter() || player?.ageGroup === this.ageFilter()) && (!this.skillFilter() || player?.skillLevel === this.skillFilter()) && (!this.paymentFilter() || row.paymentStatus === this.paymentFilter()) && (!this.statusFilter() || normalizedStatus === this.statusFilter());
    });
  }
  protected clearFilters() { this.search.set(''); this.batchFilter.set(''); this.ageFilter.set(''); this.skillFilter.set(''); this.paymentFilter.set(''); this.statusFilter.set(''); }
  protected openStudent(enrollmentId: string) { this.router.navigate(['/ops/coaching/students', enrollmentId]); }

  protected enrollExisting() {
    this.submitEnrollment(this.existing, () => { this.existing = blankEnrollment(); this.showAdd.set(false); });
  }
  protected async createAndEnroll() {
    if (!(await this.confirmation.confirm('Create this student profile and enroll them in the selected batch?'))) return;
    this.error.set(''); this.success.set(''); this.busy.set(true);
    this.players.create(this.student).subscribe({
      next: (player) => this.coaching.enroll({ ...this.newEnrollment, playerId: player.id, monthlyFee: Number(this.newEnrollment.monthlyFee) }).subscribe({
        next: () => { this.student = blankStudent(); this.newEnrollment = blankEnrollment(); this.showAdd.set(false); this.finish('Student profile created and enrolled.'); },
        error: (e) => { this.busy.set(false); this.error.set(this.message(e)); this.reload(); },
      }),
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }
  private async submitEnrollment(input: CoachingEnrollmentInput, reset: () => void) {
    if (!(await this.confirmation.confirm('Enroll this student in the selected coaching batch?'))) return;
    this.error.set(''); this.success.set(''); this.busy.set(true);
    this.coaching.enroll({ ...input, monthlyFee: Number(input.monthlyFee) }).subscribe({
      next: () => { reset(); this.finish('Student enrolled in the coaching batch.'); },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }
  private finish(message: string) { this.busy.set(false); this.success.set(message); this.reload(); }
  private reload() { this.coaching.load(); this.players.load(); }
  private message(error: any) { const text = error.error?.message; return Array.isArray(text) ? text.join(' ') : text || 'The request could not be completed.'; }
}
