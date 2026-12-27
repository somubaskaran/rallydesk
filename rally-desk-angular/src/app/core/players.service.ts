import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API } from './tournaments.service';

export interface PlayerRecord {
  id: string;
  name: string;
  club: string;
  email: string;
  phone: string;
  category: string;
  ageGroup: string;
  skillLevel: string;
  playingHand: string;
  membership: string;
  coach: string;
  membershipExpiresAt?: string | null;
  profilePhoto?: string | null;
  createdAt?: string;
}

export interface PlayerTournamentHistoryRecord {
  registrationId: string;
  tournamentId: string;
  tournamentName: string;
  venue: string;
  startDate: string;
  endDate: string;
  eventId: string;
  eventName: string;
  eventAgeGroup: string;
  registrationStatus: 'Registered' | 'Withdrawn';
  paymentStatus: 'Pending' | 'Paid' | 'Waived' | 'Refunded';
  seed: number | null;
  registeredAt: string;
  partnerName: string | null;
}

export type PlayerInput = Omit<PlayerRecord, 'id' | 'createdAt'>;

@Injectable({ providedIn: 'root' })
export class PlayersService {
  private readonly http = inject(HttpClient);
  readonly rows = signal<PlayerRecord[]>([]);
  readonly error = signal('');

  load() {
    this.http.get<PlayerRecord[]>(`${API}/players`).subscribe({
      next: (rows) => { this.rows.set(rows); this.error.set(''); },
      error: () => this.error.set('Cannot reach the API. Start MySQL and the backend, then retry.'),
    });
  }

  get(id: string) { return this.http.get<PlayerRecord>(`${API}/players/${id}`); }
  tournamentHistory(id: string) { return this.http.get<PlayerTournamentHistoryRecord[]>(`${API}/players/${id}/tournament-history`); }
  create(input: PlayerInput & { initialPassword?: string }) { return this.http.post<PlayerRecord>(`${API}/players`, input); }
  update(id: string, input: PlayerInput) { return this.http.put<PlayerRecord>(`${API}/players/${id}`, input); }
  remove(id: string) { return this.http.delete<{ id: string; deleted: boolean }>(`${API}/players/${id}`); }
}
