import { BadRequestException, Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { asc, eq, sql } from 'drizzle-orm';
import { DB, Database } from '../db/db.module';
import { deliveryDistricts, deliveryRegions, settings } from '../db/schema';
import { regions as defaultRegions, Region } from './delivery.data';

export type DeliveryMethod = 'standard' | 'express';
export interface DeliveryInfo { regions: Region[]; freeFrom: number; expressMultiplier: number }

export const DEFAULT_FREE_FROM = 1_000_000; // shu summadan yuqorida standart yetkazish bepul
export const DEFAULT_EXPRESS_MULTIPLIER = 2;
const CACHE_MS = 30_000;

@Injectable()
export class DeliveryService implements OnModuleInit {
  private cache?: { at: number; data: DeliveryInfo };

  constructor(@Inject(DB) private readonly db: Database) {}

  /** Baza bo'sh bo'lsa (yangi sayt), standart hududlar va tumanlar bilan to'ldiriladi */
  async onModuleInit() {
    const [{ n }] = await this.db.select({ n: sql<number>`count(*)::int` }).from(deliveryRegions);
    if (n > 0) return;
    await this.db.transaction(async (tx) => {
      await tx.insert(deliveryRegions).values(defaultRegions.map((r, i) => ({ id: r.id, nameUz: r.name.uz, nameRu: r.name.ru, nameEn: r.name.en, fee: r.fee, daysMin: r.days[0], daysMax: r.days[1], sortOrder: i })));
      await tx.insert(deliveryDistricts).values(defaultRegions.flatMap((r) => r.districts.map((d) => ({ regionId: r.id, id: d.id, name: d.name }))));
    });
    new Logger('Delivery').log(`${defaultRegions.length} ta hudud va tumanlar bazaga yuklandi.`);
  }

  /** Admin o'zgartirgach keshni tozalash uchun */
  invalidate() { this.cache = undefined; }

  async list(): Promise<DeliveryInfo> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS) return this.cache.data;
    const [regionRows, districtRows, settingRows] = await Promise.all([
      this.db.select().from(deliveryRegions).orderBy(asc(deliveryRegions.sortOrder)),
      this.db.select().from(deliveryDistricts).orderBy(asc(deliveryDistricts.name)),
      this.db.select().from(settings),
    ]);
    const get = (key: string, fallback: number) => { const v = settingRows.find((s) => s.key === key)?.value; return typeof v === 'number' ? v : fallback; };
    const data: DeliveryInfo = {
      regions: regionRows.map((r) => ({ id: r.id, name: { uz: r.nameUz, ru: r.nameRu, en: r.nameEn }, fee: r.fee, days: [r.daysMin, r.daysMax], districts: districtRows.filter((d) => d.regionId === r.id).map((d) => ({ id: d.id, name: d.name })) })),
      freeFrom: get('freeDeliveryFrom', DEFAULT_FREE_FROM),
      expressMultiplier: get('expressMultiplier', DEFAULT_EXPRESS_MULTIPLIER),
    };
    this.cache = { at: Date.now(), data };
    return data;
  }

  /** Yetkazish narxi serverda hisoblanadi: frontend yuborgan summaga ishonilmaydi. */
  async quote(regionId: string, districtId: string, method: DeliveryMethod, subtotal: number) {
    const info = await this.list();
    const region = info.regions.find((r) => r.id === regionId);
    const district = region?.districts.find((d) => d.id === districtId);
    if (!region || !district) throw new BadRequestException({ code: 'INVALID_ADDRESS' });
    const express = method === 'express';
    const fee = express ? region.fee * info.expressMultiplier : subtotal >= info.freeFrom ? 0 : region.fee;
    const days: [number, number] = express ? [1, Math.max(1, Math.ceil(region.days[1] / 2))] : region.days;
    return { region, district, fee, days };
  }
}
