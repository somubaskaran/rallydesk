import { Routes } from '@angular/router';
import { moduleGuard } from './core/guards';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login').then((m) => m.Login) },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', canActivate: [authGuard], loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard) },
  { path: 'tournaments', canActivate: [authGuard], loadComponent: () => import('./features/tournaments/tournament-list').then((m) => m.TournamentList) },
  { path: 'tournaments/new', canActivate: [authGuard], loadComponent: () => import('./features/tournaments/tournament-form').then((m) => m.TournamentForm) },
  { path: 'tournaments/:id', canActivate: [authGuard], loadComponent: () => import('./features/tournaments/tournament-form').then((m) => m.TournamentForm) },
  { path: 'tournaments/:id/events/:eventId/draw', canActivate: [authGuard], loadComponent: () => import('./features/tournaments/event-draw').then((m) => m.EventDraw) },
  { path: 'tournaments/:id/events/:eventId/matches/:matchId/scoring', canActivate: [authGuard], loadComponent: () => import('./features/tournaments/scoring').then((m) => m.Scoring) },
  { path: 'tournament', canActivate: [authGuard], loadComponent: () => import('./features/tournaments/bracket').then((m) => m.Bracket) },
  { path: 'matches', canActivate: [authGuard], loadComponent: () => import('./features/matches/matches').then((m) => m.Matches) },
  { path: 'officials', canActivate: [authGuard], loadComponent: () => import('./features/tournaments/officials').then((m) => m.Officials) },
  { path: 'players/new', canActivate: [authGuard], loadComponent: () => import('./features/players/player-form').then((m) => m.PlayerForm) },
  { path: 'players/:id/edit', canActivate: [authGuard], loadComponent: () => import('./features/players/player-form').then((m) => m.PlayerForm) },
  { path: 'players/:id', canActivate: [authGuard], loadComponent: () => import('./features/players/player-detail').then((m) => m.PlayerDetail) },
  { path: 'players', canActivate: [authGuard], loadComponent: () => import('./features/players/players').then((m) => m.Players) },
  { path: 'members/new', data: { membershipAllowed: true }, canActivate: [authGuard], loadComponent: () => import('./features/members/member-form').then((m) => m.MemberForm) },
  { path: 'members/:id/edit', data: { membershipAllowed: true }, canActivate: [authGuard], loadComponent: () => import('./features/members/member-form').then((m) => m.MemberForm) },
  { path: 'members/:id', data: { membershipAllowed: true }, canActivate: [authGuard], loadComponent: () => import('./features/members/member-detail').then((m) => m.MemberDetailPage) },
  { path: 'members', data: { membershipAllowed: true }, canActivate: [authGuard], loadComponent: () => import('./features/members/members').then((m) => m.Members) },
  { path: 'membership-batches', data: { membershipAllowed: true }, canActivate: [authGuard], loadComponent: () => import('./features/members/batches').then((m) => m.MembershipBatches) },
  { path: 'admin', canActivate: [authGuard], loadComponent: () => import('./features/admin/settings').then((m) => m.Settings) },
  { path: 'admin/dynamodb-items', canActivate: [authGuard], loadComponent: () => import('./features/admin/dynamodb-items').then((m) => m.DynamoDBItemsPage) },
  { path: 'admin/mysql-players', canActivate: [authGuard], loadComponent: () => import('./features/admin/mysql-players').then((m) => m.MySqlPlayersPage) },
  { path: 'ops/coaching', pathMatch: 'full', redirectTo: 'ops/coaching/students' },
  { path: 'ops/coaching/students/:enrollmentId', data: { moduleKey: 'coaching', coachAllowed: true }, canActivate: [authGuard, moduleGuard], loadComponent: () => import('./features/coaching/student-detail').then((m) => m.CoachingStudentDetail) },
  { path: 'ops/coaching/students', data: { moduleKey: 'coaching', coachAllowed: true }, canActivate: [authGuard, moduleGuard], loadComponent: () => import('./features/coaching/students').then((m) => m.CoachingStudents) },
  { path: 'ops/coaching/batches', data: { moduleKey: 'coaching', coachAllowed: true }, canActivate: [authGuard, moduleGuard], loadComponent: () => import('./features/coaching/batches').then((m) => m.CoachingBatches) },
  {
    path: 'ops/:key',
    canActivate: [authGuard, moduleGuard],
    loadComponent: () => import('./features/court-ops/court-ops').then((m) => m.CourtOps),
  },
  { path: '**', redirectTo: 'dashboard' },
];
