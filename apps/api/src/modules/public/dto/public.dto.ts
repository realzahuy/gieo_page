import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

/**
 * Vietnamese phone number after spaces, dots, dashes and brackets are removed: mobile
 * (03/05/07/08/09 + 8 digits) or landline (02 + 9 digits), with a leading 0, 84 or +84.
 */
const VIETNAM_PHONE = /^(?:\+84|84|0)(?:[35789]\d{8}|2\d{9})$/;
const PHONE_MESSAGE = 'Số điện thoại chưa hợp lệ.';

/** Strips separators; an empty phone counts as not given. */
const normalizePhone = ({ value }: { value: unknown }) => {
  if (typeof value !== 'string') return value;
  const digits = value.replace(/[\s.\-()]/g, '');
  return digits || undefined;
};

export class ContactDto {
  @IsString() @Length(2, 120) fullName!: string;
  @Transform(({ value }: { value: string }) => value.trim().toLowerCase())
  @IsEmail({}, { message: 'Email chưa đúng định dạng.' })
  email!: string;
  @IsString() @Length(10, 4000) message!: string;
  @IsBoolean() consent!: boolean;
  @IsOptional() @IsString() @MaxLength(0) website?: string;
}

export class EventRegistrationDto {
  @IsString() @Length(2, 120) fullName!: string;
  @Transform(({ value }: { value: string }) => value.trim().toLowerCase())
  @IsEmail({}, { message: 'Email chưa đúng định dạng.' })
  email!: string;
  @Transform(normalizePhone)
  @IsOptional()
  @IsString()
  @Matches(VIETNAM_PHONE, { message: PHONE_MESSAGE })
  phone?: string;
  @IsOptional() @IsString() @MaxLength(160) organization?: string;
  @IsOptional() @IsString() @MaxLength(80) attendeeRole?: string;
  @IsBoolean() consent!: boolean;
  @IsOptional() @IsString() @MaxLength(0) website?: string;
}
