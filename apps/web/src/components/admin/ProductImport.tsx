'use client';

import { useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileUp, Loader2, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { adminApi } from '@/lib/admin-api';
import type { ImportResult } from '@/types/admin';
import { cardCls, PageHeader } from './kit';
import { errorText } from './labels';

const HEADER = 'nameUz,nameRu,nameEn,descriptionUz,descriptionRu,descriptionEn,type,categoryId,brand,price,discountPercent,stock,image,isActive';
const SAMPLE = [
  'Samsung Galaxy A15,Samsung Galaxy A15,Samsung Galaxy A15,"128 GB xotira, 50 MP kamera","128 ГБ памяти, камера 50 МП","128 GB storage, 50 MP camera",smartphone,Telefonlar,Samsung,2500000,10,20,https://example.com/rasm.jpg,true',
  'Sport krossovka,Спортивные кроссовки,Sport sneakers,Yengil krossovka,Лёгкие кроссовки,Lightweight sneakers,sneakers,Kiyim-kechak,Nike,890000,0,35,,true',
].join('\n');

function downloadTemplate() {
  // BOM: Excel o'zbekcha/ruscha harflarni to'g'ri ochishi uchun
  const blob = new Blob(['\uFEFF' + HEADER + '\n' + SAMPLE + '\n'], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'mahsulotlar-namuna.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

export function ProductImport() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (dryRun: boolean) => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await adminApi.importProducts(file, dryRun);
      setResult(r);
      if (!dryRun && r.ok) {
        toast.success(`${r.imported} ta mahsulot qo‘shildi`);
        qc.invalidateQueries({ queryKey: ['admin', 'products'] });
        setFile(null);
        if (fileRef.current) fileRef.current.value = '';
      }
    } catch (e) {
      setResult(null);
      const body = (e as { body?: { columns?: string[] } }).body;
      toast.error(errorText(e) + (body?.columns ? ` Yetishmayotgan ustunlar: ${body.columns.join(', ')}` : ''));
    } finally { setBusy(false); }
  };

  const done = result && !result.dryRun && result.ok;

  return (
    <div className="max-w-4xl">
      <Breadcrumbs items={[{ label: 'Mahsulotlar', href: '/admin/products' }, { label: 'CSV import' }]} />
      <PageHeader title="CSV orqali ommaviy yuklash" text="Excel yoki Google Sheets'dagi ro‘yxatni bir martada saytga yuklang" />

      <section className={`${cardCls} mb-6`}>
        <h2 className="mb-3 text-lg">Qanday ishlaydi</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
          <li><button onClick={downloadTemplate} className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline"><Download size={15} />Namuna faylni yuklab oling</button> va Excel'da oching.</li>
          <li>Har bir mahsulot bitta qator. Namunadagi ikki qatorni o‘chirib, o‘zingiznikini yozing. <strong className="text-ink">Sarlavha qatorini (1-qator) o‘zgartirmang.</strong></li>
          <li><strong className="text-ink">categoryId</strong> ustuniga kategoriyaning o‘zbekcha nomini yozing (masalan, <em>Telefonlar</em>). Kategoriyalar avval <Link href="/admin/categories" className="font-bold text-primary hover:underline">shu yerda</Link> yaratilgan bo‘lishi kerak.</li>
          <li><strong className="text-ink">price</strong>: chegirmasiz narx. <strong className="text-ink">discountPercent</strong>: 0 dan 90 gacha. Chegirmali narxni sistema o‘zi hisoblaydi.</li>
          <li><strong className="text-ink">image</strong>: <code>https://...</code> havola. Bo‘sh qoldirsangiz, vaqtincha rasm qo‘yiladi, keyin har bir mahsulotga rasmni admin paneldan yuklaysiz.</li>
          <li>Faylni <strong className="text-ink">CSV (UTF-8)</strong> sifatida saqlang. Avval <strong className="text-ink">Tekshirish</strong>, xatosiz bo‘lsa <strong className="text-ink">Yuklash</strong>. Bir martada 500 tagacha mahsulot, hammasi yoki hech biri yoziladi.</li>
        </ol>
      </section>

      <section className={cardCls}>
        <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setResult(null); }} />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={() => fileRef.current?.click()}><FileUp size={17} />{file ? 'Boshqa fayl tanlash' : 'CSV fayl tanlash'}</Button>
          {file && <span className="text-sm font-bold">{file.name} <span className="font-normal text-muted">({Math.ceil(file.size / 1024)} KB)</span></span>}
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={() => run(true)} disabled={!file || busy}>{busy && <Loader2 size={16} className="animate-spin" />}Tekshirish</Button>
          <Button onClick={() => run(false)} disabled={!file || busy || !result?.ok || result.dryRun === false}>Yuklash</Button>
        </div>

        {result && result.ok && result.dryRun && (
          <div className="mt-5 flex gap-3 rounded-2xl bg-emerald-500/10 p-4 text-sm"><CheckCircle2 className="shrink-0 text-emerald-500" /><div><p className="font-bold">Xato topilmadi: {result.valid} ta mahsulot yuklashga tayyor.</p><p className="text-muted">Masalan: {result.preview.join(', ')}{result.total > result.preview.length ? '...' : ''}</p><p className="mt-1 text-muted">Endi <strong>Yuklash</strong> tugmasini bosing.</p></div></div>
        )}
        {done && (
          <div className="mt-5 flex gap-3 rounded-2xl bg-emerald-500/10 p-4 text-sm"><CheckCircle2 className="shrink-0 text-emerald-500" /><div><p className="font-bold">{result.imported} ta mahsulot qo‘shildi.</p><Link href="/admin/products" className="font-bold text-primary hover:underline">Mahsulotlar ro‘yxatiga o‘tish</Link></div></div>
        )}
        {result && !result.ok && (
          <div className="mt-5 rounded-2xl bg-accent/10 p-4 text-sm">
            <p className="mb-2 flex items-center gap-2 font-bold text-accent"><TriangleAlert size={18} />{result.errors.length} ta qatorda xato bor. Hech narsa yuklanmadi: faylni tuzatib qayta tekshiring.</p>
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {result.errors.map((e) => <li key={e.row} className="rounded-xl bg-surface p-3"><strong>{e.row}-qator:</strong><ul className="mt-1 list-disc pl-5 text-muted">{e.errors.map((m, i) => <li key={i}>{m}</li>)}</ul></li>)}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
