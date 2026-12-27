import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MemberDetail, MemberPaymentInput, MemberPaymentRecord, MembershipsService } from '../../core/memberships.service';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

@Component({
  selector: 'app-member-detail',
  imports: [FormsModule, DatePipe, DecimalPipe, RouterLink, DataGridDirective],
  template: `
    <header class="head"><div><a routerLink="/members">← Members</a><p class="eyebrow">Court membership</p><h1>{{ member()?.player?.name || 'Member details' }}</h1><p class="muted">View profile, batch information, and monthly payment history.</p></div>@if(member(); as m){<a class="edit-link" [routerLink]="['/members', m.id, 'edit']">Edit member</a>}</header>
    @if(error()){<p class="error">{{error()}}</p>} @if(success()){<p class="success">{{success()}}</p>}
    @if(member(); as m){
      <section class="cards">
        <article class="card"><h2>Member information</h2><dl><dt>Email</dt><dd>{{m.player.email || '—'}}</dd><dt>Phone</dt><dd>{{m.player.phone || '—'}}</dd><dt>Club</dt><dd>{{m.player.club || '—'}}</dd><dt>Category / age</dt><dd>{{m.player.category}} · {{m.player.ageGroup}}</dd><dt>Skill / hand</dt><dd>{{m.player.skillLevel}} · {{m.player.playingHand}}</dd><dt>Member status</dt><dd>{{m.status}}</dd></dl></article>
        <article class="card"><h2>Recurring court batch</h2><dl><dt>Batch</dt><dd>{{m.batch.name}}</dd><dt>Court / days</dt><dd>{{m.batch.court}} · {{m.batch.daysOfWeek}}</dd><dt>Time</dt><dd>{{m.batch.startTime.slice(0,5)}}–{{m.batch.endTime.slice(0,5)}}</dd><dt>Membership period</dt><dd>{{m.joinedAt | date:'mediumDate'}} – {{m.expiresAt ? (m.expiresAt | date:'mediumDate') : 'No expiry'}}</dd><dt>Monthly fee</dt><dd>₹{{m.monthlyFee | number:'1.2-2'}}</dd><dt>Notes</dt><dd>{{m.notes || '—'}}</dd></dl></article>
      </section>
      <section class="card"><div class="section-head"><div><h2>Monthly payment history</h2><p class="muted">Record late payments against their due month or mark future months as paid in advance.</p></div></div>
        <form class="payment-form" (ngSubmit)="savePayment()">
          <label>Billing month<input type="month" name="billingMonth" [(ngModel)]="draft.billingMonth" required></label>
          <label>Amount<input type="number" name="amount" [(ngModel)]="draft.amount" min="0" step="0.01" required></label>
          <label>Status<select name="paymentStatus" [(ngModel)]="draft.paymentStatus"><option>Pending</option><option>Paid</option><option>Overdue</option><option>Waived</option></select></label>
          @if(draft.paymentStatus === 'Paid'){<label>Paid on<input type="date" name="paidAt" [(ngModel)]="draft.paidAt" required></label>}
          <label class="note-field">Note<input name="note" [(ngModel)]="draft.note" maxlength="500" placeholder="Late payment, advance, receipt reference…"></label>
          <div class="form-actions"><button class="btn" [disabled]="busy()">{{busy() ? 'Saving…' : 'Save month payment'}}</button><button type="button" class="secondary" (click)="resetDraft()">New month</button></div>
        </form>
        <div class="table-wrap"><table appDataGrid><thead><tr><th>Billing month</th><th>Due date</th><th>Amount</th><th>Status</th><th>Paid on</th><th>Note</th><th>Updated by</th><th></th></tr></thead><tbody>
          @for(p of m.payments; track p.id){<tr [attr.data-created-at]="p.recordedAt" [attr.data-record-id]="p.id"><td>{{p.billingMonth}}</td><td>{{p.dueDate | date:'mediumDate'}}</td><td>₹{{p.amount | number:'1.2-2'}}</td><td><span class="badge" [class.paid]="p.paymentStatus === 'Paid'">{{p.paymentStatus}}</span></td><td>{{p.paidAt ? (p.paidAt | date:'mediumDate') : '—'}}</td><td>{{p.note || '—'}}</td><td>{{p.recordedBy}}</td><td><button type="button" class="secondary" (click)="editPayment(p)">Update</button></td></tr>}
          @empty {<tr><td colspan="8">No monthly payment records yet.</td></tr>}
        </tbody></table></div>
      </section>
    } @else if(!busy()){<section class="card">Member record could not be loaded.</section>}
  `,
  styles: `:host{display:block}.head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin:8px 0 18px}.head a{color:var(--court);text-decoration:none;font-weight:700}.head .edit-link{padding:8px 12px;border:1px solid var(--line);border-radius:6px;white-space:nowrap}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:12px 0 4px}h1{font-size:30px;margin:0}.muted{color:var(--mute);margin:5px 0}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.card h2{font-size:19px;margin:0 0 12px}dl{display:grid;grid-template-columns:130px 1fr;gap:8px 12px;margin:0}dt{color:var(--mute)}dd{margin:0;font-weight:600}.section-head{margin-bottom:14px}.payment-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;align-items:end;margin-bottom:18px}.payment-form label{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.payment-form input,.payment-form select{min-width:0;width:100%}.note-field{grid-column:span 2}.form-actions{display:flex;gap:8px}.secondary{padding:8px 12px;background:var(--surf);border:1px solid var(--line);border-radius:6px;cursor:pointer}.table-wrap{overflow:auto}table{width:100%;min-width:900px;border-collapse:collapse}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:top}.badge{display:inline-block;padding:3px 9px;border-radius:12px;background:#f4e9ce;font-size:12px}.badge.paid{background:#e3f3d0}.error{color:#b42318}.success{color:#16804a}@media(max-width:620px){.head{flex-direction:column}.note-field{grid-column:1/-1}.form-actions{grid-column:1/-1}}`,
})
export class MemberDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(MembershipsService);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly member = signal<MemberDetail | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected draft: MemberPaymentInput = this.blank();
  private memberId = '';
  ngOnInit() { this.memberId = this.route.snapshot.paramMap.get('id') ?? ''; this.load(); }
  protected editPayment(payment: MemberPaymentRecord) {
    this.draft = { billingMonth: payment.billingMonth, amount: Number(payment.amount), paymentStatus: payment.paymentStatus, paidAt: payment.paidAt?.slice(0,10) ?? '', note: payment.note };
    this.error.set(''); this.success.set('');
  }
  protected resetDraft() { this.draft = this.blank(); this.error.set(''); this.success.set(''); }
  protected async savePayment() {
    if (!(await this.confirmation.confirm(`Save the payment for ${this.draft.billingMonth}?`))) return;
    this.busy.set(true); this.error.set(''); this.success.set('');
    this.service.updateMemberPayment(this.memberId, { ...this.draft, amount: Number(this.draft.amount), paidAt: this.draft.paymentStatus === 'Paid' ? (this.draft.paidAt || new Date().toISOString().slice(0,10)) : null }).subscribe({
      next: (member) => { this.member.set(member); this.busy.set(false); this.success.set(`Payment for ${this.draft.billingMonth} updated.`); this.resetDraft(); },
      error: (e) => { this.busy.set(false); const message = e.error?.message; this.error.set(Array.isArray(message) ? message.join(' ') : message || 'Could not update member payment.'); },
    });
  }
  private load() {
    this.busy.set(true);
    this.service.getMember(this.memberId).subscribe({ next: (member) => { this.member.set(member); this.draft = { ...this.blank(), amount: Number(member.monthlyFee) }; this.busy.set(false); }, error: (e) => { this.busy.set(false); const message = e.error?.message; this.error.set(Array.isArray(message) ? message.join(' ') : message || 'Could not load member details.'); } });
  }
  private blank(): MemberPaymentInput { return { billingMonth: new Date().toISOString().slice(0,7), amount: Number(this.member()?.monthlyFee ?? 0), paymentStatus: 'Pending', paidAt: '', note: '' }; }
}
