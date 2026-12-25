import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService, ManagedUser } from '../../core/auth.service';
import { Role, Store } from '../../core/store';
import { DataGridDirective } from '../../shared/data-grid.directive';
import { ConfirmDialogService } from '../../shared/confirm-dialog.service';

const ALL_ROLES: Role[] = ['Admin', 'Organizer', 'Manager', 'Receptionist', 'Coach', 'Umpire', 'Referee'];

@Component({
  selector: 'app-settings',
  imports: [FormsModule, DataGridDirective],
  template: `
    <header class="page-head"><div><p class="eyebrow">Administration</p><h1>Users and access</h1><p class="muted">Create sign-ins for staff and officials. Player sign-ins are created with player profiles.</p></div></header>
    <section class="card"><h2>Optional court services</h2><p class="muted">{{ store.canAdmin() ? 'Admins and organizers can enable services for this venue.' : 'Only Admin or Organizer roles can change modules.' }}</p>
      @for (module of store.modules(); track module.key) { <label class="module-row"><span><strong>{{ module.name }}</strong><small>{{ module.desc }}</small></span><input type="checkbox" [checked]="module.on" [disabled]="!store.canAdmin()" (change)="store.toggleModule(module.key, $any($event.target).checked)"></label> }
    </section>
    <section class="card"><h2>Role permissions</h2><p class="muted">Admin and Organizer manage tournament, player, and venue records. Umpire and Referee submit match scores and results. Other roles can view records.</p></section>
    @if (store.role() === 'Admin') {
      <section class="card">
        <h2>Create user</h2>
        <form (ngSubmit)="createUser()" class="form-grid">
          <label>Full name<input name="displayName" [(ngModel)]="displayName" required maxlength="120" autocomplete="name"></label>
          <label>Email<input name="email" [(ngModel)]="email" type="email" required maxlength="254" autocomplete="email"></label>
          <label>Initial password<input name="password" [(ngModel)]="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password"><small>At least 8 characters. Share it securely with the user.</small></label>
          <fieldset><legend>Assign role(s)</legend><div class="roles">@for (role of allRoles; track role) {<label class="check"><input type="checkbox" [checked]="selectedRoles().includes(role)" (change)="toggleRole(role, $any($event.target).checked)">{{ role }}</label>}</div></fieldset>
          <button class="btn" [disabled]="busy() || selectedRoles().length === 0">{{ busy() ? 'Creating…' : 'Create account' }}</button>
        </form>
        @if (message()) { <p class="success">{{ message() }}</p> } @if (error()) { <p class="error">{{ error() }}</p> }
      </section>
      @if (editingId()) {
        <section class="card"><h2>Edit account</h2><form (ngSubmit)="saveEdit()" class="form-grid">
          <label>Full name<input name="editDisplayName" [(ngModel)]="editDisplayName" required maxlength="120"></label>
          <label>Email<input name="editEmail" [(ngModel)]="editEmail" type="email" required maxlength="254"></label>
          <fieldset><legend>Assigned role(s)</legend><div class="roles">@for (role of allRoles; track role) {<label class="check"><input type="checkbox" [checked]="editRoles().includes(role)" (change)="toggleEditRole(role, $any($event.target).checked)">{{ role }}</label>}</div></fieldset>
          <label class="check status-check"><input name="editActive" type="checkbox" [(ngModel)]="editActive">Active account (can sign in)</label>
          <div class="actions"><button class="btn" [disabled]="updating() || editRoles().length === 0">{{ updating() ? 'Saving…' : 'Save changes' }}</button><button class="secondary" type="button" (click)="cancelEdit()">Cancel</button></div>
        </form></section>
      }
      <section class="card"><div class="section-head"><div><h2>Accounts</h2><p class="muted">Roles shown here are the roles each account can select after signing in.</p></div><button class="secondary" type="button" (click)="loadUsers()">Refresh</button></div>
        @if (loading()) { <p class="muted">Loading accounts…</p> }
        <div class="table-wrap"><table appDataGrid><thead><tr><th>Name</th><th>Email</th><th>Assigned roles</th><th>Status</th><th></th></tr></thead><tbody>
          @for (user of users(); track user.id) { <tr [attr.data-created-at]="user.createdAt" [attr.data-record-id]="user.id"><td>{{ user.displayName }}</td><td>{{ user.email }}</td><td>{{ user.roles.join(', ') || 'No role' }}</td><td>{{ user.active ? 'Active' : 'Inactive' }}</td><td><button class="secondary" type="button" (click)="editUser(user)">Edit</button></td></tr> }
          @empty { @if (!loading()) { <tr><td colspan="5">No accounts found.</td></tr> } }
        </tbody></table></div>
      </section>
    } @else {
      <section class="card"><h2>Admin access required</h2><p class="muted">Only an Admin can create accounts and assign roles. Your current role is {{ store.role() }}.</p></section>
    }
  `,
  styles: `:host{display:block}.page-head{margin:8px 0 22px}.eyebrow{color:var(--hi);font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;margin:0 0 5px}h1{margin:0;font-size:30px}h2{margin:0 0 8px}.muted,small{color:var(--mute)}.card{background:var(--surf);border:1px solid var(--line);border-radius:10px;padding:20px;margin:0 0 18px}.module-row{display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--line);gap:12px}.module-row small{display:block}.module-row input{width:22px;height:22px;accent-color:var(--court)}.form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.form-grid>label{display:grid;gap:6px;font-weight:650;font-size:13px}.form-grid input:not([type=checkbox]){width:100%;box-sizing:border-box}fieldset{border:1px solid var(--line);border-radius:7px;grid-column:1/-1;padding:10px 12px}legend{font-weight:700;padding:0 5px}.roles{display:flex;gap:8px 18px;flex-wrap:wrap}.check{display:flex;align-items:center;gap:6px}.status-check{display:flex!important;align-items:center}.actions{grid-column:1/-1;display:flex;gap:8px}.btn,.secondary{padding:9px 14px;border-radius:6px;cursor:pointer}.btn{border:0;background:var(--hi);font-weight:700}.secondary{border:1px solid var(--line);background:var(--surf)}.form-grid>.btn{justify-self:start}.success{color:#16794b}.error{color:#b42318}.section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;text-align:left}th,td{padding:10px;border-bottom:1px solid var(--line);white-space:nowrap}th{font-size:12px;color:var(--mute)}@media(max-width:650px){.form-grid{grid-template-columns:1fr}.section-head{align-items:flex-start}}`,
})
export class Settings implements OnInit {
  protected readonly store = inject(Store);
  private readonly confirmation = inject(ConfirmDialogService);
  private readonly auth = inject(AuthService);
  protected readonly allRoles = ALL_ROLES;
  protected readonly users = signal<ManagedUser[]>([]);
  protected readonly selectedRoles = signal<Role[]>([]);
  protected readonly busy = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly message = signal('');
  protected readonly editingId = signal<string | null>(null);
  protected readonly editRoles = signal<Role[]>([]);
  protected readonly updating = signal(false);
  protected displayName = '';
  protected email = '';
  protected password = '';
  protected editDisplayName = '';
  protected editEmail = '';
  protected editActive = true;

