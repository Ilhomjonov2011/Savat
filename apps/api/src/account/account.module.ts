import { Module } from '@nestjs/common';
import { DeliveryModule } from '../delivery/delivery.module';
import { OrdersModule } from '../orders/orders.module';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';

@Module({ imports: [DeliveryModule, OrdersModule], controllers: [AccountController], providers: [AccountService] })
export class AccountModule {}
