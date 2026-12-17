'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/StatePanel';
import { adminApi } from '@/lib/admin-api';
import { assetUrl } from '@/lib/assets';
import { cn } from '@/lib/cn';
import { formatPrice } from '@/lib/format';
import type { AdminCategory, ProductInput } from '@/types/admin';
import { cardCls, FieldError, inputCls, labelCls, PageHeader } from './kit';
import { errorText } from './labels';

const schema = z.object({
  nameUz: z.string().trim().min(1, 'Nomini kiriting').max(120), nameRu: z.string().trim().min(1, 'Nomini kiriting').max(120), nameEn: z.string().trim().min(1, 'Nomini kiriting').max(120),
  descriptionUz: z.string().trim().min(1, 'Tavsifni kiriting').max(2000), descriptionRu: z.string().trim().min(1, 'Tavsifni kiriting').max(2000), descriptionEn: z.string().trim().min(1, 'Tavsifni kiriting').max(2000),
  type: z.string().trim().min(1, 'Turini kiriting').max(40), brand: z.string().trim().min(1, 'Brendni kiriting').max(60), categoryId: z.string().min(1, 'Kategoriyani tanlang'),
  price: z.number({ invalid_type_error: 'Narxni kiriting' }).int('Butun son kiriting').min(1, 'Narx 0 dan katta bo‘lsin').max(1_000_000_000),
  discountPercent: z.number({ invalid_type_error: 'Foizni kiriting' }).int().min(0, '0 dan 90 gacha').max(90, '0 dan 90 gacha'),
  stock: z.number({ invalid_type_error: 'Sonini kiriting' }).int('Butun son kiriting').min(0, 'Manfiy bo‘lmaydi').max(1_000_000),
  image: z.string().min(1, 'Rasm yuklang'),
  isActive: z.boolean(),
});

const empty: ProductInput = { nameUz: '', nameRu: '', nameEn: '', descriptionUz: '', descriptionRu: '', descriptionEn: '', type: '', brand: '', categoryId: '', price: 0, discountPercent: 0, stock: 0, image: '', isActive: true };

/** Kategoriyalarni ota-bola ketma-ketligida (ichma-ich) tekis ro'yxat qiladi */
export function flattenTree(cats: AdminCategory[]): (AdminCategory & { depth: number })[] {
  const out: (AdminCategory & { depth: number })[] = [];
  const walk = (parent: string | null, depth: number) => cats.filter((c) => c.parentId === parent).forEach((c) => { out.push({ ...c, depth }); walk(c.id, depth + 1); });
  walk(null, 0);
  return out;
}

