import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MembershipsService, MemberRecord, MembershipPaymentSummary } from '../../core/memberships.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';

@Component({
  selector: 'app-members',
  imports: [FormsModule, DatePipe, RouterLink, DataGridDirective],
  template: `
    <header class="page-head"><div><p class="eyebrow">Court membership</p><h1>Members</h1><p class="note">Manage member profiles, recurring court batches, membership dates, and fee status.</p></div>
      @if (canManage()) { <a class="btn" [routerLink]="['/members/new']" [queryParams]="batchFilter() ? { batchId: batchFilter() } : null">Create member</a> }
    </header>
    @if (error()) { <p class="err">{{ error() }}</p> }
    @if (store.role() === 'Admin') {
      <section class="card payment-report">
        <div class="report-head">
          <div><h2>Subscription payments</h2><p class="note">Paid subscriptions and outstanding dues by billing month and year.</p></div>
          <label class="field">Monthly report year
            <select name="reportYear" [ngModel]="reportYear()" (ngModelChange)="reportYear.set($event)">
              @for (year of reportYears(); track year) { <option [value]="year">{{ year }}</option> }
            </select>
          </label>
        </div>
        @if (reportLoading()) { <p class="note">Loading payment report…</p> }
        @else if (reportError()) { <p class="err">{{ reportError() }}</p> }
        @else if (paymentReport(); as report) {
          <div class="summary-cards">
            <article><span>Members paid in {{ reportYear() }}</span><strong>{{ selectedYearSummary()?.paidMemberCount || '0' }}</strong><small>₹{{ formatAmount(selectedYearSummary()?.paidAmount) }} collected</small></article>
            <article><span>Members with dues in {{ reportYear() }}</span><strong>{{ selectedYearSummary()?.pendingMemberCount || '0' }}</strong><small>₹{{ formatAmount(selectedYearSummary()?.pendingAmount) }} pending / overdue</small></article>
          </div>
          <div class="payment-charts">
            <section class="chart-panel">
              <h3>Monthly totals · {{ reportYear() }}</h3>
              <div class="bar-chart monthly-chart" role="img" aria-label="Monthly paid and outstanding subscription amounts">
                @for (row of monthlyChart(); track row.period) {
                  <div class="bar-group">
                    <small class="bar-count" [title]="row.paidMemberCount + ' paid, ' + row.pendingMemberCount + ' with dues'">{{ row.paidMemberCount }}/{{ row.pendingMemberCount }}</small>
                    <div class="bar-plot">
                      <div class="bar paid" [style.height.%]="row.paidPercent" [title]="'Paid ₹' + formatAmount(row.paidAmount)"></div>
                      <div class="bar pending" [style.height.%]="row.pendingPercent" [title]="'Due ₹' + formatAmount(row.pendingAmount)"></div>
                    </div>
                    <strong class="bar-label">{{ row.label }}</strong>
                  </div>
                }
              </div>
              <details class="chart-data"><summary>View monthly amounts and member counts</summary>
                <div class="scroll"><table><thead><tr><th>Month</th><th>Paid members</th><th>Paid amount</th><th>Members with dues</th><th>Due amount</th></tr></thead><tbody>
                  @for (row of monthlyChart(); track row.period) { <tr><td>{{ row.label }}</td><td>{{ row.paidMemberCount }}</td><td>₹{{ formatAmount(row.paidAmount) }}</td><td>{{ row.pendingMemberCount }}</td><td>₹{{ formatAmount(row.pendingAmount) }}</td></tr> }
                </tbody></table></div>
              </details>
            </section>
            <section class="chart-panel">
              <h3>Yearly totals</h3>
              <div class="bar-chart yearly-chart" role="img" aria-label="Yearly paid and outstanding subscription amounts">
                @for (row of yearlyChart(); track row.period) {
                  <div class="bar-group">
                    <small class="bar-count" [title]="row.paidMemberCount + ' paid, ' + row.pendingMemberCount + ' with dues'">{{ row.paidMemberCount }}/{{ row.pendingMemberCount }}</small>
                    <div class="bar-plot">
                      <div class="bar paid" [style.height.%]="row.paidPercent" [title]="'Paid ₹' + formatAmount(row.paidAmount)"></div>
                      <div class="bar pending" [style.height.%]="row.pendingPercent" [title]="'Due ₹' + formatAmount(row.pendingAmount)"></div>
                    </div>
                    <strong class="bar-label">{{ row.label }}</strong>
                  </div>
                }
              </div>
              @if (yearlyChart().length) {
                <details class="chart-data"><summary>View yearly amounts and member counts</summary>
                  <div class="scroll"><table><thead><tr><th>Year</th><th>Paid members</th><th>Paid amount</th><th>Members with dues</th><th>Due amount</th></tr></thead><tbody>
                    @for (row of yearlyChart(); track row.period) { <tr><td>{{ row.label }}</td><td>{{ row.paidMemberCount }}</td><td>₹{{ formatAmount(row.paidAmount) }}</td><td>{{ row.pendingMemberCount }}</td><td>₹{{ formatAmount(row.pendingAmount) }}</td></tr> }
                  </tbody></table></div>
                </details>
              } @else { <p class="note">No yearly subscription records yet.</p> }
            </section>
          </div>
          <p class="report-legend"><span class="legend-paid"></span> Paid amount <span class="legend-pending"></span> Pending / overdue amount · Counts above bars are paid / with dues. Waived installments are excluded.</p>
        }
      </section>
    }
    <section class="card filters"><h2>Member list</h2><div class="filter-grid">
      <label class="field">Search<input name="search" [ngModel]="search()" (ngModelChange)="search.set($event)" placeholder="Name, email, phone, or club"></label>
      <label class="field">Court batch<select name="batchFilter" [ngModel]="batchFilter()" (ngModelChange)="batchFilter.set($event)"><option value="">All batches</option>@for (batch of memberships.batches(); track batch.id) { <option [value]="batch.id">{{ batch.name }}</option> }</select></label>
      <label class="field">Join month<select name="joinMonthFilter" [ngModel]="joinMonthFilter()" (ngModelChange)="joinMonthFilter.set($event)"><option value="">All months</option>@for (month of months; track month.value) { <option [value]="month.value">{{ month.label }}</option> }</select></label>
      <label class="field">Join year<select name="joinYearFilter" [ngModel]="joinYearFilter()" (ngModelChange)="joinYearFilter.set($event)"><option value="">All years</option>@for (year of years; track year) { <option [value]="year">{{ year }}</option> }</select></label>
      <label class="field">Payment status<select name="paymentFilter" [ngModel]="paymentFilter()" (ngModelChange)="paymentFilter.set($event)"><option value="">All statuses</option><option>Pending</option><option>Paid</option><option>Overdue</option><option>Waived</option></select></label>
      <label class="field">Membership status<select name="statusFilter" [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)"><option value="">All members</option><option>Active</option><option>Inactive</option></select></label>
      <button type="button" class="secondary" (click)="clearFilters()">Clear filters</button>
    </div><p class="note count">Showing {{ filteredMembers().length }} of {{ members().length }} members</p></section>

    <section class="card scroll"><table appDataGrid><thead><tr><th>Member</th><th>Contact</th><th>Age / skill</th><th>Court batch</th><th>Recurring time</th><th>Membership dates</th><th>Monthly fee</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      @for (member of filteredMembers(); track member.id) { <tr [attr.data-created-at]="member.createdAt" [attr.data-record-id]="member.id"><td><a [routerLink]="['/members', member.id]" class="member-link"><strong>{{ member.player.name }}</strong></a><small>{{ member.player.club || 'No club' }}</small></td><td>{{ member.player.phone || '-' }}<small>{{ member.player.email || '' }}</small></td><td>{{ member.player.ageGroup }} · {{ member.player.skillLevel }}</td><td>{{ member.batch.name }}<small>{{ member.batch.court }} · {{ member.batch.daysOfWeek }}</small></td><td>{{ member.batch.startTime.slice(0,5) }}–{{ member.batch.endTime.slice(0,5) }}</td><td>{{ member.joinedAt | date:'mediumDate' }}<small>Expires {{ member.expiresAt ? (member.expiresAt | date:'mediumDate') : 'No expiry' }}</small></td><td>₹{{ member.monthlyFee }}</td><td><span class="badge" [class.paid]="member.paymentStatus === 'Paid'">{{ member.paymentStatus }}</span></td><td><span class="badge" [class.inactive]="member.status === 'Inactive'">{{ member.status }}</span></td><td><a [routerLink]="['/members', member.id]" class="secondary">View</a> <a [routerLink]="['/members', member.id, 'edit']" [queryParams]="batchFilter() ? { batchId: batchFilter() } : null" class="secondary">Edit</a></td></tr> }
      @empty { <tr><td colspan="10">No members match these filters.</td></tr> }
    </tbody></table></section>
  `,
  styles: `:host{display:block}.page-head{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:8px 0 18px}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}h1{font-size:30px;margin:0}.note{color:var(--mute)}.page-head .note{margin:4px 0}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.card h2{font-size:20px;margin:0 0 12px}.filter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;align-items:end}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field input,.field select{width:100%;min-width:0}.secondary{padding:8px 12px;background:var(--surf);border:1px solid var(--line);border-radius:6px;cursor:pointer;text-decoration:none}.filters{padding-bottom:12px}.count{font-size:13px;margin:10px 0 0}.scroll{overflow:auto}table{min-width:1250px}td{vertical-align:top}td small{display:block;color:var(--mute)}.badge{display:inline-block;padding:3px 9px;border-radius:12px;background:#f4e9ce;font-size:12px}.badge.paid{background:#e3f3d0}.badge.inactive{background:#e8e9eb;color:#52616b}.err{color:#b42318}.report-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px}.report-head .note{margin:0 0 10px}.report-head .field{min-width:140px}.summary-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:6px 0 12px}.summary-cards article{display:grid;gap:2px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}.summary-cards article span,.summary-cards article small{color:var(--mute);font-size:12px}.summary-cards article strong{font-size:20px}.payment-charts{display:grid;grid-template-columns:1fr;gap:14px}.chart-panel{min-width:0}.chart-panel h3{font-size:15px;margin:0 0 7px}.bar-chart{display:flex;align-items:stretch;gap:7px;overflow-x:auto;padding:5px 0 0;border-bottom:1px solid var(--line)}.monthly-chart{min-width:680px}.yearly-chart{min-width:360px}.bar-group{flex:1;min-width:42px;display:grid;grid-template-rows:16px 130px 19px;text-align:center}.yearly-chart .bar-group{min-width:62px}.bar-count{color:var(--mute);font-size:10px;line-height:16px}.bar-plot{height:130px;display:flex;align-items:flex-end;justify-content:center;gap:4px;background:repeating-linear-gradient(to top,transparent 0,transparent 31px,var(--line) 32px);border-bottom:1px solid var(--line)}.bar{width:14px;min-height:0;border-radius:3px 3px 0 0}.bar.paid,.legend-paid{background:#18845b}.bar.pending,.legend-pending{background:#d59a28}.bar-label{font-size:11px;line-height:19px}.chart-data{margin-top:7px;font-size:12px}.chart-data summary{color:var(--court);cursor:pointer;font-weight:650}.chart-data table{min-width:600px}.report-legend{display:flex;align-items:center;gap:7px;color:var(--mute);font-size:11px;margin:10px 0 0}.legend-paid,.legend-pending{width:9px;height:9px;border-radius:50%;display:inline-block}.report-legend .legend-pending{margin-left:8px}@media(max-width:620px){.page-head,.report-head{align-items:flex-start;flex-direction:column}.summary-cards{grid-template-columns:repeat(2,minmax(0,1fr))}.bar-group{min-width:40px}}`,
})
export class Members implements OnInit {
  protected readonly memberships = inject(MembershipsService);
  protected readonly store = inject(Store);
  private readonly route = inject(ActivatedRoute);
  protected readonly members = signal<MemberRecord[]>([]);
  protected readonly error = signal('');
  protected readonly search = signal('');
  protected readonly batchFilter = signal('');
  protected readonly joinMonthFilter = signal('');
  protected readonly joinYearFilter = signal('');
  protected readonly paymentFilter = signal('');
  protected readonly statusFilter = signal('');
  protected readonly paymentReport = signal<MembershipPaymentSummary | null>(null);
  protected readonly reportLoading = signal(false);
  protected readonly reportError = signal('');
  protected readonly reportYear = signal(String(new Date().getFullYear()));
  protected readonly reportYears = computed(() => {
    const years = this.paymentReport()?.yearly.map((row) => row.period) ?? [];
    return [...new Set([...years, String(new Date().getFullYear())])].sort((a, b) => b.localeCompare(a));
  });
  protected readonly selectedYearSummary = computed(() => this.paymentReport()?.yearly.find((row) => row.period === this.reportYear()));
  protected readonly monthlyChart = computed(() => {
    const months = this.paymentReport()?.monthly.filter((row) => row.period.startsWith(`${this.reportYear()}-`)) ?? [];
    const byMonth = new Map(months.map((row) => [row.period, row]));
    const values = Array.from({ length: 12 }, (_, index) => {
      const period = `${this.reportYear()}-${String(index + 1).padStart(2, '0')}`;
      const row = byMonth.get(period);
      return {
        period, label: this.months[index].label.slice(0, 3),
        paidMemberCount: Number(row?.paidMemberCount ?? 0), paidAmount: Number(row?.paidAmount ?? 0),
        pendingMemberCount: Number(row?.pendingMemberCount ?? 0), pendingAmount: Number(row?.pendingAmount ?? 0),
      };
    });
    const max = Math.max(1, ...values.flatMap((row) => [row.paidAmount, row.pendingAmount]));
    return values.map((row) => ({ ...row, paidPercent: row.paidAmount / max * 100, pendingPercent: row.pendingAmount / max * 100 }));
  });
  protected readonly yearlyChart = computed(() => {
    const values = (this.paymentReport()?.yearly ?? []).map((row) => ({
      period: row.period, label: row.period, paidMemberCount: Number(row.paidMemberCount), paidAmount: Number(row.paidAmount),
      pendingMemberCount: Number(row.pendingMemberCount), pendingAmount: Number(row.pendingAmount),
    }));
    const max = Math.max(1, ...values.flatMap((row) => [row.paidAmount, row.pendingAmount]));
    return values.map((row) => ({ ...row, paidPercent: row.paidAmount / max * 100, pendingPercent: row.pendingAmount / max * 100 }));
  });
  protected readonly months = Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1).padStart(2, '0'), label: new Date(2000, index, 1).toLocaleString('en', { month: 'long' }) }));
  protected readonly years = Array.from({ length: 12 }, (_, index) => String(new Date().getFullYear() - 10 + index));
  ngOnInit() {
    const batchId = this.route.snapshot.queryParamMap.get('batchId');
    if (batchId) this.batchFilter.set(batchId);
    this.reload();
  }
  protected canManage() { return ['Admin', 'Organizer', 'Manager', 'Receptionist'].includes(this.store.role()); }
  protected filteredMembers() {
    const query = this.search().trim().toLowerCase();
    return this.members().filter((member) => {
      const player = member.player;
      const matches = !query || [player.name, player.email, player.phone, player.club].some((value) => value?.toLowerCase().includes(query));
      const joinedMonth = member.joinedAt.slice(5, 7);
      const joinedYear = member.joinedAt.slice(0, 4);
      return matches && (!this.batchFilter() || member.batchId === this.batchFilter())
        && (!this.joinMonthFilter() || joinedMonth === this.joinMonthFilter())
        && (!this.joinYearFilter() || joinedYear === this.joinYearFilter())
        && (!this.paymentFilter() || member.paymentStatus === this.paymentFilter()) && (!this.statusFilter() || member.status === this.statusFilter());
    });
  }
  protected clearFilters() { this.search.set(''); this.batchFilter.set(''); this.joinMonthFilter.set(''); this.joinYearFilter.set(''); this.paymentFilter.set(''); this.statusFilter.set(''); }
  private reload() {
    this.memberships.listBatches().subscribe({ next: (rows) => this.memberships.batches.set(rows), error: (e) => this.error.set(this.message(e)) });
    this.memberships.listMembers().subscribe({ next: (rows) => this.members.set(rows), error: (e) => this.error.set(this.message(e)) });
    if (this.store.role() === 'Admin') {
      this.reportLoading.set(true); this.reportError.set('');
      this.memberships.paymentSummary().subscribe({
        next: (summary) => { this.paymentReport.set(summary); this.reportLoading.set(false); },
        error: (e) => { this.reportError.set(this.message(e)); this.reportLoading.set(false); },
      });
    }
  }
  protected formatAmount(value: string | number | undefined) { return Number(value ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 2 }); }
  private message(error: any) { const text = error.error?.message; return Array.isArray(text) ? text.join(' ') : text || 'Could not save court member information.'; }
}
