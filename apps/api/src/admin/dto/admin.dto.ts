import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ORDER_STATUSES } from '../../orders/order.entity';
import { STAFF_ROLES } from '../permissions';

const IMAGE = /^(\/uploads\/[\w.-]+|\/img\/[\w./-]+|https:\/\/[^\s]+)$/;

export class ProductInputDto {
  @IsString() @MinLength(1) @MaxLength(120) nameUz!: string;
  @IsString() @MinLength(1) @MaxLength(120) nameRu!: string;
  @IsString() @MinLength(1) @MaxLength(120) nameEn!: string;
  @IsString() @MinLength(1) @MaxLength(2000) descriptionUz!: string;
  @IsString() @MinLength(1) @MaxLength(2000) descriptionRu!: string;
  @IsString() @MinLength(1) @MaxLength(2000) descriptionEn!: string;
  @IsString() @MinLength(1) @MaxLength(40) type!: string;
  @IsString() @MaxLength(40) categoryId!: string;
  @IsString() @MinLength(1) @MaxLength(60) brand!: string;
  /** Oddiy (chegirmasiz) narx. Chegirmadan keyingi narx serverda hisoblanadi. */
  @Type(() => Number) @IsInt() @Min(1) @Max(1_000_000_000) price!: number;
  @Type(() => Number) @IsInt() @Min(0) @Max(90) discountPercent!: number;
  @Type(() => Number) @IsInt() @Min(0) @Max(1_000_000) stock!: number;
  @Matches(IMAGE, { message: 'image must be an /uploads/..., /img/... or https:// URL' }) @MaxLength(300) image!: string;
  @IsBoolean() isActive!: boolean;
}
export class UpdateProductDto extends PartialType(ProductInputDto) {}

export class ProductsQueryDto {
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() @MaxLength(40) category?: string;
  @IsOptional() @IsIn(['active', 'archived', 'low']) status?: 'active' | 'archived' | 'low';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class CategoryInputDto {
  @IsString() @MinLength(1) @MaxLength(60) nameUz!: string;
  @IsString() @MinLength(1) @MaxLength(60) nameRu!: string;
  @IsString() @MinLength(1) @MaxLength(60) nameEn!: string;
  @IsString() @MaxLength(8) icon!: string;
  @IsOptional() @IsString() @MaxLength(40) parentId?: string | null;
}
export class UpdateCategoryDto extends PartialType(CategoryInputDto) {}

export class OrdersQueryDto {
  @IsOptional() @IsIn([...ORDER_STATUSES]) status?: (typeof ORDER_STATUSES)[number];
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() @MaxLength(40) userId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}
export class ChangeStatusDto {
  @IsIn([...ORDER_STATUSES]) status!: (typeof ORDER_STATUSES)[number];
}

export class PageQueryDto {
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

export class AddStaffDto {
  @Matches(/^998\d{9}$/) phone!: string;
  @IsIn(STAFF_ROLES) role!: (typeof STAFF_ROLES)[number];
}
export class ChangeRoleDto {
  @IsIn([...STAFF_ROLES, 'CUSTOMER']) role!: (typeof STAFF_ROLES)[number] | 'CUSTOMER';
}

export class CouponInputDto {
  @Matches(/^[A-Za-z0-9_-]{3,30}$/, { message: 'code: 3-30 ta harf, raqam, _ yoki -' }) code!: string;
  @IsIn(['percent', 'fixed']) type!: 'percent' | 'fixed';
  @Type(() => Number) @IsInt() @Min(1) @Max(1_000_000_000) value!: number;
  @Type(() => Number) @IsInt() @Min(0) @Max(1_000_000_000) minOrder!: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(1_000_000) maxUses?: number | null;
  @IsOptional() @IsString() @MaxLength(40) expiresAt?: string | null;
  @IsBoolean() isActive!: boolean;
}
export class UpdateCouponDto extends PartialType(CouponInputDto) {}

export class ReviewsQueryDto {
  @IsOptional() @IsIn(['visible', 'hidden']) status?: 'visible' | 'hidden';
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}
export class ReviewStatusDto {
  @IsIn(['visible', 'hidden']) status!: 'visible' | 'hidden';
}

export class UpdateRegionDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(1_000_000) fee?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(30) daysMin?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(30) daysMax?: number;
}
export class DistrictDto {
  @IsString() @MinLength(2) @MaxLength(60) name!: string;
}
export class DeliverySettingsDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(1_000_000_000) freeFrom?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) expressMultiplier?: number;
}
