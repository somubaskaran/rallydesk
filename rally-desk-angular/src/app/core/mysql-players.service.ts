import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { SAMPLE_LAMBDA_API_BASE } from './dynamodb-items.service';

export interface MySqlPlayer {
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
  membershipExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MySqlPlayersResponse {
  players: MySqlPlayer[];
}

@Injectable({ providedIn: 'root' })
export class MySqlPlayersService {
  private readonly http = inject(HttpClient);

  getPlayers(token: string) {
    return this.http.get<MySqlPlayersResponse>(`${SAMPLE_LAMBDA_API_BASE}/players`, {
      headers: new HttpHeaders({ Authorization: `Bearer ${token}` }),
    });
  }
}
