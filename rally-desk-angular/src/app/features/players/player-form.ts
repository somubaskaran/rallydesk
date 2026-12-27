import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PlayerInput, PlayerRecord, PlayersService } from '../../core/players.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

const emptyPlayer = (): PlayerInput => ({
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
});

@Component({
  selector: 'app-player-form',
  imports: [FormsModule, RouterLink],
  template: `
    <a class="back" routerLink="/players">← Back to players</a>
    <header class="page-head"><div><p class="eyebrow">Player directory</p><h1>{{ playerId() ? 'Edit player' : 'Add new player' }}</h1><p class="note">Player details are used for event registration and club records.</p></div></header>
    @if (error()) { <p class="err">{{ error() }}</p> }
    @if (loading()) { <p class="note">Loading player…</p> }
    @else {
      <section class="card">
        <form class="form-grid" (ngSubmit)="save()">
          <label class="field">Name<input name="name" [(ngModel)]="draft.name" required maxlength="120" placeholder="Player name"></label>
          <label class="field">Club<input name="club" [(ngModel)]="draft.club" maxlength="120" placeholder="Club"></label>
          <label class="field">Email<input name="email" [(ngModel)]="draft.email" type="email" [required]="!playerId()" maxlength="254" placeholder="player@example.com">@if (!playerId()) { <small>Used as the player’s sign-in email.</small> }</label>
          @if (!playerId()) {
            <label class="field">Initial password<input name="initialPassword" [(ngModel)]="initialPassword" type="password" required minlength="8" maxlength="128" autocomplete="new-password"><small>At least 8 characters. Share it securely with the player.</small></label>
          }
          <div class="field photo-field">
            <span>Profile photo</span>
            @if (draft.profilePhoto) { <img class="photo-preview" [src]="draft.profilePhoto" alt="Player profile preview"> }
            @else { <div class="photo-placeholder" aria-label="No profile photo selected">No photo selected</div> }
            <input #photoInput name="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp" (change)="selectPhoto($event)">
            <small>JPEG, PNG, or WebP. Maximum file size: 1 MB.</small>
            @if (draft.profilePhoto) { <button type="button" class="btn alt remove-photo" (click)="removePhoto(photoInput)">Remove photo</button> }
          </div>
          <label class="field">Phone<input name="phone" [(ngModel)]="draft.phone" type="tel" maxlength="30" placeholder="Contact number"></label>
          <label class="field">Category<select name="category" [(ngModel)]="draft.category"><option>Men's singles</option><option>Women's singles</option><option>Men's doubles</option><option>Women's doubles</option><option>Mixed doubles</option></select></label>
          <label class="field">Age group<select name="ageGroup" [(ngModel)]="draft.ageGroup"><option>Open</option><option>U-13</option><option>U-15</option><option>U-17</option><option>35+</option><option>45+</option></select></label>
          <label class="field">Skill level<select name="skillLevel" [(ngModel)]="draft.skillLevel"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
          <label class="field">Playing hand<select name="playingHand" [(ngModel)]="draft.playingHand"><option>Right</option><option>Left</option></select></label>
          <label class="field">Membership<select name="membership" [(ngModel)]="draft.membership"><option>Active</option><option>Pending</option><option>Expired</option></select></label>
          <label class="field">Membership expiry<input name="membershipExpiresAt" [(ngModel)]="draft.membershipExpiresAt" type="date"></label>
          <label class="field">Coach<input name="coach" [(ngModel)]="draft.coach" maxlength="120" placeholder="Coach (optional)"></label>
          <div class="actions"><button class="btn" [disabled]="busy()">{{ busy() ? 'Saving…' : (playerId() ? 'Save changes' : 'Add player') }}</button><a class="btn alt" routerLink="/players">Cancel</a></div>
        </form>
      </section>
    }
  `,
  styles: `
    .back{display:inline-block;margin:4px 0 14px;color:var(--court);text-decoration:none;font-weight:650}
    .page-head{margin:0 0 16px}.eyebrow{color:var(--court);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 4px}
    h1{font-size:30px;margin:0}.note{color:var(--mute);margin:5px 0}
    .card{background:var(--surf);border:1px solid var(--line);border-radius:9px;padding:20px}
    .form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:end}
    .field{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:650}
    .field input,.field select{width:100%;min-width:0;box-sizing:border-box}
    .photo-field{align-items:flex-start}.photo-preview,.photo-placeholder{width:120px;height:120px;object-fit:cover;border-radius:50%;border:1px solid var(--line)}.photo-placeholder{display:grid;place-items:center;background:var(--win);color:var(--mute);font-size:12px;text-align:center}.remove-photo{padding:6px 10px}
    .actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:9px;align-items:center;margin-top:5px}
    .actions a{text-decoration:none}.err{color:#b42318}
    @media(max-width:600px){.form-grid{grid-template-columns:1fr}}
  `,
})
export class PlayerForm implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly players = inject(PlayersService);
  private readonly confirmation = inject(ConfirmDialogService);
  protected readonly playerId = signal<string | null>(null);
  protected readonly loading = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected draft: PlayerInput = emptyPlayer();
  protected initialPassword = '';

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.playerId.set(id);
    this.loading.set(true);
    this.players.get(id).subscribe({
      next: (player) => { this.draft = this.toInput(player); this.loading.set(false); },
      error: (error) => { this.error.set(this.errorMessage(error)); this.loading.set(false); },
    });
  }

  protected async save() {
    const id = this.playerId();
    if (!(await this.confirmation.confirm(id ? 'Save changes to this player?' : 'Add this player and create their sign-in account?'))) return;
    this.busy.set(true);
    this.error.set('');
    const request = id
      ? this.players.update(id, this.draft)
      : this.players.create({ ...this.draft, initialPassword: this.initialPassword });
    request.subscribe({
      next: () => { this.busy.set(false); this.initialPassword = ''; this.router.navigate(['/players']); },
      error: (error) => { this.busy.set(false); this.error.set(this.errorMessage(error)); },
    });
  }

  protected selectPhoto(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.error.set('Choose a JPEG, PNG, or WebP image.');
      input.value = '';
      return;
    }
    if (file.size > 1024 * 1024) {
      this.error.set('Profile photos must be 1 MB or smaller.');
      input.value = '';
      return;
    }
    this.error.set('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        this.error.set('Could not read the selected profile photo.');
        return;
      }
      this.draft.profilePhoto = reader.result;
    };
    reader.onerror = () => this.error.set('Could not read the selected profile photo.');
    reader.readAsDataURL(file);
  }

  protected removePhoto(input: HTMLInputElement) {
    this.draft.profilePhoto = null;
    input.value = '';
  }

  private toInput(player: PlayerRecord): PlayerInput {
    return {
      name: player.name,
      club: player.club ?? '',
      email: player.email ?? '',
      phone: player.phone ?? '',
      category: player.category,
      ageGroup: player.ageGroup,
      skillLevel: player.skillLevel,
      playingHand: player.playingHand,
      membership: player.membership,
      coach: player.coach ?? '',
      membershipExpiresAt: player.membershipExpiresAt ?? null,
      profilePhoto: player.profilePhoto ?? null,
    };
  }

  private errorMessage(error: any) {
    const message = error.error?.message;
    return Array.isArray(message) ? message.join(' ') : message || 'Could not load or save this player.';
  }
}
