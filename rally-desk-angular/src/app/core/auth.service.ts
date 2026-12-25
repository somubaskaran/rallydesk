import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { API } from './tournaments.service';
import { Role } from './store';

export interface AuthUser { id: string; email: string; displayName: string; roles: Role[]; activeRole: Role; }
export interface AuthSession { accessToken: string; user: AuthUser; }
export interface ManagedUser { id: string; email: string; displayName: string; active: boolean; roles: Role[]; createdAt?: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  readonly user = signal<AuthUser | null>(null);
  readonly token = signal<string | null>(typeof localStorage === 'undefined' ? null : localStorage.getItem('rallydesk-token'));

  login(email: string, password: string) {
    return this.http.post<AuthSession>(`${API}/auth/login`, { email, password }).pipe(tap((session) => this.setSession(session)));
  }

  bootstrapStatus() { return this.http.get<{ needsSetup: boolean }>(`${API}/auth/bootstrap-status`); }
  bootstrapAdmin(displayName: string, email: string, password: string) {
    return this.http.post<AuthSession>(`${API}/auth/bootstrap`, { displayName, email, password }).pipe(tap((session) => this.setSession(session)));
  }

  restore(): Observable<AuthUser | null> {
    if (this.user()) return of(this.user());
    if (!this.token()) return of(null);
    return this.http.get<AuthUser>(`${API}/auth/me`).pipe(
      tap((user) => this.user.set(user)),
      map((user) => user),
      catchError(() => { this.logout(); return of(null); }),
    );
  }

  switchRole(role: Role) {
    return this.http.post<AuthSession>(`${API}/auth/role`, { role }).pipe(tap((session) => this.setSession(session)));
  }

  logout() {
    this.token.set(null); this.user.set(null);
    if (typeof localStorage !== 'undefined') localStorage.removeItem('rallydesk-token');
  }

  users() { return this.http.get<ManagedUser[]>(`${API}/auth/users`); }
  createUser(displayName: string, email: string, password: string, roles: Role[]) {
    return this.http.post<ManagedUser>(`${API}/auth/users`, { displayName, email, password, roles });
  }
  updateUser(id: string, user: Pick<ManagedUser, 'displayName' | 'email' | 'roles' | 'active'>) {
    return this.http.patch<ManagedUser>(`${API}/auth/users/${id}`, user);
  }

  private setSession(session: AuthSession) {
    this.token.set(session.accessToken);
    this.user.set(session.user);
    if (typeof localStorage !== 'undefined') localStorage.setItem('rallydesk-token', session.accessToken);
  }
}
