import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * A new password: at least 8 characters with a lowercase and an uppercase letter, a digit and
 * a symbol (the web forms show the same rule).
 */
const StrongPassword = () =>
  applyDecorators(
    IsString(),
    MinLength(8),
    MaxLength(128),
    Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/u, {
      message: 'Mật khẩu cần ít nhất 8 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt.',
    }),
  );

const emailTransform = Transform(({ value }: { value: string }) => value.trim().toLowerCase());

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
  @StrongPassword()
  password!: string;
}

/** Own account details. Changing the email asks for the current password. */
export class UpdateProfileDto {
  @Transform(({ value }: { value: string }) => value.trim())
  @IsString()
  @Length(2, 120)
  fullName!: string;
  @emailTransform @IsEmail() @MaxLength(254) email!: string;
  @IsOptional() @IsString() @MaxLength(128) currentPassword?: string;
}

export class ChangePasswordDto {
  @IsString() @MinLength(1) currentPassword!: string;
  @StrongPassword()
  newPassword!: string;
}
