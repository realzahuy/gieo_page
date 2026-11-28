import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const emailTransform = Transform(({ value }: { value: string }) => value.trim().toLowerCase());

export class RegisterDto {
  @IsString() @Length(2, 120) fullName!: string;
  @emailTransform @IsEmail() @MaxLength(254) email!: string;
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/u)
  password!: string;
  @IsString() @Length(6, 32) phone!: string;
  @IsString() @Length(2, 120) province!: string;
  @IsOptional() @IsString() @MaxLength(160) organization?: string;
  @IsOptional() @IsString() @MaxLength(160) expertise?: string;
  @IsOptional() @IsString() @MaxLength(80) desiredRole?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) interests?: string[];
  @IsOptional() @IsString() @MaxLength(2000) skills?: string;
  @IsOptional() @IsString() @MaxLength(3000) experience?: string;
  @IsOptional() @IsString() @MaxLength(3000) motivation?: string;
  @IsBoolean() consent!: boolean;
  @IsOptional() @IsBoolean() publicProfile?: boolean;
}

export class LoginDto {
  @emailTransform @IsEmail() email!: string;
  @IsString() @MinLength(1) @MaxLength(128) password!: string;
}

export class TokenDto {
  @IsString() @Length(32, 128) token!: string;
}

export class ForgotPasswordDto {
  @emailTransform @IsEmail() email!: string;
}

export class ResetPasswordDto extends TokenDto {
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/u)
  password!: string;
}

export class ChangePasswordDto {
  @IsString() @MinLength(1) currentPassword!: string;
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/u)
  newPassword!: string;
}
