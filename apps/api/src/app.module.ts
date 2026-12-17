import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AdminModule } from './admin/admin.module';
import { AccountModule } from './account/account.module';
import { AuthModule } from './auth/auth.module';
import { CouponsModule } from './coupons/coupons.module';
import { ReviewsModule } from './reviews/reviews.module';
import { DbModule } from './db/db.module';
import { DeliveryModule } from './delivery/delivery.module';
import { HealthController } from './health/health.controller';
import { OrdersModule } from './orders/orders.module';
import { ProductsModule } from './products/products.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // RATE LIMIT: har bir IP uchun umumiy chegara. Limit oshsa 429 qaytadi.
    // Alohida endpointlarda @Throttle() bilan qattiqroq limit qo'yiladi (login, buyurtma).
    ThrottlerModule.forRoot({
      errorMessage: 'Juda ko‘p so‘rov yuborildi. Birozdan keyin urinib ko‘ring.',
      throttlers: [{ name: 'default', ttl: 60_000, limit: Number(process.env.GLOBAL_RATE_LIMIT ?? 120) }],
    }),
    DbModule,
    ProductsModule,
    DeliveryModule,
    AuthModule,
    CouponsModule,
    ReviewsModule,
    OrdersModule,
    AccountModule,
    AdminModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
