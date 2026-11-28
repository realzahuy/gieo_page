import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class ContactDto {
  @IsString() @Length(2, 120) fullName!: string;
  @IsOptional() @IsString() @MaxLength(160) organization?: string;
  @Transform(({ value }: { value: string }) => value.trim().toLowerCase())
  @IsEmail()
  email!: string;
  @IsOptional() @IsString() @MaxLength(32) phone?: string;
  @IsString() @Length(2, 120) needType!: string;
  @IsString() @Length(10, 4000) message!: string;
  @IsBoolean() consent!: boolean;
  @IsOptional() @IsString() @MaxLength(0) website?: string;
}

export class EventRegistrationDto {
  @IsString() @Length(2, 120) fullName!: string;
  @Transform(({ value }: { value: string }) => value.trim().toLowerCase())
  @IsEmail()
  email!: string;
  @IsOptional() @IsString() @MaxLength(32) phone?: string;
  @IsOptional() @IsString() @MaxLength(160) organization?: string;
  @IsOptional() @IsString() @MaxLength(80) attendeeRole?: string;
  @IsOptional() @IsString() @MaxLength(160) participationChoice?: string;
  @IsBoolean() consent!: boolean;
  @IsOptional() @IsString() @MaxLength(0) website?: string;
}
