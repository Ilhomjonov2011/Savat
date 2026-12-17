import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { AuditService } from './audit.service';
import { AdminCouponsService } from './coupons.service';
import { AdminReviewsService } from './reviews.service';
import { AdminDeliveryService } from './delivery.service';
import { DeliveryModule } from '../delivery/delivery.module';
import { ReviewsModule } from '../reviews/reviews.module';
import { AdminCategoriesService } from './categories.service';
import { AdminCategoriesController, AdminController, AdminOrdersController, AdminPeopleController, AdminProductsController, AdminCouponsController, AdminReviewsController, AdminDeliveryController, AdminUploadsController } from './controllers';
import { ProductImportService } from './import.service';
import { AdminOrdersService } from './orders.service';
import { PeopleService } from './people.service';
import { AdminProductsService } from './products.service';
import { StaffGuard } from './staff.guard';
import { StatsService } from './stats.service';

@Module({
  imports: [OrdersModule, ReviewsModule, DeliveryModule],
  controllers: [AdminController, AdminProductsController, AdminCategoriesController, AdminOrdersController, AdminPeopleController, AdminUploadsController, AdminCouponsController, AdminReviewsController, AdminDeliveryController],
  providers: [StaffGuard, AuditService, StatsService, AdminProductsService, ProductImportService, AdminCouponsService, AdminReviewsService, AdminDeliveryService, AdminCategoriesService, AdminOrdersService, PeopleService],
})
export class AdminModule {}
