import { ArrayMinSize, IsArray, IsBoolean, IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export const APP_ROLES = ['Admin', 'Organizer', 'Manager', 'Receptionist', 'Coach', 'Umpire', 'Referee', 'Player'] as const;
export type AppRoleName = typeof APP_ROLES[number];

export class LoginDto {
  @IsEmail() @MaxLength(254) email: string;
  @IsString() @MinLength(8) @MaxLength(128) password: string;
  @IsOptional() @IsIn(APP_ROLES) activeRole?: AppRoleName;
}

export class BootstrapAdminDto {
  @IsEmail() @MaxLength(254) email: string;
  @IsString() @IsNotEmpty() @MaxLength(120) displayName: string;
  @IsString() @MinLength(12) @MaxLength(128) password: string;
}

export class CreateUserDto {
  @IsEmail() @MaxLength(254) email: string;
  @IsString() @IsNotEmpty() @MaxLength(120) displayName: string;
  @IsString() @MinLength(8) @MaxLength(128) password: string;
  @IsArray() @ArrayMinSize(1) @IsIn(APP_ROLES, { each: true }) roles: AppRoleName[];
}

export class UpdateUserDto {
  @IsEmail() @MaxLength(254) email: string;
  @IsString() @IsNotEmpty() @MaxLength(120) displayName: string;
  @IsArray() @ArrayMinSize(1) @IsIn(APP_ROLES, { each: true }) roles: AppRoleName[];
  @IsBoolean() active: boolean;
}

export class SelectRoleDto {
  @IsIn(APP_ROLES) role: AppRoleName;
}
