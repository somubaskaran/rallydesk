import { Transform, Type } from 'class-transformer';
import { ArrayMinSize, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength, Min, ValidateNested } from 'class-validator';
import { NullTextToNull } from '../common/null-text-to-null.decorator';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export class EventDto {
  @IsOptional() @IsUUID() id?: string;
  @IsString() @IsNotEmpty() name: string;
  @IsString() @IsNotEmpty() ageGroup: string;
  @IsOptional() @IsIn(['Knockout', 'RoundRobin']) format?: 'Knockout' | 'RoundRobin';
  @IsInt() @Min(0) entryFee: number;
  @IsInt() @Min(2) maxEntries: number;
}

export class TournamentDto {
  @IsString() @IsNotEmpty() name: string;
  @IsString() @IsNotEmpty() venue: string;
  @Matches(DATE, { message: 'startDate must be a date (YYYY-MM-DD)' }) startDate: string;
  @Matches(DATE, { message: 'endDate must be a date (YYYY-MM-DD)' }) endDate: string;
  @Matches(DATE, { message: 'registrationDeadline must be a date (YYYY-MM-DD)' }) registrationDeadline: string;
  @IsIn(['draft', 'open']) status: 'draft' | 'open';
  @ValidateNested({ each: true }) @Type(() => EventDto) @ArrayMinSize(1, { message: 'Add at least one event.' })
  events: EventDto[];
}

export class RegistrationDto {
  @IsUUID() playerId: string;
  @NullTextToNull() @IsOptional() @IsUUID() partnerPlayerId?: string | null;
  @Transform(({ value }) => {
    if (typeof value === 'string' && value.trim().toLowerCase() === 'null') return null;
    return value === undefined || value === null ? value : Number(value);
  }, { toClassOnly: true })
  @IsOptional() @IsInt() @Min(1) seed?: number | null;
}

export class RegistrationPaymentDto {
  @IsIn(['Pending', 'Paid', 'Waived', 'Refunded']) paymentStatus: 'Pending' | 'Paid' | 'Waived' | 'Refunded';
}

export class MatchResultDto {
  @IsUUID() winnerId: string;
  @NullTextToNull() @IsOptional() @IsString() @MaxLength(100) score?: string | null;
  @IsIn(['Complete', 'Walkover', 'Retired']) status: 'Complete' | 'Walkover' | 'Retired';
}

export class MatchPointDto {
  @IsUUID() pointWinnerId: string;
}

export class MatchSetupDto {
  @Type(() => Number) @IsIn([1, 3, 5]) bestOf: 1 | 3 | 5;
  @Type(() => Number) @IsIn([15, 21, 30]) pointsToWin: 15 | 21 | 30;
  @IsString() @IsNotEmpty() @MaxLength(120) assignedOfficialName: string;
}

export class DrawSwapDto {
  @IsUUID() player1Id: string;
  @IsUUID() player2Id: string;
}
