import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { memoryStorage } from 'multer';
import { AuditService } from './audit.service';
import { AdminCouponsService } from './coupons.service';
import { AdminReviewsService } from './reviews.service';
import { AdminDeliveryService } from './delivery.service';
import { AdminCategoriesService } from './categories.service';
import { AddStaffDto, DeliverySettingsDto, DistrictDto, UpdateRegionDto, ReviewsQueryDto, ReviewStatusDto, CategoryInputDto, CouponInputDto, UpdateCouponDto, ChangeRoleDto, ChangeStatusDto, OrdersQueryDto, PageQueryDto, ProductInputDto, ProductsQueryDto, UpdateCategoryDto, UpdateProductDto } from './dto/admin.dto';
import { AdminOrdersService } from './orders.service';
import { PeopleService } from './people.service';
import { ROLE_PERMISSIONS } from './permissions';
import { ProductImportService } from './import.service';
import { AdminProductsService } from './products.service';
import { CurrentStaff, Permissions, Staff, StaffGuard } from './staff.guard';
import { StatsService } from './stats.service';

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly stats: StatsService, private readonly audit: AuditService) {}

  @Get('me')
  me(@CurrentStaff() s: Staff) {
    return { id: s.id, name: s.name, role: s.role, permissions: ROLE_PERMISSIONS[s.role] };
  }

  @Permissions('dashboard:view')
  @Get('stats')
  dashboard() {
    return this.stats.dashboard(30);
  }

  @Permissions('staff:manage')
  @Get('audit')
  auditLog(@Query() q: PageQueryDto) {
    return this.audit.list(q.page, q.limit ?? 30);
  }
}

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin/products')
export class AdminProductsController {
  constructor(private readonly products: AdminProductsService, private readonly importer: ProductImportService) {}

  /** CSV orqali ommaviy yuklash. ?dryRun=true bo'lsa faqat tekshiradi. Bu yo'l ':id' dan oldin e'lon qilinishi kerak. */
  @Permissions('products:write')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('import')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 1024 * 1024, files: 1 } }))
  import(@UploadedFile() file: Express.Multer.File | undefined, @Query('dryRun') dryRun: string | undefined, @CurrentStaff() s: Staff) {
    if (!file) throw new BadRequestException({ code: 'NO_FILE' });
    return this.importer.run(file.buffer.toString('utf8'), dryRun === 'true', s);
  }

  @Permissions('products:read')
  @Get()
  list(@Query() q: ProductsQueryDto) {
    return this.products.list(q);
  }
  @Permissions('products:read')
  @Get(':id')
  get(@Param('id') id: string) {
    return this.products.get(id);
  }
  @Permissions('products:write')
  @Post()
  create(@Body() dto: ProductInputDto, @CurrentStaff() s: Staff) {
    return this.products.create(dto, s);
  }
  @Permissions('products:write')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto, @CurrentStaff() s: Staff) {
    return this.products.update(id, dto, s);
  }
  @Permissions('products:write')
  @HttpCode(204)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentStaff() s: Staff) {
    return this.products.remove(id, s);
  }
}

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin/categories')
export class AdminCategoriesController {
  constructor(private readonly categories: AdminCategoriesService) {}

  @Permissions('products:read', 'categories:write')
  @Get()
  list() {
    return this.categories.list();
  }
  @Permissions('categories:write')
  @Post()
  create(@Body() dto: CategoryInputDto, @CurrentStaff() s: Staff) {
    return this.categories.create(dto, s);
  }
  @Permissions('categories:write')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCategoryDto, @CurrentStaff() s: Staff) {
    return this.categories.update(id, dto, s);
  }
  @Permissions('categories:write')
  @HttpCode(204)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentStaff() s: Staff) {
    return this.categories.remove(id, s);
  }
}

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly orders: AdminOrdersService) {}

  @Permissions('orders:read')
  @Get()
  list(@Query() q: OrdersQueryDto) {
    return this.orders.list(q);
  }
  @Permissions('orders:read')
  @Get(':id')
  get(@Param('id') id: string) {
    return this.orders.get(id);
  }
  @Permissions('orders:write', 'orders:deliver')
  @Patch(':id/status')
  status(@Param('id') id: string, @Body() dto: ChangeStatusDto, @CurrentStaff() s: Staff) {
    return this.orders.changeStatus(id, dto.status, s);
  }
}

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin')
export class AdminPeopleController {
  constructor(private readonly people: PeopleService) {}

