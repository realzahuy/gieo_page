import { ScopeType } from '@gieo/database';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export class CheckinDto {
  @IsString() @Length(32, 128) token!: string;
  @IsIn(['IN', 'OUT']) type!: 'IN' | 'OUT';
}

export class AssignRoleDto {
  @IsString() userId!: string;
  @IsString() roleCode!: string;
  @IsEnum(ScopeType) scopeType!: ScopeType;
  @IsOptional() @IsString() @MaxLength(80) scopeId?: string;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}/u) validUntil?: string;
}

/** A new account, created by an admin with one role for the whole site. */
export class CreateAccountDto {
  @Transform(({ value }: { value: string }) => value.trim())
  @IsString()
  @Length(2, 120)
  fullName!: string;
  @Transform(({ value }: { value: string }) => value.trim().toLowerCase())
  @IsEmail()
  @MaxLength(254)
  email!: string;
  @IsString() @MaxLength(80) roleCode!: string;
}

export class AccountStatusDto {
  @IsBoolean() isActive!: boolean;
}
