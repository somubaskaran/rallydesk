import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { NullTextToNull } from '../common/null-text-to-null.decorator';

export class PlayerDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsOptional() @IsString() @MaxLength(120) club?: string;
  @ValidateIf((object: PlayerDto, value) => !!object.initialPassword || (value !== '' && value !== undefined && value !== null)) @IsEmail() @MaxLength(254) email?: string;
  @ValidateIf((_object, value) => value !== undefined) @IsString() @MinLength(8) @MaxLength(128) initialPassword?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsString() @IsNotEmpty() @MaxLength(60) category: string;
  @IsOptional() @IsString() @MaxLength(30) ageGroup?: string;
  @IsOptional() @IsString() @MaxLength(30) skillLevel?: string;
  @IsOptional() @IsIn(['Right', 'Left']) playingHand?: string;
  @IsOptional() @IsIn(['Active', 'Pending', 'Expired']) membership?: string;
  @IsOptional() @IsString() @MaxLength(120) coach?: string;
  @NullTextToNull() @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) membershipExpiresAt?: string | null;
  @IsOptional() @IsString() @MaxLength(1_400_000) @Matches(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/) profilePhoto?: string | null;
}