  @Permissions('customers:read')
  @Get('customers')
  customers(@Query() q: PageQueryDto) {
    return this.people.customers(q);
  }
  @Permissions('staff:manage')
  @Get('staff')
  staff() {
    return this.people.staff();
  }
  @Permissions('staff:manage')
  @Post('staff')
  add(@Body() dto: AddStaffDto, @CurrentStaff() s: Staff) {
    return this.people.addStaff(dto.phone, dto.role, s);
  }
  @Permissions('staff:manage')
  @Patch('staff/:id')
  role(@Param('id') id: string, @Body() dto: ChangeRoleDto, @CurrentStaff() s: Staff) {
    return this.people.setRole(id, dto.role, s);
  }
}

const SIGNATURES: { ext: string; test: (b: Buffer) => boolean }[] = [
  { ext: 'png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: 'webp', test: (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' },
];

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin/uploads')
export class AdminUploadsController {
  /** Rasm yuklash: hajm (2 MB), haqiqiy fayl turi (magic bytes), tasodifiy nom. SVG qabul qilinmaydi (ichida skript bo'lishi mumkin). */
  @Permissions('products:write')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post()
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } }))
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException({ code: 'NO_FILE' });
    const kind = SIGNATURES.find((s) => s.test(file.buffer));
    if (!kind) throw new BadRequestException({ code: 'INVALID_IMAGE' });
    const name = `${randomUUID()}.${kind.ext}`;
    const dir = join(process.cwd(), 'uploads');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), file.buffer);
    return { url: `/uploads/${name}` };
  }
}

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin/coupons')
export class AdminCouponsController {
  constructor(private readonly coupons: AdminCouponsService) {}

  @Permissions('coupons:manage')
  @Get()
  list() {
    return this.coupons.list();
  }
  @Permissions('coupons:manage')
  @Post()
  create(@Body() dto: CouponInputDto, @CurrentStaff() s: Staff) {
    return this.coupons.create(dto, s);
  }
  @Permissions('coupons:manage')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCouponDto, @CurrentStaff() s: Staff) {
    return this.coupons.update(id, dto, s);
  }
  @Permissions('coupons:manage')
  @HttpCode(204)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @CurrentStaff() s: Staff) {
    return this.coupons.remove(id, s);
  }
}

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin/reviews')
export class AdminReviewsController {
  constructor(private readonly reviews: AdminReviewsService) {}

  @Permissions('reviews:moderate')
  @Get()
  list(@Query() q: ReviewsQueryDto) {
    return this.reviews.list(q);
  }
  @Permissions('reviews:moderate')
  @Patch(':id/status')
  status(@Param('id', ParseIntPipe) id: number, @Body() dto: ReviewStatusDto, @CurrentStaff() s: Staff) {
    return this.reviews.setStatus(id, dto.status, s);
  }
  @Permissions('reviews:moderate')
  @HttpCode(204)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number, @CurrentStaff() s: Staff) {
    return this.reviews.remove(id, s);
  }
}

@ApiTags('admin')
@UseGuards(StaffGuard)
@Controller('admin/delivery')
export class AdminDeliveryController {
  constructor(private readonly delivery: AdminDeliveryService) {}

  @Permissions('delivery:manage')
  @Get()
  get() {
    return this.delivery.get();
  }
  @Permissions('delivery:manage')
  @Patch('settings')
  settings(@Body() dto: DeliverySettingsDto, @CurrentStaff() s: Staff) {
    return this.delivery.updateSettings(dto, s);
  }
  @Permissions('delivery:manage')
  @Patch('regions/:id')
  region(@Param('id') id: string, @Body() dto: UpdateRegionDto, @CurrentStaff() s: Staff) {
    return this.delivery.updateRegion(id, dto, s);
  }
  @Permissions('delivery:manage')
  @Post('regions/:id/districts')
  addDistrict(@Param('id') id: string, @Body() dto: DistrictDto, @CurrentStaff() s: Staff) {
    return this.delivery.addDistrict(id, dto.name, s);
  }
  @Permissions('delivery:manage')
  @Delete('regions/:id/districts/:districtId')
  removeDistrict(@Param('id') id: string, @Param('districtId') districtId: string, @CurrentStaff() s: Staff) {
    return this.delivery.removeDistrict(id, districtId, s);
  }
}
