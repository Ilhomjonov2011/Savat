import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const PHONE = /^998\d{9}$/;

export class RegisterDto {
  @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @Matches(PHONE, { message: 'phone must look like 998901234567' }) phone!: string;
  @IsString() @MinLength(8) @MaxLength(128) password!: string;
  @IsOptional() @IsEmail() @MaxLength(120) email?: string;
}

export class LoginDto {
  @Matches(PHONE) phone!: string;
  @IsString() @MinLength(1) @MaxLength(128) password!: string;
}
