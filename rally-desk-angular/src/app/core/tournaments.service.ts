import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';

export const API = 'http://localhost:3000';
//export const API = 'https://ojb7gymgrqnwr3jcjnxe64lb4a0eqsco.lambda-url.ap-south-1.on.aws';

export type EventFormat = 'Knockout' | 'RoundRobin';
export interface TournamentEvent { id?: string; name: string; ageGroup: string; format: EventFormat; entryFee: number; maxEntries: number; }
export interface Tournament {
  id: string; name: string; venue: string;
  startDate: string; endDate: string; registrationDeadline: string;
  status: 'draft' | 'open'; events: TournamentEvent[]; createdAt?: string;
}
export type TournamentInput = Omit<Tournament, 'id'>;

@Injectable({ providedIn: 'root' })
export class TournamentsService {
  private readonly http = inject(HttpClient);
  readonly list = signal<Tournament[]>([]);
  readonly error = signal('');

  load() {
    this.http.get<Tournament[]>(`${API}/tournaments`).subscribe({
      next: (t) => { this.list.set(t); this.error.set(''); },
      error: () => this.error.set('Can’t reach the server. Start the API with npm run start:dev in the backend folder.'),
    });
  }
  get(id: string) { return this.http.get<Tournament>(`${API}/tournaments/${id}`); }
  create(body: TournamentInput) { return this.http.post<Tournament>(`${API}/tournaments`, body); }
  update(id: string, body: TournamentInput) { return this.http.put<Tournament>(`${API}/tournaments/${id}`, body); }
}
