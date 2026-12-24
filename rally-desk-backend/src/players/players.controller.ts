import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { WriteGuard } from '../tournaments/write.guard';
import { PlayerDto } from './player.dto';
import { PlayersService } from './players.service';

@Controller('players')
@UseGuards(WriteGuard)
export class PlayersController {
  constructor(private readonly service: PlayersService) {}
  @Get() findAll() { return this.service.findAll(); }
  @Get(':id/tournament-history') tournamentHistory(@Param('id', ParseUUIDPipe) id: string) { return this.service.tournamentHistory(id); }
  @Get(':id') findOne(@Param('id', ParseUUIDPipe) id: string) { return this.service.findOne(id); }
  @Post() create(@Body() dto: PlayerDto) { return this.service.create(dto); }
  @Put(':id') update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PlayerDto) { return this.service.update(id, dto); }
  @Delete(':id') remove(@Param('id', ParseUUIDPipe) id: string) { return this.service.remove(id); }
}