export function ProductForm({ id }: { id?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const cats = useQuery({ queryKey: ['admin', 'categories'], queryFn: adminApi.categories });
  const existing = useQuery({ queryKey: ['admin', 'product', id], queryFn: () => adminApi.product(id!), enabled: !!id });
  const tree = useMemo(() => flattenTree(cats.data ?? []), [cats.data]);

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<ProductInput>({ resolver: zodResolver(schema), defaultValues: empty });
  useEffect(() => {
    const p = existing.data;
    if (p) reset({ nameUz: p.name.uz, nameRu: p.name.ru, nameEn: p.name.en, descriptionUz: p.description.uz, descriptionRu: p.description.ru, descriptionEn: p.description.en, type: p.type, brand: p.brand, categoryId: p.categoryId, price: p.regularPrice, discountPercent: p.discountPercent, stock: p.stock, image: p.image, isActive: p.isActive });
  }, [existing.data, reset]);

  const [price, discount, image] = watch(['price', 'discountPercent', 'image']);
  const final = Number.isFinite(price) && price > 0 ? Math.round(price * (1 - (Number.isFinite(discount) ? discount : 0) / 100)) : 0;

  const save = useMutation({
    mutationFn: (v: ProductInput) => (id ? adminApi.updateProduct(id, v) : adminApi.createProduct(v)),
    onSuccess: () => { toast.success(id ? 'Mahsulot saqlandi' : 'Mahsulot qo‘shildi'); qc.invalidateQueries({ queryKey: ['admin', 'products'] }); qc.invalidateQueries({ queryKey: ['admin', 'product', id] }); router.push('/admin/products'); },
    onError: (e) => toast.error(errorText(e)),
  });

  const onFile = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try { const { url } = await adminApi.upload(file); setValue('image', url, { shouldValidate: true }); } catch (e) { toast.error(errorText(e)); } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ''; }
  };

  if (id && existing.isError) return <ErrorState onRetry={() => existing.refetch()} />;
  if (id && !existing.data) return <Skeleton className="h-96 rounded-3xl" />;

  const field = (name: keyof ProductInput, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label htmlFor={name} className={labelCls}>{label}</label><input id={name} {...props} {...register(name, props.type === 'number' ? { valueAsNumber: true } : undefined)} className={cn(inputCls, errors[name] ? 'border-accent' : 'border-line')} /><FieldError message={errors[name]?.message as string | undefined} /></div>
  );
  const langs = [['Uz', 'O‘zbekcha'], ['Ru', 'Русский'], ['En', 'English']] as const;

  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
      <PageHeader title={id ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'} text="Barcha tillardagi ma’lumotlarni to‘ldiring: sayt tilga qarab ko‘rsatadi" />
      <div className="grid items-start gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {langs.map(([L, title]) => (
            <section key={L} className={cardCls}>
              <h2 className="mb-4 text-lg">{title}</h2>
              <div className="space-y-4">
                {field(`name${L}` as keyof ProductInput, 'Nomi')}
                <div>
                  <label htmlFor={`description${L}`} className={labelCls}>Tavsif</label>
                  <textarea id={`description${L}`} rows={3} {...register(`description${L}` as 'descriptionUz')} className={cn(inputCls, 'h-auto py-3', errors[`description${L}` as 'descriptionUz'] ? 'border-accent' : 'border-line')} />
                  <FieldError message={errors[`description${L}` as 'descriptionUz']?.message} />
                </div>
              </div>
            </section>
          ))}
          <section className={cardCls}>
            <h2 className="mb-4 text-lg">Asosiy ma’lumotlar</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field('brand', 'Brend')}
              {field('type', 'Mahsulot turi', { placeholder: 'smartphone, sneakers...' })}
              <div className="sm:col-span-2">
                <label htmlFor="categoryId" className={labelCls}>Kategoriya</label>
                <select id="categoryId" {...register('categoryId')} className={cn(inputCls, errors.categoryId ? 'border-accent' : 'border-line')}>
                  <option value="">Tanlang</option>
                  {tree.map((c) => <option key={c.id} value={c.id}>{'— '.repeat(c.depth)}{c.icon} {c.name.uz}</option>)}
                </select>
                <FieldError message={errors.categoryId?.message} />
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-6 xl:sticky xl:top-24">
          <section className={cardCls}>
            <h2 className="mb-4 text-lg">Rasm</h2>
            <div className="relative grid aspect-square place-items-center overflow-hidden rounded-2xl border border-dashed border-line bg-surface-2">
              {image ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={assetUrl(image)} alt="" className="size-full object-cover" /> : <span className="text-sm text-muted">Rasm tanlanmagan</span>}
              {uploading && <div className="absolute inset-0 grid place-items-center bg-surface/70"><Loader2 className="animate-spin text-primary" /></div>}
            </div>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            <Button type="button" variant="outline" className="mt-3 w-full" onClick={() => fileRef.current?.click()} disabled={uploading}><ImagePlus size={17} />Rasm yuklash</Button>
            <p className="mt-2 text-xs text-muted">PNG, JPG yoki WebP, 2 MB gacha</p>
            <FieldError message={errors.image?.message} />
          </section>

          <section className={cardCls}>
            <h2 className="mb-4 text-lg">Narx va zaxira</h2>
            <div className="space-y-4">
              {field('price', 'Oddiy narx (so‘m)', { type: 'number', inputMode: 'numeric', min: 0 })}
              {field('discountPercent', 'Chegirma (%)', { type: 'number', inputMode: 'numeric', min: 0, max: 90 })}
              <div className="rounded-xl bg-primary/8 p-3 text-sm"><span className="text-muted">Mijoz to‘laydigan narx: </span><strong>{final ? formatPrice(final, 'uz') : '–'}</strong></div>
              {field('stock', 'Omborda (dona)', { type: 'number', inputMode: 'numeric', min: 0 })}
            </div>
            <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-line p-3 text-sm font-bold transition hover:border-primary">
              <input type="checkbox" {...register('isActive')} className="size-4 accent-[var(--primary)]" />Do‘konda ko‘rsatish (faol)
            </label>
          </section>

          <div className="flex gap-3">
            <Button type="submit" size="lg" className="flex-1" disabled={save.isPending || uploading}>{save.isPending && <Loader2 size={18} className="animate-spin" />}Saqlash</Button>
            <Button type="button" size="lg" variant="outline" onClick={() => router.push('/admin/products')}>Bekor</Button>
          </div>
        </div>
      </div>
    </form>
  );
}
