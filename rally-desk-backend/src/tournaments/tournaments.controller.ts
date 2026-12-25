import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { DrawSwapDto, MatchPointDto, MatchResultDto, MatchSetupDto, RegistrationDto, RegistrationPaymentDto, TournamentDto } from './tournament.dto';
import { TournamentDrawService } from './tournament-draw.service';
import { TournamentsService } from './tournaments.service';
import { WriteGuard } from './write.guard';

@Controller('tournaments')
@UseGuards(WriteGuard)
export class TournamentsController {
  constructor(private readonly service: TournamentsService, private readonly draws: TournamentDrawService) {}

  @Get() findAll() { return this.service.findAll(); }
  @Get(':id') findOne(@Param('id', ParseUUIDPipe) id: string) { return this.service.findOne(id); }
  @Post() create(@Body() dto: TournamentDto) { return this.service.create(dto); }
  @Put(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: TournamentDto) { return this.service.update(id, dto); }
  @Get(':id/events/:eventId/registrations') registrations(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string) { return this.draws.listRegistrations(id, eventId, true); }
  @Post(':id/events/:eventId/registrations') register(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Body() dto: RegistrationDto) { return this.draws.registerPlayer(id, eventId, dto); }
  @Patch(':id/events/:eventId/registrations/:registrationId/payment') updateRegistrationPayment(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Param('registrationId', ParseUUIDPipe) registrationId: string, @Body() dto: RegistrationPaymentDto) { return this.draws.updateRegistrationPayment(id, eventId, registrationId, dto.paymentStatus); }
  @Delete(':id/events/:eventId/registrations/:playerId') withdraw(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Param('playerId', ParseUUIDPipe) playerId: string) { return this.draws.withdrawPlayer(id, eventId, playerId); }
  @Get(':id/events/:eventId/draw') getDraw(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string) { return this.draws.getDraw(id, eventId); }
  @Post(':id/events/:eventId/draw') generateDraw(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string) { return this.draws.generateDraw(id, eventId); }
  @Patch(':id/events/:eventId/draw/swap') swapDrawPlayers(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Body() dto: DrawSwapDto) { return this.draws.swapPlayers(id, eventId, dto.player1Id, dto.player2Id); }
  @Patch(':id/events/:eventId/matches/:matchId/result') recordResult(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Param('matchId', ParseUUIDPipe) matchId: string, @Body() dto: MatchResultDto) { return this.draws.recordResult(id, eventId, matchId, dto); }
  @Patch(':id/events/:eventId/matches/:matchId/setup') configureMatch(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Param('matchId', ParseUUIDPipe) matchId: string, @Body() dto: MatchSetupDto) { return this.draws.configureMatch(id, eventId, matchId, dto); }
  @Post(':id/events/:eventId/matches/:matchId/start') startMatch(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Param('matchId', ParseUUIDPipe) matchId: string) { return this.draws.startMatch(id, eventId, matchId); }
  @Get(':id/events/:eventId/matches/:matchId/scoring') getScoring(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Param('matchId', ParseUUIDPipe) matchId: string) { return this.draws.getScoring(id, eventId, matchId); }
  @Post(':id/events/:eventId/matches/:matchId/points') recordPoint(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Param('matchId', ParseUUIDPipe) matchId: string, @Body() dto: MatchPointDto) { return this.draws.recordPoint(id, eventId, matchId, dto); }
  @Delete(':id/events/:eventId/matches/:matchId/points/last') undoLastPoint(@Param('id', ParseUUIDPipe) id: string, @Param('eventId', ParseUUIDPipe) eventId: string, @Param('matchId', ParseUUIDPipe) matchId: string) { return this.draws.undoLastPoint(id, eventId, matchId); }
}
