import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, OptionalAuthGuard } from '../auth/auth.guard';
import { AuthUser } from '../auth/auth.types';
import { CreateOrderDto, TrackOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

// Sinov uchun muhit o'zgaruvchisi bilan o'zgartiriladi, odatiy qiymat 5
const CREATE_LIMIT = Number(process.env.ORDER_RATE_LIMIT ?? 5);

@ApiTags('orders')
@UseGuards(OptionalAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  // Buyurtma yaratish: eng qattiq limit (spam va ombor bilan o'ynashga qarshi)
  @Throttle({ default: { limit: CREATE_LIMIT, ttl: 60_000 } })
  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user?: AuthUser) {
    return this.orders.create(dto, user);
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Get(':id')
  track(@Param('id') id: string, @Query() q: TrackOrderDto, @CurrentUser() user?: AuthUser) {
    return this.orders.track(id, q.phone, user);
  }
}
