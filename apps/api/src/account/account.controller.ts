import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { AuthUser, REFRESH_COOKIE } from '../auth/auth.types';
import { OrdersService } from '../orders/orders.service';
import { AccountService } from './account.service';
import { ChangePasswordDto, CreateAddressDto, UpdateProfileDto } from './dto/account.dto';

@ApiTags('account')
@UseGuards(AuthGuard)
@Controller('account')
export class AccountController {
  constructor(private readonly account: AccountService, private readonly orders: OrdersService) {}

  @Patch('profile')
  profile(@CurrentUser() u: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.account.updateProfile(u.id, dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(204)
  @Post('password')
  async password(@CurrentUser() u: AuthUser, @Body() dto: ChangePasswordDto, @Req() req: Request) {
    await this.account.changePassword(u.id, dto, req.cookies?.[REFRESH_COOKIE]);
  }

  @Get('orders')
  myOrders(@CurrentUser() u: AuthUser) {
    return this.orders.listForUser(u.id);
  }

  @Get('addresses')
  addresses(@CurrentUser() u: AuthUser) {
    return this.account.listAddresses(u.id);
  }
  @Post('addresses')
  addAddress(@CurrentUser() u: AuthUser, @Body() dto: CreateAddressDto) {
    return this.account.addAddress(u.id, dto);
  }
  @HttpCode(204)
  @Delete('addresses/:id')
  removeAddress(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.account.removeAddress(u.id, id);
  }

  @Get('favorites/ids')
  favoriteIds(@CurrentUser() u: AuthUser) {
    return this.account.favoriteIds(u.id);
  }
  @Get('favorites')
  favorites(@CurrentUser() u: AuthUser) {
    return this.account.favoriteProducts(u.id);
  }
  @HttpCode(204)
  @Put('favorites/:productId')
  addFavorite(@CurrentUser() u: AuthUser, @Param('productId') productId: string) {
    return this.account.addFavorite(u.id, productId);
  }
  @HttpCode(204)
  @Delete('favorites/:productId')
  removeFavorite(@CurrentUser() u: AuthUser, @Param('productId') productId: string) {
    return this.account.removeFavorite(u.id, productId);
  }
}
