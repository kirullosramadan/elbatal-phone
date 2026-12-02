import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export interface ParsedBackupProduct {
  name: string;
  price: number;
  stock: number;
  category: string;
}

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return null;
  }
  return createClient(url, key);
}

export function parseBackupContent(
  rawContent: string,
  fileName = ''
): ParsedBackupProduct[] {
  const trimmed = rawContent.trim();
  if (!trimmed) return [];

  const results: ParsedBackupProduct[] = [];

  // 1) محاولة تحليل JSON
  if (
    fileName.toLowerCase().endsWith('.json') ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[')
  ) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.products)
        ? parsed.products
        : Array.isArray(parsed?.items)
        ? parsed.items
        : [];

      for (const row of list) {
        if (!row || typeof row !== 'object') continue;
        const name = String(
          row.name ?? row.product_name ?? row.title ?? row.item_name ?? ''
        ).trim();
        if (!name) continue;
        const price = Math.max(0, Number(row.price ?? row.unit_price ?? 0) || 0);
        const stock = Math.max(
          0,
          Number(row.stock ?? row.quantity ?? row.qty ?? row.balance ?? 0) || 0
        );
        const category = String(
          row.category ?? row.category_name ?? row.group ?? 'accessories'
        ).trim();
        results.push({ name, price, stock, category });
      }
      if (results.length > 0) return results;
    } catch {
      // المتابعة إلى طرق التحليل الأخرى
    }
  }

  // 2) تحليل عبارات INSERT INTO في ملفات SQL
  const insertRegex = /INSERT\s+(?:IGNORE\s+)?INTO\s+[`"]?\w+[`"]?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]+?);/gi;
  let match: RegExpExecArray | null = insertRegex.exec(trimmed);
  while (match !== null) {
    const cols = match[1]
      .split(',')
      .map((c) => c.replace(/[`"'\s]/g, '').toLowerCase());
    const valuesBlock = match[2];
    const tupleRegex = /\(([^()]+)\)/g;
    let tupleMatch: RegExpExecArray | null = tupleRegex.exec(valuesBlock);
    while (tupleMatch !== null) {
      const vals = tupleMatch[1].split(',').map((v) =>
        v
          .trim()
          .replace(/^['"]|['"]$/g, '')
          .trim()
      );
      const rowMap: Record<string, string> = {};
      cols.forEach((col, i) => {
        rowMap[col] = vals[i] ?? '';
      });
      const name = String(
        rowMap.name || rowMap.product_name || rowMap.title || ''
      ).trim();
      if (name) {
        results.push({
          name,
          price: Math.max(0, Number(rowMap.price || 0) || 0),
          stock: Math.max(
            0,
            Number(rowMap.stock || rowMap.quantity || rowMap.qty || 0) || 0
          ),
          category: String(rowMap.category || 'accessories').trim(),
        });
      }
      tupleMatch = tupleRegex.exec(valuesBlock);
    }
    match = insertRegex.exec(trimmed);
  }
  if (results.length > 0) return results;

  // 3) تحليل CSV أو نص مفصول بفواصل أو فواصل منقوطة
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const sep = line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
    const parts = line
      .split(sep)
      .map((p) => p.replace(/^["']|["']$/g, '').trim());

    if (parts.length < 2) continue;

    // تخطي سطر العناوين إن وُجد
    const firstLower = parts[0].toLowerCase();
    if (
      i === 0 &&
      (firstLower === 'name' ||
        firstLower === 'product' ||
        firstLower === 'الاسم' ||
        firstLower === 'المنتج')
    ) {
      continue;
    }

    const name = parts[0];
    const price = Math.max(0, Number(parts[1] || 0) || 0);
    const stock = Math.max(0, Number(parts[2] || 0) || 0);
    const category = parts[3] || 'accessories';

    if (name) {
      results.push({ name, price, stock, category });
    }
  }

  return results;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || 'import').trim();
    const supabase = getSupabaseServerClient();

    if (!supabase) {
      return NextResponse.json(
        { ok: false, message: 'إعدادات Supabase غير مضبوطة في البيئة.' },
        { status: 500 }
      );
    }

    // وضع الخصم التلقائي للرصيد عند إتمام طلب شراء
    if (action === 'deduct_order') {
      const items = Array.isArray(body?.items) ? body.items : [];
      const updatedItems: Array<{ name: string; remainingStock: number }> = [];

      for (const item of items) {
        const name = String(item?.name || item?.product_name || '').trim();
        const qty = Math.max(1, Number(item?.quantity) || 1);
        if (!name) continue;

        const { data: existing } = await supabase
          .from('products')
          .select('id, name, stock')
          .eq('name', name)
          .maybeSingle();

        if (existing) {
          const currentStock = Math.max(0, Number(existing.stock) || 0);
          const nextStock = Math.max(0, currentStock - qty);
          await supabase
            .from('products')
            .update({ stock: nextStock, in_stock: nextStock > 0 })
            .eq('id', existing.id);
          updatedItems.push({ name, remainingStock: nextStock });
        }
      }

      return NextResponse.json({
        ok: true,
        action: 'deduct_order',
        updatedItems,
      });
    }

    // وضع معاينة أو استيراد ملف النسخ الاحتياطي
    const rawContent = String(body?.content || '');
    const fileName = String(body?.fileName || '');
    const providedItems: ParsedBackupProduct[] | undefined = Array.isArray(
      body?.items
    )
      ? body.items
      : undefined;

    const parsedItems =
      providedItems && providedItems.length > 0
        ? providedItems
        : parseBackupContent(rawContent, fileName);

    if (parsedItems.length === 0) {
      return NextResponse.json(
        {
          ok: false,
          message:
            'تعذر استخراج أصناف صالحة من ملف النسخ الاحتياطي. تأكد من صيغة JSON أو CSV أو SQL.',
        },
        { status: 400 }
      );
    }

    if (action === 'preview') {
      return NextResponse.json({
        ok: true,
        action: 'preview',
        count: parsedItems.length,
        items: parsedItems,
      });
    }

    let synced = 0;
    for (const prod of parsedItems) {
      const cleanName = String(prod.name || '').trim();
      if (!cleanName) continue;
      const safePrice = Math.max(0, Number(prod.price) || 0);
      const safeStock = Math.max(0, Number(prod.stock) || 0);
      const safeCategory = String(prod.category || 'accessories').trim();

      const { data: existing } = await supabase
        .from('products')
        .select('id')
        .eq('name', cleanName)
        .maybeSingle();

      if (existing?.id) {
        const { error } = await supabase
          .from('products')
          .update({
            price: safePrice,
            stock: safeStock,
            in_stock: safeStock > 0,
            category: safeCategory,
          })
          .eq('id', existing.id);
        if (!error) synced += 1;
      } else {
        const { error } = await supabase.from('products').insert([
          {
            name: cleanName,
            price: safePrice,
            stock: safeStock,
            in_stock: safeStock > 0,
            category: safeCategory,
          },
        ]);
        if (!error) synced += 1;
      }
    }

    return NextResponse.json({
      ok: true,
      action: 'import',
      syncedCount: synced,
      totalParsed: parsedItems.length,
      message: `تمت مزامنة ${synced} من أصل ${parsedItems.length} صنف بنجاح.`,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : 'حدث خطأ أثناء استيراد ملف النسخ الاحتياطي.',
      },
      { status: 500 }
    );
  }
}
