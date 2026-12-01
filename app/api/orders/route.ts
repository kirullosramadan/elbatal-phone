import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

interface OrderItemInput {
  product_id?: number | string;
  name?: string;
  price?: number;
  quantity?: number;
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY'
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function generateTrackingCode() {
  const randomPart = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${randomPart}`;
}

async function sendOrderWhatsAppNotification(params: {
  trackingCode: string;
  totalAmount: number;
  customerPhone: string | null;
  items: OrderItemInput[];
}) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const storeWhatsApp = process.env.STORE_WHATSAPP_NUMBER;

  if (!accessToken || !phoneNumberId || !storeWhatsApp) {
    return;
  }

  const normalizedTo = storeWhatsApp.replace(/[^\d]/g, '');
  if (!normalizedTo) {
    return;
  }

  const itemsLines = params.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} × ${Number(item.quantity)} (${Number(item.price).toLocaleString()} ج.م)`
    )
    .join('\n');

  const messageText = [
    '🛒 *طلب شراء جديد — البطل فون*',
    `🔖 كود التتبع: *${params.trackingCode}*`,
    `💰 الإجمالي: *${params.totalAmount.toLocaleString()} ج.م*`,
    `📞 هاتف العميل: ${params.customerPhone || 'غير مسجل'}`,
    '',
    '📦 *المنتجات:*',
    itemsLines,
  ].join('\n');

  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: normalizedTo,
      type: 'text',
      text: {
        preview_url: false,
        body: messageText,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('WhatsApp order notification failed:', res.status, errText);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'بيانات الطلب غير صالحة.' },
        { status: 400 }
      );
    }

    const items: OrderItemInput[] = Array.isArray(body.items) ? body.items : [];
    const totalAmount = Number(body.total_amount);
    const customerPhone =
      typeof body.customer_phone === 'string' && body.customer_phone.trim()
        ? body.customer_phone.trim()
        : null;

    if (items.length === 0) {
      return NextResponse.json(
        { error: 'يجب إضافة منتج واحد على الأقل إلى الطلب.' },
        { status: 400 }
      );
    }

    const invalidItem = items.some(
      (item) =>
        !item ||
        !item.name ||
        Number(item.price) <= 0 ||
        Number(item.quantity) <= 0 ||
        !Number.isFinite(Number(item.price)) ||
        !Number.isFinite(Number(item.quantity))
    );

    if (invalidItem) {
      return NextResponse.json(
        { error: 'توجد بيانات غير صحيحة في عناصر السلة.' },
        { status: 400 }
      );
    }

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      return NextResponse.json(
        { error: 'إجمالي الطلب غير صالح.' },
        { status: 400 }
      );
    }

    const computedTotal = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );

    if (Math.abs(computedTotal - totalAmount) > 0.01) {
      return NextResponse.json(
        { error: 'إجمالي الطلب لا يتطابق مع أسعار وكميات المنتجات.' },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const trackingCode = generateTrackingCode();

    const { data, error } = await supabaseAdmin
      .from('orders')
      .insert([
        {
          tracking_code: trackingCode,
          items,
          total_amount: totalAmount,
          customer_phone: customerPhone,
          status: 'قيد المراجعة',
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message || 'تعذر حفظ الطلب في قاعدة البيانات.' },
        { status: 400 }
      );
    }

    const finalTrackingCode = data?.tracking_code || trackingCode;

    try {
      await sendOrderWhatsAppNotification({
        trackingCode: finalTrackingCode,
        totalAmount,
        customerPhone,
        items,
      });
    } catch (waErr) {
      console.error('WhatsApp notification error:', waErr);
    }

    return NextResponse.json(
      {
        tracking_code: finalTrackingCode,
        total_amount: totalAmount,
        order: data,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'خطأ غير متوقع في الخادم.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = (searchParams.get('code') || '').trim().toUpperCase();

    if (!code) {
      return NextResponse.json(
        { error: 'يرجى إدخال كود التتبع.' },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from('orders')
      .select('tracking_code, status, total_amount, created_at')
      .ilike('tracking_code', code)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { error: error.message || 'تعذر البحث عن الطلب.' },
        { status: 400 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: 'لم يتم العثور على طلب بهذا الكود.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ order: data }, { status: 200 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'خطأ غير متوقع في الخادم.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
