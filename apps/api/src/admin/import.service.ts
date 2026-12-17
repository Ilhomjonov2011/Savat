import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { randomInt } from 'node:crypto';
import { DB, Database } from '../db/db.module';
import { categories, products } from '../db/schema';
import { AuditService } from './audit.service';
import { parseCsv } from './csv';
import { ProductInputDto } from './dto/admin.dto';
import type { Staff } from './staff.guard';

export const MAX_IMPORT_ROWS = 500;
export const CSV_COLUMNS = ['nameUz', 'nameRu', 'nameEn', 'descriptionUz', 'descriptionRu', 'descriptionEn', 'type', 'categoryId', 'brand', 'price', 'discountPercent', 'stock', 'image', 'isActive'] as const;
const OPTIONAL = new Set(['discountPercent', 'stock', 'image', 'isActive']);
const DEFAULT_IMAGE = '/img/placeholder.svg';
const FALSE_WORDS = new Set(['false', '0', 'no', 'yoq', 'yo‘q', 'yo\'q', 'нет']);

export interface ImportRowError { row: number; errors: string[] }
export interface ImportResult { ok: boolean; dryRun: boolean; total: number; valid: number; imported: number; errors: ImportRowError[]; preview: string[] }

@Injectable()
export class ProductImportService {
  constructor(@Inject(DB) private readonly db: Database, private readonly audit: AuditService) {}

  /** dryRun=true: faqat tekshiradi. Aks holda hammasi to'g'ri bo'lsa BITTA tranzaksiyada yozadi (bittasi xato bo'lsa, hech biri yozilmaydi). */
  async run(text: string, dryRun: boolean, staff: Staff): Promise<ImportResult> {
    if (text.includes('\0')) throw new BadRequestException({ code: 'INVALID_FILE' });
    const rows = parseCsv(text);
    if (rows.length < 2) throw new BadRequestException({ code: 'EMPTY_FILE' });
    const header = rows[0].map((h) => h.trim());
    const missing = CSV_COLUMNS.filter((c) => !OPTIONAL.has(c) && !header.includes(c));
    if (missing.length) throw new BadRequestException({ code: 'MISSING_COLUMNS', columns: missing });
    const data = rows.slice(1);
    if (data.length > MAX_IMPORT_ROWS) throw new BadRequestException({ code: 'TOO_MANY_ROWS', max: MAX_IMPORT_ROWS });

    // Kategoriyani ID yoki o'zbekcha nomi bilan ko'rsatish mumkin
    const cats = await this.db.select({ id: categories.id, nameUz: categories.nameUz }).from(categories);
    const byKey = new Map<string, string>();
    cats.forEach((c) => { byKey.set(c.id.toLowerCase(), c.id); byKey.set(c.nameUz.toLowerCase(), c.id); });

    const errors: ImportRowError[] = [];
    const valid: ProductInputDto[] = [];

    for (let i = 0; i < data.length; i++) {
      const get = (col: string) => (data[i][header.indexOf(col)] ?? '').trim();
      const raw = get('isActive').toLowerCase();
      const obj = {
        nameUz: get('nameUz'), nameRu: get('nameRu'), nameEn: get('nameEn'),
        descriptionUz: get('descriptionUz'), descriptionRu: get('descriptionRu'), descriptionEn: get('descriptionEn'),
        type: get('type'), brand: get('brand'),
        categoryId: byKey.get(get('categoryId').toLowerCase()) ?? get('categoryId'),
        price: get('price').replace(/[\s_]/g, ''), discountPercent: get('discountPercent') || '0', stock: get('stock') || '0',
        image: get('image') || DEFAULT_IMAGE, isActive: !FALSE_WORDS.has(raw),
      };
      const messages: string[] = [];
      if (!cats.some((c) => c.id === obj.categoryId)) messages.push(`categoryId: "${get('categoryId')}" nomli kategoriya topilmadi`);
      const dto = plainToInstance(ProductInputDto, obj);
      const issues = await validate(dto, { whitelist: true });
      issues.forEach((e) => messages.push(`${e.property}: ${Object.values(e.constraints ?? {}).join('; ')}`));
      if (messages.length) errors.push({ row: i + 2, errors: messages }); // i + 2: sarlavha 1-qator, ma'lumot 2-qatordan boshlanadi
      else valid.push(dto);
    }

    const result: ImportResult = { ok: errors.length === 0, dryRun, total: data.length, valid: valid.length, imported: 0, errors: errors.slice(0, 100), preview: valid.slice(0, 5).map((v) => v.nameUz) };
    if (dryRun || errors.length) return result;

    const base = Date.now().toString(36) + randomInt(36).toString(36);
    await this.db.transaction(async (tx) => {
      await tx.insert(products).values(valid.map((dto, i) => {
        const regular = dto.price;
        const d = dto.discountPercent;
        return {
          id: `p${base}${i.toString(36).padStart(3, '0')}`,
          nameUz: dto.nameUz, nameRu: dto.nameRu, nameEn: dto.nameEn, descriptionUz: dto.descriptionUz, descriptionRu: dto.descriptionRu, descriptionEn: dto.descriptionEn,
          type: dto.type.toLowerCase(), categoryId: dto.categoryId, brand: dto.brand,
          price: d > 0 ? Math.round(regular * (1 - d / 100)) : regular, oldPrice: d > 0 ? regular : null, discountPercent: d,
          image: dto.image, stock: dto.stock, isActive: dto.isActive,
        };
      }));
    });
    await this.audit.log(staff, 'product.import', 'product', undefined, { count: valid.length });
    return { ...result, imported: valid.length };
  }
}
