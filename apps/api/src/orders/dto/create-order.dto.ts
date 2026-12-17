import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class OrderItemDto {
  @IsString() @MaxLength(20) productId!: string;
  @IsInt() @Min(1) @Max(20) quantity!: number;
}

export class CreateOrderDto {
  @IsString() @MinLength(2) @MaxLength(80) customerName!: string;
  @Matches(/^998\d{9}$/, { message: 'phone must look like 998901234567' }) phone!: string;
  @IsString() @MaxLength(40) regionId!: string;
  @IsString() @MaxLength(60) districtId!: string;
  @IsString() @MinLength(5) @MaxLength(200) address!: string;
  @IsIn(['standard', 'express']) method!: 'standard' | 'express';
  // Hozircha faqat naqd to'lov. Click/Payme/Uzum webhook bilan keyingi bosqichda qo'shiladi.
  @IsIn(['cash']) payment!: 'cash';
  @IsOptional() @IsString() @MaxLength(300) comment?: string;
  @IsOptional() @IsString() @MaxLength(40) couponCode?: string;
  @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => OrderItemDto) items!: OrderItemDto[];
}

export class TrackOrderDto {
  @IsOptional() @Matches(/^998\d{9}$/) phone?: string;
}

export class CouponPreviewDto {
  @IsString() @MinLength(1) @MaxLength(40) code!: string;
  @ArrayMinSize(1) @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => OrderItemDto) items!: OrderItemDto[];
}
