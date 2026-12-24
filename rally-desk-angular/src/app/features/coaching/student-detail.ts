import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CoachingService, CoachingStudentDetail as CoachingStudentRecord } from '../../core/coaching.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

@Component({
  selector: 'app-coaching-student-detail',
  imports: [FormsModule, RouterLink, DatePipe, DecimalPipe, DataGridDirective],
  template: `
    <a class="back" routerLink="/ops/coaching/students">← Back to students</a>
    @if (error()) { <p class="err">{{ error() }}</p> }
    @if (student(); as record) {
      <header class="page-head"><div><p class="eyebrow">Coaching student</p><h1>{{ record.student?.name || 'Student details' }}</h1><p class="note">{{ record.batch?.name || 'Batch unavailable' }} · {{ record.batch?.coach || 'No coach listed' }}</p></div><div class="head-actions"><span class="student-status" [class.inactive]="record.status !== 'Active'">{{ record.status === 'Active' ? 'Active' : 'Inactive' }}</span><span class="payment" [class.paid]="record.paymentStatus === 'Paid'">Payment: {{ record.paymentStatus }}</span>@if (canManage()) { <button class="btn" [class.alt]="record.status === 'Active'" [disabled]="busy()" (click)="updateStatus(record)">{{ record.status === 'Active' ? 'Deactivate student' : 'Activate student' }}</button> }</div></header>
      @if (message()) { <p class="success">{{ message() }}</p> }
      <section class="detail-grid">
        <article class="card"><h2>Student information</h2><dl>
          <dt>Email</dt><dd>{{ record.student?.email || 'Not provided' }}</dd><dt>Phone</dt><dd>{{ record.student?.phone || 'Not provided' }}</dd>
          <dt>Club</dt><dd>{{ record.student?.club || 'Not provided' }}</dd><dt>Age group</dt><dd>{{ record.student?.ageGroup || 'Not provided' }}</dd>
          <dt>Skill level</dt><dd>{{ record.student?.skillLevel || 'Not provided' }}</dd><dt>Playing hand</dt><dd>{{ record.student?.playingHand || 'Not provided' }}</dd>
          <dt>Player category</dt><dd>{{ record.student?.category || 'Not provided' }}</dd><dt>Membership</dt><dd>{{ record.student?.membership || 'Not provided' }}</dd>
        </dl></article>
        <article class="card"><h2>Coaching information</h2><dl>
          <dt>Batch</dt><dd>{{ record.batch?.name || '-' }}</dd><dt>Coach</dt><dd>{{ record.batch?.coach || '-' }}</dd>
          <dt>Schedule</dt><dd>{{ record.batch?.schedule || '-' }}</dd><dt>Enrolled since</dt><dd>{{ record.enrolledAt | date:'mediumDate' }}</dd>
          <dt>Monthly fee</dt><dd>₹{{ record.monthlyFee | number:'1.2-2' }}</dd><dt>Enrollment</dt><dd>{{ record.status }}</dd>
          <dt>Goals / notes</dt><dd>{{ record.notes || 'No coaching notes recorded.' }}</dd>
        </dl></article>
      </section>

      @if (canManage() && record.status === 'Active') {
        <section class="card"><h2>Record payment update</h2><p class="note">Payment status changes are saved to the student’s payment history.</p>
          <form class="payment-form" (ngSubmit)="savePayment(record)">
            <label class="field">Status<select name="paymentStatus" [(ngModel)]="paymentDraft.paymentStatus"><option>Pending</option><option>Paid</option><option>Waived</option></select></label>
            <label class="field">Amount received<input name="amount" [(ngModel)]="paymentDraft.amount" type="number" min="0" step="0.01" required></label>
            <label class="field note-field">Note<input name="note" [(ngModel)]="paymentDraft.note" maxlength="255" placeholder="Receipt reference or details"></label>
            <button class="btn" [disabled]="busy()">{{ busy() ? 'Saving…' : 'Save payment update' }}</button>
          </form>
        </section>
      }

      <section class="card"><div class="section-head"><div><h2>Payment history</h2><p class="note">Latest payment status: <strong>{{ record.paymentStatus }}</strong></p></div></div>
        <div class="scroll"><table appDataGrid><thead><tr><th>Date</th><th>Status</th><th>Amount received</th><th>Note</th><th>Recorded by</th></tr></thead><tbody>
          @for (entry of record.paymentHistory; track entry.id) { <tr><td>{{ entry.recordedAt | date:'medium' }}</td><td>{{ entry.paymentStatus }}</td><td>₹{{ entry.amount | number:'1.2-2' }}</td><td>{{ entry.note || '-' }}</td><td>{{ entry.recordedBy }}</td></tr> }
          @empty { <tr><td colspan="5">No payment history has been recorded for this enrollment.</td></tr> }
        </tbody></table></div>
      </section>
    } @else if (!loading() && !error()) { <p class="note">Loading student information…</p> }
  `,
  styles: `:host{display:block}.back{display:inline-block;margin:4px 0 16px;color:var(--court);text-decoration:none;font-weight:600}.page-head{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:18px}.head-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}h1{font-size:30px;margin:0}.note{color:var(--mute);margin:4px 0}.payment,.student-status{border-radius:14px;background:#f4e9ce;padding:6px 12px;font-weight:700;white-space:nowrap}.payment.paid,.student-status{background:#e3f3d0}.student-status.inactive{background:#e8e9eb;color:#52616b}.detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.card h2{font-size:20px;margin:0 0 12px}dl{display:grid;grid-template-columns:minmax(115px, .8fr) 1.2fr;gap:9px 12px;margin:0}dt{font-size:13px;color:var(--mute)}dd{margin:0;font-weight:600;overflow-wrap:anywhere}.payment-form{display:grid;grid-template-columns:180px 180px minmax(200px,1fr) auto;gap:12px;align-items:end;margin-top:14px}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field input,.field select{width:100%;min-width:0}.btn{height:36px}.section-head{display:flex;justify-content:space-between;align-items:center}.section-head h2{margin-bottom:0}.scroll{overflow:auto}table{min-width:700px}.err{color:#b42318}.success{color:#16804a}@media(max-width:850px){.payment-form{grid-template-columns:repeat(2,minmax(0,1fr))}.note-field{grid-column:1/-1}}@media(max-width:620px){.detail-grid{grid-template-columns:1fr}.payment-form{grid-template-columns:1fr}.note-field{grid-column:auto}.page-head{align-items:flex-start;flex-direction:column}}`,
})
export class CoachingStudentDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(CoachingService);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly store = inject(Store);
  protected readonly student = signal<CoachingStudentRecord | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected paymentDraft: { paymentStatus: 'Pending' | 'Paid' | 'Waived'; amount: number; note: string } = { paymentStatus: 'Pending', amount: 0, note: '' };
  private enrollmentId = '';

  ngOnInit() {
    this.enrollmentId = this.route.snapshot.paramMap.get('enrollmentId') ?? '';
    this.load();
  }
  protected canManage() { return ['Admin', 'Organizer', 'Coach'].includes(this.store.role()); }

  protected async updateStatus(record: CoachingStudentRecord) {
    const status = record.status === 'Active' ? 'Inactive' : 'Active';
    if (!(await this.confirmation.confirm(`${status === 'Active' ? 'Activate' : 'Deactivate'} this student?`))) return;
    this.busy.set(true); this.error.set(''); this.message.set('');
    this.api.updateStudentStatus(record.id, status).subscribe({
      next: (updated) => { this.student.set(updated); this.busy.set(false); this.message.set(`Student ${status.toLowerCase()}.`); },
      error: (e) => { this.busy.set(false); this.error.set(this.errorMessage(e)); },
    });
  }

  protected async savePayment(record: CoachingStudentRecord) {
    if (!(await this.confirmation.confirm('Save this payment update?'))) return;
    this.busy.set(true); this.error.set(''); this.message.set('');
    this.api.updatePayment(record.id, { ...this.paymentDraft, amount: Number(this.paymentDraft.amount) }).subscribe({
      next: (updated) => {
        this.student.set(updated);
        this.paymentDraft = { paymentStatus: updated.paymentStatus, amount: Number(updated.monthlyFee), note: '' };
        this.busy.set(false); this.message.set('Payment status and history updated.');
      },
      error: (e) => { this.busy.set(false); this.error.set(this.errorMessage(e)); },
    });
  }

  private load() {
    this.loading.set(true);
    this.api.student(this.enrollmentId).subscribe({
      next: (record) => { this.student.set(record); this.paymentDraft = { paymentStatus: record.paymentStatus, amount: Number(record.monthlyFee), note: '' }; this.loading.set(false); },
      error: (e) => { this.error.set(this.errorMessage(e)); this.loading.set(false); },
    });
  }
  private errorMessage(error: any) { const text = error.error?.message; return Array.isArray(text) ? text.join(' ') : text || 'Could not load or update this student record.'; }
}
