import { Routes } from '@angular/router';
import { moduleGuard } from './core/guards';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard) },
  { path: 'tournaments', loadComponent: () => import('./features/tournaments/tournament-list').then((m) => m.TournamentList) },
  { path: 'tournaments/new', loadComponent: () => import('./features/tournaments/tournament-form').then((m) => m.TournamentForm) },
  { path: 'tournaments/:id', loadComponent: () => import('./features/tournaments/tournament-form').then((m) => m.TournamentForm) },
  { path: 'tournaments/:id/events/:eventId/draw', loadComponent: () => import('./features/tournaments/event-draw').then((m) => m.EventDraw) },
  { path: 'tournaments/:id/events/:eventId/matches/:matchId/scoring', loadComponent: () => import('./features/tournaments/scoring').then((m) => m.Scoring) },
  { path: 'tournament', loadComponent: () => import('./features/tournaments/bracket').then((m) => m.Bracket) },
  { path: 'matches', loadComponent: () => import('./features/matches/matches').then((m) => m.Matches) },
  { path: 'officials', loadComponent: () => import('./features/tournaments/officials').then((m) => m.Officials) },
  { path: 'players', loadComponent: () => import('./features/players/players').then((m) => m.Players) },
  { path: 'admin', loadComponent: () => import('./features/admin/settings').then((m) => m.Settings) },
  {
    path: 'ops/:key',
    canActivate: [moduleGuard],
    loadComponent: () => import('./features/court-ops/court-ops').then((m) => m.CourtOps),
  },
  { path: '**', redirectTo: 'dashboard' },
];
