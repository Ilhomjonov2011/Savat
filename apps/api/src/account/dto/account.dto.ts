import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) name?: string;
  @IsOptional() @IsEmail() @MaxLength(120) email?: string;
}

export class ChangePasswordDto {
  @IsString() @MaxLength(128) current!: string;
  @IsString() @MinLength(8) @MaxLength(128) next!: string;
}

export class CreateAddressDto {
  @IsString() @MinLength(1) @MaxLength(40) label!: string;
  @IsString() @MaxLength(40) regionId!: string;
  @IsString() @MaxLength(60) districtId!: string;
  @IsString() @MinLength(5) @MaxLength(200) street!: string;
}
