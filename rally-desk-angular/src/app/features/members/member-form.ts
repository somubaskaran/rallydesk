import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MemberInput, MemberRecord, MembershipsService } from '../../core/memberships.service';
import { PlayerInput, PlayersService } from '../../core/players.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

const blankProfile = (): PlayerInput => ({
  name: '',
  club: '',
  email: '',
  phone: '',
  category: "Men's singles",
  ageGroup: 'Open',
  skillLevel: 'Intermediate',
  playingHand: 'Right',
  membership: 'Active',
  coach: '',
  membershipExpiresAt: null,
  profilePhoto: null,
});

const blankMember = (): MemberInput & { profile: PlayerInput } => ({
  playerId: '',
  profile: blankProfile(),
  batchId: '',
  joinedAt: new Date().toISOString().slice(0, 10),
  expiresAt: '',
  monthlyFee: 0,
  paymentStatus: 'Pending',
  status: 'Active',
  notes: '',
});

@Component({
  selector: 'app-member-form',
  imports: [FormsModule, RouterLink],
  template: `
    <a class="back" routerLink="/members" [queryParams]="returnQueryParams">← Back to members</a>
    <header class="page-head"><div><p class="eyebrow">Court membership</p><h1>{{ memberId() ? 'Edit member' : 'Add member' }}</h1><p class="note">Set up the player profile, recurring court batch, and membership billing.</p></div></header>
    @if (error()) { <p class="err">{{ error() }}</p> }
    @if (players.error()) { <p class="err">{{ players.error() }}</p> }
    @if (loading()) { <p class="note">Loading member…</p> }
    @else {
      <section class="card">
        @if (!memberId()) {
          <div class="tabs">
            <button type="button" [class.selected]="profileMode() === 'new'" (click)="profileMode.set('new')">New member profile</button>
            <button type="button" [class.selected]="profileMode() === 'existing'" (click)="profileMode.set('existing')">Use existing player</button>
          </div>
        }
        <form class="form-grid" (ngSubmit)="save()">
          @if (!memberId() && profileMode() === 'existing') {
            <label class="field">Existing player
              <select name="playerId" [(ngModel)]="draft.playerId" required>
                <option value="">Select a player</option>
                @for (player of availablePlayers(); track player.id) { <option [value]="player.id">{{ player.name }} · {{ player.phone || player.email || 'No contact' }}</option> }
              </select>
            </label>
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
          <label class="field">Recurring court batch
            <select name="batchId" [(ngModel)]="draft.batchId" required>
              <option value="">Select batch</option>
              @for (batch of memberships.batches(); track batch.id) { <option [value]="batch.id" [disabled]="batch.status !== 'Active' && batch.id !== draft.batchId">{{ batch.name }} · {{ batch.court }} · {{ batch.startTime.slice(0,5) }}–{{ batch.endTime.slice(0,5) }} · {{ batch.memberCount }}/{{ batch.capacity }}{{ batch.status === 'Inactive' ? ' · Inactive' : '' }}</option> }
            </select>
          </label>
          <label class="field">Membership start<input name="joinedAt" [(ngModel)]="draft.joinedAt" type="date" required></label>
          <label class="field">Membership expiry<input name="expiresAt" [(ngModel)]="draft.expiresAt" type="date"></label>
          <label class="field">Monthly fee<input name="monthlyFee" [(ngModel)]="draft.monthlyFee" type="number" min="0" step="0.01" required></label>
          @if (!memberId()) {
            <label class="field">Joining month payment status<select name="paymentStatus" [(ngModel)]="draft.paymentStatus"><option>Pending</option><option>Paid</option><option>Overdue</option><option>Waived</option></select></label>
          }
          <label class="field">Membership status<select name="memberStatus" [(ngModel)]="draft.status"><option>Active</option><option>Inactive</option></select></label>
          <label class="field full">Notes<textarea name="memberNotes" [(ngModel)]="draft.notes" maxlength="500" rows="2" placeholder="Member preferences or notes"></textarea></label>
          <div class="actions">
            <button class="btn" [disabled]="busy()">{{ busy() ? 'Saving…' : (memberId() ? 'Save member changes' : 'Create member') }}</button>
            <a class="btn alt" routerLink="/members" [queryParams]="returnQueryParams">Cancel</a>
          </div>
        </form>
      </section>
    }
  `,
  styles: `
    .back{display:inline-block;margin:4px 0 14px;color:var(--court);text-decoration:none;font-weight:650}
    .page-head{margin:0 0 16px}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}
    h1{font-size:30px;margin:0}.note{color:var(--mute);margin:5px 0}
    .card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:20px}
    .tabs{display:flex;gap:8px;border-bottom:1px solid var(--line);margin-bottom:14px}.tabs button{background:none;border:0;color:var(--mute);padding:9px 12px;cursor:pointer;font:inherit}.tabs .selected{color:var(--court);font-weight:700;border-bottom:2px solid var(--court)}
    .form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:end}
    .field{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:650}.field input,.field select,.field textarea{width:100%;min-width:0;box-sizing:border-box}
    .field textarea{font:inherit;border:1px solid var(--line);border-radius:6px;background:var(--surf);color:var(--ink);padding:8px}
    .full,.actions{grid-column:1/-1}.actions{display:flex;justify-content:flex-end;gap:9px;align-items:center;margin-top:5px}.actions a{text-decoration:none}
    .err{color:#b42318}
    @media(max-width:600px){.form-grid{grid-template-columns:1fr}}
  `,
})
export class MemberForm implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly memberships = inject(MembershipsService);
  protected readonly players = inject(PlayersService);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly memberId = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly profileMode = signal<'new' | 'existing'>('new');
  protected readonly allMembers = signal<MemberRecord[]>([]);
  protected readonly availablePlayers = computed(() => {
    const assigned = new Set(this.allMembers().filter((member) => member.id !== this.memberId()).map((member) => member.playerId));
    return this.players.rows().filter((player) => !assigned.has(player.id));
  });
  protected draft: MemberInput & { profile: PlayerInput } = blankMember();
  protected readonly returnQueryParams: Record<string, string> = {};

  ngOnInit() {
    const batchId = this.route.snapshot.queryParamMap.get('batchId');
    if (batchId) {
      this.returnQueryParams['batchId'] = batchId;
      this.draft.batchId = batchId;
    }
    const id = this.route.snapshot.paramMap.get('id');
    this.memberships.listBatches().subscribe({
      next: (rows) => this.memberships.batches.set(rows),
      error: (e) => this.error.set(this.message(e)),
    });
    this.players.load();
    if (id) {
      this.memberId.set(id);
      this.loading.set(true);
      this.memberships.getMember(id).subscribe({
        next: (member) => {
          this.draft = {
            playerId: member.playerId,
            profile: {
              name: member.player.name, club: member.player.club ?? '', email: member.player.email ?? '',
              phone: member.player.phone ?? '', category: member.player.category, ageGroup: member.player.ageGroup,
              skillLevel: member.player.skillLevel, playingHand: member.player.playingHand,
              membership: member.player.membership, coach: member.player.coach ?? '',
              membershipExpiresAt: member.player.membershipExpiresAt ?? null,
              profilePhoto: member.player.profilePhoto ?? null,
            },
            batchId: member.batchId, joinedAt: member.joinedAt, expiresAt: member.expiresAt ?? '',
            monthlyFee: Number(member.monthlyFee), paymentStatus: member.paymentStatus,
            status: member.status, notes: member.notes ?? '',
          };
          this.loading.set(false);
        },
        error: (e) => { this.error.set(this.message(e)); this.loading.set(false); },
      });
    } else {
      this.memberships.listMembers().subscribe({
        next: (members) => this.allMembers.set(members),
        error: (e) => this.error.set(this.message(e)),
      });
    }
  }

  protected async save() {
    const id = this.memberId();
    if (!(await this.confirmation.confirm(id ? 'Save changes to this member?' : 'Create this member?'))) return;
    const input: MemberInput = {
      ...(id || this.profileMode() === 'existing' ? { playerId: this.draft.playerId } : { profile: this.draft.profile }),
      ...(id ? { profile: this.draft.profile } : {}),
      batchId: this.draft.batchId,
      joinedAt: this.draft.joinedAt,
      expiresAt: this.draft.expiresAt || null,
      monthlyFee: Number(this.draft.monthlyFee),
      paymentStatus: this.draft.paymentStatus,
      status: this.draft.status,
      notes: this.draft.notes,
    };
    this.busy.set(true);
    this.error.set('');
    const request = id ? this.memberships.updateMember(id, input) : this.memberships.createMember(input);
    request.subscribe({
      next: () => { this.busy.set(false); this.router.navigate(['/members'], { queryParams: this.returnQueryParams }); },
      error: (e) => { this.busy.set(false); this.error.set(this.message(e)); },
    });
  }

  private message(error: any) {
    const text = error.error?.message;
    return Array.isArray(text) ? text.join(' ') : text || 'Could not save court member information.';
  }
}
