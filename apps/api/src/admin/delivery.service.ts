import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DB, Database } from '../db/db.module';
import { deliveryDistricts, deliveryRegions, settings } from '../db/schema';
import { DeliveryService } from '../delivery/delivery.service';
import { AuditService } from './audit.service';
import { DeliverySettingsDto, UpdateRegionDto } from './dto/admin.dto';
import type { Staff } from './staff.guard';

const slug = (s: string) => s.toLowerCase().replace(/[‘’ʻ'`]/g, '').replace(/[^a-z0-9а-яё]+/gi, '-').replace(/^-+|-+$/g, '') || 'tuman';

@Injectable()
export class AdminDeliveryService {
  constructor(@Inject(DB) private readonly db: Database, private readonly delivery: DeliveryService, private readonly audit: AuditService) {}

  /** Admin har doim yangi ma'lumotni ko'rishi uchun kesh o'tkazib yuboriladi */
  async get() {
    this.delivery.invalidate();
    return this.delivery.list();
  }

  async updateRegion(id: string, dto: UpdateRegionDto, staff: Staff) {
    const [cur] = await this.db.select().from(deliveryRegions).where(eq(deliveryRegions.id, id)).limit(1);
    if (!cur) throw new NotFoundException({ code: 'REGION_NOT_FOUND' });
    const daysMin = dto.daysMin ?? cur.daysMin;
    const daysMax = dto.daysMax ?? cur.daysMax;
    if (daysMin > daysMax) throw new BadRequestException({ code: 'INVALID_DAYS' });
    await this.db.update(deliveryRegions).set({ fee: dto.fee ?? cur.fee, daysMin, daysMax }).where(eq(deliveryRegions.id, id));
    this.delivery.invalidate();
    await this.audit.log(staff, 'delivery.region', 'region', id, { fee: `${cur.fee} -> ${dto.fee ?? cur.fee}`, days: `${cur.daysMin}-${cur.daysMax} -> ${daysMin}-${daysMax}` });
    return this.get();
  }

  async addDistrict(regionId: string, name: string, staff: Staff) {
    const [r] = await this.db.select({ id: deliveryRegions.id }).from(deliveryRegions).where(eq(deliveryRegions.id, regionId)).limit(1);
    if (!r) throw new NotFoundException({ code: 'REGION_NOT_FOUND' });
    const id = slug(name);
    const [dup] = await this.db.select().from(deliveryDistricts).where(and(eq(deliveryDistricts.regionId, regionId), eq(deliveryDistricts.id, id))).limit(1);
    if (dup) throw new ConflictException({ code: 'DISTRICT_EXISTS' });
    await this.db.insert(deliveryDistricts).values({ regionId, id, name: name.trim() });
    this.delivery.invalidate();
    await this.audit.log(staff, 'delivery.district.add', 'region', regionId, { name });
    return this.get();
  }

  async removeDistrict(regionId: string, districtId: string, staff: Staff) {
    const res = await this.db.delete(deliveryDistricts).where(and(eq(deliveryDistricts.regionId, regionId), eq(deliveryDistricts.id, districtId))).returning();
    if (!res.length) throw new NotFoundException({ code: 'DISTRICT_NOT_FOUND' });
    this.delivery.invalidate();
    await this.audit.log(staff, 'delivery.district.remove', 'region', regionId, { name: res[0].name });
    return this.get();
  }

  async updateSettings(dto: DeliverySettingsDto, staff: Staff) {
    const upsert = (key: string, value: number) => this.db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
    if (dto.freeFrom !== undefined) await upsert('freeDeliveryFrom', dto.freeFrom);
    if (dto.expressMultiplier !== undefined) await upsert('expressMultiplier', dto.expressMultiplier);
    this.delivery.invalidate();
    await this.audit.log(staff, 'delivery.settings', 'settings', undefined, { ...dto });
    return this.get();
  }
}
