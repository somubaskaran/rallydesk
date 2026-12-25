import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MembershipsService, MemberInput, MemberRecord } from '../../core/memberships.service';
import { PlayerInput, PlayersService } from '../../core/players.service';
import { Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

const blankProfile = (): PlayerInput => ({ name: '', club: '', email: '', phone: '', category: "Men's singles", ageGroup: 'Open', skillLevel: 'Intermediate', playingHand: 'Right', membership: 'Active', coach: '', membershipExpiresAt: null });

@Component({
  selector: 'app-members',
  imports: [FormsModule, DatePipe, RouterLink, DataGridDirective],
  template: `
    <header class="page-head"><div><p class="eyebrow">Court membership</p><h1>Members</h1><p class="note">Manage member profiles, recurring court batches, membership dates, and fee status.</p></div>
      @if (canManage()) { <button class="btn" (click)="startCreate()">{{ showForm() ? 'Close' : 'Create member' }}</button> }
    </header>
    @if (error()) { <p class="err">{{ error() }}</p> } @if (success()) { <p class="success">{{ success() }}</p> }
    @if (showForm() && canManage()) {
      <section class="card"><h2>{{ editingId() ? 'Edit member' : 'Create member' }}</h2>
        @if (!editingId()) { <div class="tabs"><button type="button" [class.selected]="profileMode() === 'new'" (click)="profileMode.set('new')">New member profile</button><button type="button" [class.selected]="profileMode() === 'existing'" (click)="profileMode.set('existing')">Use existing player</button></div> }
        <form class="form-grid" (ngSubmit)="saveMember()">
          @if (!editingId() && profileMode() === 'existing') {
            <label class="field">Existing player<select name="playerId" [(ngModel)]="draft.playerId" required><option value="">Select a player</option>@for (player of availablePlayers(); track player.id) { <option [value]="player.id">{{ player.name }} · {{ player.phone || player.email || 'No contact' }}</option> }</select></label>
          } @else {
            <label class="field">Full name<input name="memberName" [(ngModel)]="draft.profile.name" required maxlength="120"></label>
            <label class="field">Email<input name="memberEmail" [(ngModel)]="draft.profile.email" type="email" maxlength="254"></label>
            <label class="field">Phone<input name="memberPhone" [(ngModel)]="draft.profile.phone" type="tel" maxlength="30"></label>
            <label class="field">Club / organization<input name="memberClub" [(ngModel)]="draft.profile.club" maxlength="120"></label>
            <label class="field">Category<select name="memberCategory" [(ngModel)]="draft.profile.category"><option>Men's singles</option><option>Women's singles</option><option>Men's doubles</option><option>Women's doubles</option><option>Mixed doubles</option></select></label>
            <label class="field">Age group<select name="memberAgeGroup" [(ngModel)]="draft.profile.ageGroup"><option>Open</option><option>U-13</option><option>U-15</option><option>U-17</option><option>35+</option><option>45+</option></select></label>
            <label class="field">Skill level<select name="memberSkill" [(ngModel)]="draft.profile.skillLevel"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
            <label class="field">Playing hand<select name="memberHand" [(ngModel)]="draft.profile.playingHand"><option>Right</option><option>Left</option></select></label>
          }
          <label class="field">Recurring court batch<select name="batchId" [(ngModel)]="draft.batchId" required><option value="">Select batch</option>@for (batch of memberships.batches(); track batch.id) { <option [value]="batch.id" [disabled]="batch.status !== 'Active' && batch.id !== draft.batchId">{{ batch.name }} · {{ batch.court }} · {{ batch.startTime.slice(0,5) }}–{{ batch.endTime.slice(0,5) }} · {{ batch.memberCount }}/{{ batch.capacity }}{{ batch.status === 'Inactive' ? ' · Inactive' : '' }}</option> }</select></label>
          <label class="field">Membership start<input name="joinedAt" [(ngModel)]="draft.joinedAt" type="date" required></label>
          <label class="field">Membership expiry<input name="expiresAt" [(ngModel)]="draft.expiresAt" type="date"></label>
          <label class="field">Monthly fee<input name="monthlyFee" [(ngModel)]="draft.monthlyFee" type="number" min="0" step="0.01" required></label>
          @if (!editingId()) { <label class="field">Joining month payment status<select name="paymentStatus" [(ngModel)]="draft.paymentStatus"><option>Pending</option><option>Paid</option><option>Overdue</option><option>Waived</option></select></label> }
          <label class="field">Membership status<select name="memberStatus" [(ngModel)]="draft.status"><option>Active</option><option>Inactive</option></select></label>
          <label class="field full">Notes<textarea name="memberNotes" [(ngModel)]="draft.notes" maxlength="500" rows="2" placeholder="Member preferences or notes"></textarea></label>
          <div class="actions"><button class="btn" [disabled]="busy()">{{ busy() ? 'Saving…' : (editingId() ? 'Save member changes' : 'Create member') }}</button>@if (editingId()) { <button type="button" class="secondary" (click)="cancelEdit()">Cancel</button> }</div>
        </form>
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
      @for (member of filteredMembers(); track member.id) { <tr [attr.data-created-at]="member.createdAt" [attr.data-record-id]="member.id"><td><a [routerLink]="['/members', member.id]" class="member-link"><strong>{{ member.player.name }}</strong></a><small>{{ member.player.club || 'No club' }}</small></td><td>{{ member.player.phone || '-' }}<small>{{ member.player.email || '' }}</small></td><td>{{ member.player.ageGroup }} · {{ member.player.skillLevel }}</td><td>{{ member.batch.name }}<small>{{ member.batch.court }} · {{ member.batch.daysOfWeek }}</small></td><td>{{ member.batch.startTime.slice(0,5) }}–{{ member.batch.endTime.slice(0,5) }}</td><td>{{ member.joinedAt | date:'mediumDate' }}<small>Expires {{ member.expiresAt ? (member.expiresAt | date:'mediumDate') : 'No expiry' }}</small></td><td>₹{{ member.monthlyFee }}</td><td><span class="badge" [class.paid]="member.paymentStatus === 'Paid'">{{ member.paymentStatus }}</span></td><td><span class="badge" [class.inactive]="member.status === 'Inactive'">{{ member.status }}</span></td><td><a [routerLink]="['/members', member.id]" class="secondary">View</a> <button type="button" class="secondary" (click)="editMember(member)">Edit</button></td></tr> }
      @empty { <tr><td colspan="10">No members match these filters.</td></tr> }
    </tbody></table></section>
  `,
  styles: `:host{display:block}.page-head{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:8px 0 18px}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}h1{font-size:30px;margin:0}.note{color:var(--mute)}.page-head .note{margin:4px 0}.card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:18px;margin:0 0 16px}.card h2{font-size:20px;margin:0 0 12px}.tabs{display:flex;gap:8px;border-bottom:1px solid var(--line);margin-bottom:14px}.tabs button{background:none;border:0;color:var(--mute);padding:9px 12px;cursor:pointer;font:inherit}.tabs .selected{color:var(--court);font-weight:700;border-bottom:2px solid var(--court)}.form-grid,.filter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;align-items:end}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field input,.field select,.field textarea{width:100%;min-width:0}.field textarea{font:inherit;border:1px solid var(--line);border-radius:6px;background:var(--surf);color:var(--ink);padding:8px}.full,.actions{grid-column:1/-1}.actions{display:flex;gap:8px}.btn{justify-self:start}.secondary{padding:8px 12px;background:var(--surf);border:1px solid var(--line);border-radius:6px;cursor:pointer}.filters{padding-bottom:12px}.count{font-size:13px;margin:10px 0 0}.scroll{overflow:auto}table{min-width:1250px}td{vertical-align:top}td small{display:block;color:var(--mute)}.badge{display:inline-block;padding:3px 9px;border-radius:12px;background:#f4e9ce;font-size:12px}.badge.paid{background:#e3f3d0}.badge.inactive{background:#e8e9eb;color:#52616b}.err{color:#b42318}.success{color:#16804a}@media(max-width:620px){.page-head{align-items:flex-start;flex-direction:column}}`,
})
export class Members implements OnInit {
  protected readonly memberships = inject(MembershipsService);
  protected readonly players = inject(PlayersService);
  protected readonly store = inject(Store);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly members = signal<MemberRecord[]>([]);
  protected readonly showForm = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly profileMode = signal<'new' | 'existing'>('new');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly search = signal('');
  protected readonly batchFilter = signal('');
  protected readonly joinMonthFilter = signal('');
  protected readonly joinYearFilter = signal('');
  protected readonly paymentFilter = signal('');
  protected readonly statusFilter = signal('');
  protected readonly months = Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1).padStart(2, '0'), label: new Date(2000, index, 1).toLocaleString('en', { month: 'long' }) }));
  protected readonly years = Array.from({ length: 12 }, (_, index) => String(new Date().getFullYear() - 10 + index));
  protected readonly availablePlayers = computed(() => {
    const memberIds = new Set(this.members().map((member) => member.playerId));
    return this.players.rows().filter((player) => !memberIds.has(player.id));
  });
  protected draft = this.blankDraft();

  ngOnInit() { this.reload(); }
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
  protected startCreate() { this.draft = this.blankDraft(); this.editingId.set(null); this.profileMode.set('new'); this.showForm.update((visible) => !visible); this.clearMessages(); }
  protected cancelEdit() { this.editingId.set(null); this.showForm.set(false); this.clearMessages(); }

  protected editMember(member: MemberRecord) {
    this.editingId.set(member.id); this.profileMode.set('new'); this.showForm.set(true); this.clearMessages();
    this.draft = { playerId: member.playerId, profile: { name: member.player.name, club: member.player.club ?? '', email: member.player.email ?? '', phone: member.player.phone ?? '', category: member.player.category, ageGroup: member.player.ageGroup, skillLevel: member.player.skillLevel, playingHand: member.player.playingHand, membership: member.player.membership, coach: member.player.coach ?? '', membershipExpiresAt: member.player.membershipExpiresAt ?? null }, batchId: member.batchId, joinedAt: member.joinedAt, expiresAt: member.expiresAt ?? '', monthlyFee: Number(member.monthlyFee), paymentStatus: member.paymentStatus, status: member.status, notes: member.notes ?? '' };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected async saveMember() {
    const id = this.editingId();
    if (!(await this.confirmation.confirm(id ? 'Save changes to this member?' : 'Create this member?'))) return;
    const input: MemberInput = {
      ...(id || this.profileMode() === 'existing' ? { playerId: this.draft.playerId } : { profile: this.draft.profile }),
      ...(id ? { profile: this.draft.profile } : {}),
      batchId: this.draft.batchId, joinedAt: this.draft.joinedAt, expiresAt: this.draft.expiresAt || null,
      monthlyFee: Number(this.draft.monthlyFee), paymentStatus: this.draft.paymentStatus, status: this.draft.status, notes: this.draft.notes,
    };
    this.busy.set(true); this.clearMessages();
    const request = id ? this.memberships.updateMember(id, input) : this.memberships.createMember(input);
    request.subscribe({
      next: () => { this.busy.set(false); this.success.set(id ? 'Member information updated.' : 'Member created.'); this.showForm.set(false); this.editingId.set(null); this.reload(); },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  private reload() {
    this.players.load(); this.memberships.listBatches().subscribe({ next: (rows) => this.memberships.batches.set(rows), error: (e) => this.error.set(this.message(e)) });
    this.memberships.listMembers().subscribe({ next: (rows) => this.members.set(rows), error: (e) => this.error.set(this.message(e)) });
  }
  private blankDraft() { return { playerId: '', profile: blankProfile(), batchId: '', joinedAt: new Date().toISOString().slice(0,10), expiresAt: '', monthlyFee: 0, paymentStatus: 'Pending' as MemberRecord['paymentStatus'], status: 'Active' as MemberRecord['status'], notes: '' }; }
  private clearMessages() { this.error.set(''); this.success.set(''); }
  private message(error: any) { const text = error.error?.message; return Array.isArray(text) ? text.join(' ') : text || 'Could not save court member information.'; }
}
