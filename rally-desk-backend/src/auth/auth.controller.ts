import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { AdminOnlyGuard } from './admin-only.guard';
import { AuthService } from './auth.service';
import { BootstrapAdminDto, CreateUserDto, LoginDto, SelectRoleDto, UpdateUserDto } from './auth.dto';
import { Public } from './public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public() @Get('bootstrap-status') bootstrapStatus() { return this.auth.bootstrapStatus(); }
  @Public() @Post('bootstrap') bootstrap(@Body() dto: BootstrapAdminDto) { return this.auth.bootstrapAdmin(dto); }
  @Public() @Post('login') login(@Body() dto: LoginDto) { return this.auth.login(dto); }
  @Get('me') me(@Req() req: any) { return this.auth.current(req.user); }
  @Post('role') selectRole(@Req() req: any, @Body() dto: SelectRoleDto) { return this.auth.selectRole(req.user, dto.role); }
  @UseGuards(AdminOnlyGuard) @Get('users') listUsers() { return this.auth.listUsers(); }
  @UseGuards(AdminOnlyGuard) @Post('users') createUser(@Body() dto: CreateUserDto) { return this.auth.createUser(dto); }
  @UseGuards(AdminOnlyGuard) @Patch('users/:id') updateUser(@Param('id') id: string, @Body() dto: UpdateUserDto, @Req() req: any) { return this.auth.updateUser(id, dto, req.user.sub); }
}
