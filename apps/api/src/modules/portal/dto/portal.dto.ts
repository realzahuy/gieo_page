import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateProfileDto {
  @IsOptional() @IsString() @Length(2, 120) fullName?: string;
  @IsOptional() @IsString() @MaxLength(32) phone?: string;
  @IsOptional() @IsString() @MaxLength(120) province?: string;
  @IsOptional() @IsString() @MaxLength(160) organization?: string;
  @IsOptional() @IsString() @MaxLength(160) expertise?: string;
  @IsOptional() @IsString() @MaxLength(3000) publicBio?: string;
  @IsOptional() @IsBoolean() publicProfile?: boolean;
  @IsOptional() @IsString() @MaxLength(500) avatarUrl?: string;
}

export class ProjectApplicationDto {
  @IsString() @Length(10, 3000) motivation!: string;
}

export class ContributionDto {
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsString() eventId?: string;
  @IsString() @Length(2, 80) type!: string;
  @IsString() @Length(2, 200) title!: string;
  @IsString() @Length(10, 4000) description!: string;
  @Type(() => Number) @IsNumber() @Min(0) @Max(10000) hours!: number;
  @IsOptional() @IsString() @MaxLength(500) evidenceUrl?: string;
  @IsString() occurredAt!: string;
}

export class IdeaDto {
  @IsString() @Length(4, 200) title!: string;
  @IsString() @Length(10, 5000) description!: string;
}

export class PrivacyRequestDto {
  @IsIn(['ACCESS', 'CORRECTION', 'EXPORT', 'DELETION']) type!:
    'ACCESS' | 'CORRECTION' | 'EXPORT' | 'DELETION';
  @IsOptional() @IsString() @MaxLength(3000) note?: string;
}

export class TaskStatusDto {
  @IsIn(['TODO', 'IN_PROGRESS', 'COMPLETED']) status!: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
}
