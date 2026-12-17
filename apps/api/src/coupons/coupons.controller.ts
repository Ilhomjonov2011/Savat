import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CouponPreviewDto } from '../orders/dto/create-order.dto';
import { CouponsService } from './coupons.service';

@ApiTags('coupons')
@Controller('coupons')
export class CouponsController {
  constructor(private readonly coupons: CouponsService) {}

  // Kodni taxmin qilib topishga qarshi qattiq limit
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @HttpCode(200)
  @Post('preview')
  preview(@Body() dto: CouponPreviewDto) {
    return this.coupons.preview(dto.code, dto.items);
  }
}