  ngOnInit() { if (this.store.role() === 'Admin') this.loadUsers(); }

  protected toggleRole(role: Role, checked: boolean) {
    this.selectedRoles.update((roles) => checked ? [...new Set([...roles, role])] : roles.filter((item) => item !== role));
  }

  protected editUser(user: ManagedUser) {
    this.editingId.set(user.id); this.editDisplayName = user.displayName; this.editEmail = user.email;
    this.editRoles.set([...user.roles]); this.editActive = user.active; this.error.set(''); this.message.set('');
  }

  protected toggleEditRole(role: Role, checked: boolean) {
    this.editRoles.update((roles) => checked ? [...new Set([...roles, role])] : roles.filter((item) => item !== role));
  }

  protected cancelEdit() { this.editingId.set(null); }

  protected async saveEdit() {
    const id = this.editingId(); if (!id) return;
    if (!(await this.confirmation.confirm('Save changes to this account?'))) return;
    this.updating.set(true); this.error.set(''); this.message.set('');
    this.auth.updateUser(id, { displayName: this.editDisplayName, email: this.editEmail, roles: this.editRoles(), active: this.editActive }).subscribe({
      next: () => { this.editingId.set(null); this.message.set('Account updated.'); this.updating.set(false); this.loadUsers(); },
      error: (e) => { this.error.set(this.errorMessage(e)); this.updating.set(false); },
    });
  }

  protected loadUsers() {
    this.loading.set(true); this.error.set('');
    this.auth.users().subscribe({ next: (users) => { this.users.set(users); this.loading.set(false); }, error: (e) => { this.error.set(this.errorMessage(e)); this.loading.set(false); } });
  }

  protected async createUser() {
    if (!(await this.confirmation.confirm('Create this account?'))) return;
    this.busy.set(true); this.error.set(''); this.message.set('');
    this.auth.createUser(this.displayName, this.email, this.password, this.selectedRoles()).subscribe({
      next: () => { this.displayName = ''; this.email = ''; this.password = ''; this.message.set('Account created.'); this.loadUsers(); this.busy.set(false); },
      error: (e) => { this.error.set(this.errorMessage(e)); this.busy.set(false); },
    });
  }

  private errorMessage(error: any) { const text = error.error?.message; return Array.isArray(text) ? text.join(' ') : text || 'Request failed. Check that the API is running and your account has Admin access.'; }
}
