import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PlayerInput, PlayerRecord, PlayersService } from '../../core/players.service';
import { DataGridDirective } from '../../shared/data-grid.directive';

const emptyPlayer = (): PlayerInput => ({ name: '', club: '', email: '', phone: '', category: "Men's singles", ageGroup: 'Open', skillLevel: 'Intermediate', playingHand: 'Right', membership: 'Active', coach: '', membershipExpiresAt: null });

@Component({
  selector: 'app-players',
  imports: [FormsModule, DataGridDirective],
  template: `
    <h2>Players</h2>
    <div class="card">
      <h3>{{ editingId() ? 'Edit player' : 'Register player' }}</h3>
      <form class="row" (ngSubmit)="save()">
        <label class="field">Name<input name="name" [(ngModel)]="draft.name" required maxlength="120" placeholder="Player name"></label>
        <label class="field">Club<input name="club" [(ngModel)]="draft.club" maxlength="120" placeholder="Club"></label>
        <label class="field">Email<input name="email" [(ngModel)]="draft.email" type="email" maxlength="254" placeholder="player@example.com"></label>
        <label class="field">Phone<input name="phone" [(ngModel)]="draft.phone" type="tel" maxlength="30" placeholder="Contact number"></label>
        <label class="field">Category<select name="category" [(ngModel)]="draft.category"><option>Men's singles</option><option>Women's singles</option><option>Men's doubles</option><option>Women's doubles</option><option>Mixed doubles</option></select></label>
        <label class="field">Age group<select name="ageGroup" [(ngModel)]="draft.ageGroup"><option>Open</option><option>U-13</option><option>U-15</option><option>U-17</option><option>35+</option><option>45+</option></select></label>
        <label class="field">Skill level<select name="skillLevel" [(ngModel)]="draft.skillLevel"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
        <label class="field">Playing hand<select name="playingHand" [(ngModel)]="draft.playingHand"><option>Right</option><option>Left</option></select></label>
        <label class="field">Membership<select name="membership" [(ngModel)]="draft.membership"><option>Active</option><option>Pending</option><option>Expired</option></select></label>
        <label class="field">Membership expiry<input name="membershipExpiresAt" [(ngModel)]="draft.membershipExpiresAt" type="date"></label>
        <label class="field">Coach<input name="coach" [(ngModel)]="draft.coach" maxlength="120" placeholder="Coach (optional)"></label>
        <div class="form-actions"><button class="btn" [disabled]="busy()">{{ busy() ? 'Saving…' : (editingId() ? 'Save changes' : 'Register player') }}</button>
          @if (editingId()) { <button class="btn alt" type="button" [disabled]="busy()" (click)="cancelEdit()">Cancel</button> }</div>
      </form>
      @if (serverError()) { <p class="err">{{ serverError() }}</p> }
      @if (players.error()) { <p class="err">{{ players.error() }}</p> }
      <span class="note">Players are stored in the MySQL database and can be registered for tournament events.</span>
    </div>
    <div class="scroll"><table appDataGrid><thead><tr><th>Name</th><th>Club</th><th>Email</th><th>Phone</th><th>Category</th><th>Age group</th><th>Level</th><th>Hand</th><th>Membership</th><th>Coach</th><th>Actions</th></tr></thead><tbody>
      @for (p of players.rows(); track p.id) { <tr><td>{{ p.name }}</td><td>{{ p.club || '-' }}</td><td>{{ p.email || '-' }}</td><td>{{ p.phone || '-' }}</td><td>{{ p.category }}</td><td>{{ p.ageGroup }}</td><td>{{ p.skillLevel }}</td><td>{{ p.playingHand }}</td><td><span class="badge" [class.open]="p.membership==='Active'">{{ p.membership }}</span></td><td>{{ p.coach || '-' }}</td><td class="actions"><button class="btn alt" [disabled]="busy()" (click)="edit(p)">Edit</button><button class="btn danger" [disabled]="busy()" (click)="delete(p)">Delete</button></td></tr> }
      @empty { <tr><td colspan="11">No players found in the database yet.</td></tr> }
    </tbody></table></div>
  `,
  styles: `.card h3{margin:0 0 12px}.field{display:flex;flex-direction:column;gap:4px;font-size:13px;font-weight:600}.field input,.field select{min-width:140px}.badge.open{background:var(--win)}.form-actions,.actions{display:flex;align-items:center;gap:7px}.actions{white-space:nowrap}.danger{background:#fff0f0;color:#a61b1b;border:1px solid #f1c4c4}.err{color:#b42318}.scroll{overflow:auto}table{min-width:1080px}`,
})
export class Players implements OnInit {
  protected readonly players = inject(PlayersService);
  protected readonly serverError = signal('');
  protected readonly editingId = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected draft: PlayerInput = emptyPlayer();

  ngOnInit() { this.players.load(); }

  protected save() {
    const id = this.editingId();
    this.serverError.set('');
    this.busy.set(true);
    const request = id ? this.players.update(id, this.draft) : this.players.create(this.draft);
    request.subscribe({
      next: () => { this.busy.set(false); this.cancelEdit(); this.players.load(); },
      error: (error) => { this.busy.set(false); this.serverError.set(this.errorMessage(error, 'Could not save this player.')); },
    });
  }

  protected edit(player: PlayerRecord) {
    this.editingId.set(player.id);
    this.serverError.set('');
    this.draft = { name: player.name, club: player.club ?? '', email: player.email ?? '', phone: player.phone ?? '', category: player.category, ageGroup: player.ageGroup, skillLevel: player.skillLevel, playingHand: player.playingHand, membership: player.membership, coach: player.coach ?? '', membershipExpiresAt: player.membershipExpiresAt ?? null };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected cancelEdit() {
    this.editingId.set(null);
    this.draft = emptyPlayer();
    this.serverError.set('');
  }

  protected delete(player: PlayerRecord) {
    if (!window.confirm(`Delete ${player.name}? This cannot be undone.`)) return;
    this.serverError.set('');
    this.busy.set(true);
    this.players.remove(player.id).subscribe({
      next: () => { this.busy.set(false); if (this.editingId() === player.id) this.cancelEdit(); this.players.load(); },
      error: (error) => { this.busy.set(false); this.serverError.set(this.errorMessage(error, 'Could not delete this player.')); },
    });
  }

  private errorMessage(error: any, fallback: string) {
    const message = error.error?.message;
    return Array.isArray(message) ? message.join(' ') : message || fallback;
  }
}
