import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API } from './tournaments.service';
import { PlayerRecord } from './players.service';

export type RegistrationPaymentStatus = 'Pending' | 'Paid' | 'Waived' | 'Refunded';
export interface EventRegistration { id: string; tournamentId: string; eventId: string; playerId: string; partnerPlayerId: string | null; seed: number | null; status: string; paymentStatus: RegistrationPaymentStatus; registeredAt: string; player: PlayerRecord | null; partner: PlayerRecord | null; }
export interface DrawMatch { id: string; roundNumber: number; matchNumber: number; player1Id: string | null; player1PartnerId: string | null; player2Id: string | null; player2PartnerId: string | null; winnerId: string | null; score: string | null; status: string; bestOf: 1 | 3 | 5; pointsToWin: 15 | 21 | 30; assignedOfficialName: string | null; setupConfirmed: boolean; startedAt: string | null; court: string | null; scheduledAt: string | null; player1: PlayerRecord | null; player1Partner: PlayerRecord | null; player2: PlayerRecord | null; player2Partner: PlayerRecord | null; winner: PlayerRecord | null; }
export interface TournamentDrawRecord { id: string; tournamentId: string; eventId: string; format: 'Knockout' | 'RoundRobin'; status: string; generatedAt: string; canEditRoundOne: boolean; standings: { player: PlayerRecord; teamName: string; played: number; wins: number; losses: number; gamesFor: number; gamesAgainst: number; pointsFor: number; pointsAgainst: number }[]; matches: DrawMatch[]; }
export interface ScoringPoint { id: string; gameNumber: number; rallyNumber: number; pointWinnerId: string; player1Score: number; player2Score: number; gameWinnerId: string | null; recordedAt: string; pointWinner: PlayerRecord | null; }
export interface MatchScoring { drawId: string; match: DrawMatch; currentGameNumber: number; player1Score: number; player2Score: number; gamesPlayer1: number; gamesPlayer2: number; games: { gameNumber: number; player1Score: number; player2Score: number; winnerId: string }[]; points: ScoringPoint[]; }

@Injectable({ providedIn: 'root' })
export class TournamentEventsService {
  private readonly http = inject(HttpClient);
  private path(tournamentId: string, eventId: string) { return `${API}/tournaments/${tournamentId}/events/${eventId}`; }
  registrations(tournamentId: string, eventId: string) { return this.http.get<EventRegistration[]>(`${this.path(tournamentId, eventId)}/registrations`); }
  register(tournamentId: string, eventId: string, playerId: string, partnerPlayerId?: string, seed?: number) { return this.http.post<EventRegistration>(`${this.path(tournamentId, eventId)}/registrations`, { playerId, partnerPlayerId, seed }); }
  withdraw(tournamentId: string, eventId: string, playerId: string) { return this.http.delete(`${this.path(tournamentId, eventId)}/registrations/${playerId}`); }
  updatePaymentStatus(tournamentId: string, eventId: string, registrationId: string, paymentStatus: RegistrationPaymentStatus) { return this.http.patch<EventRegistration>(`${this.path(tournamentId, eventId)}/registrations/${registrationId}/payment`, { paymentStatus }); }
  getDraw(tournamentId: string, eventId: string) { return this.http.get<TournamentDrawRecord>(`${this.path(tournamentId, eventId)}/draw`); }
  generate(tournamentId: string, eventId: string) { return this.http.post<TournamentDrawRecord>(`${this.path(tournamentId, eventId)}/draw`, {}); }
  swapPlayers(tournamentId: string, eventId: string, player1Id: string, player2Id: string) { return this.http.patch<TournamentDrawRecord>(`${this.path(tournamentId, eventId)}/draw/swap`, { player1Id, player2Id }); }
  result(tournamentId: string, eventId: string, matchId: string, winnerId: string, score: string, status: 'Complete' | 'Walkover' | 'Retired' = 'Complete') {
    return this.http.patch<TournamentDrawRecord>(`${this.path(tournamentId, eventId)}/matches/${matchId}/result`, { winnerId, score, status });
  }
  scoring(tournamentId: string, eventId: string, matchId: string) { return this.http.get<MatchScoring>(`${this.path(tournamentId, eventId)}/matches/${matchId}/scoring`); }
  configureMatch(tournamentId: string, eventId: string, matchId: string, body: { bestOf: 1 | 3 | 5; pointsToWin: 15 | 21 | 30; assignedOfficialName: string }) { return this.http.patch<MatchScoring>(`${this.path(tournamentId, eventId)}/matches/${matchId}/setup`, body); }
  startMatch(tournamentId: string, eventId: string, matchId: string) { return this.http.post<MatchScoring>(`${this.path(tournamentId, eventId)}/matches/${matchId}/start`, {}); }
  point(tournamentId: string, eventId: string, matchId: string, pointWinnerId: string) { return this.http.post<MatchScoring>(`${this.path(tournamentId, eventId)}/matches/${matchId}/points`, { pointWinnerId }); }
  undoLastPoint(tournamentId: string, eventId: string, matchId: string) { return this.http.delete<MatchScoring>(`${this.path(tournamentId, eventId)}/matches/${matchId}/points/last`); }
}
