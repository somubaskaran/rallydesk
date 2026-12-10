import { IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class PlayerDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsOptional() @IsString() @MaxLength(120) club?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsString() @IsNotEmpty() @MaxLength(60) category: string;
  @IsOptional() @IsString() @MaxLength(30) ageGroup?: string;
  @IsOptional() @IsString() @MaxLength(30) skillLevel?: string;
  @IsOptional() @IsIn(['Right', 'Left']) playingHand?: string;
  @IsOptional() @IsIn(['Active', 'Pending', 'Expired']) membership?: string;
  @IsOptional() @IsString() @MaxLength(120) coach?: string;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) membershipExpiresAt?: string;
}
