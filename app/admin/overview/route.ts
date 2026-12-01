import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createServerSupabase } from '@/lib/supabase/server';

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

function isAdminEmail(email?: string | null) {
  if (!email) return false;
  const allowList = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return allowList.includes(email.trim().toLowerCase());
}

export async function GET() {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user || !isAdminEmail(user.email)) {
      return NextResponse.json(
        { error: 'غير مصرح لك بالوصول إلى بيانات الإدارة.' },
        { status: 403 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();

    const [ordersRes, repairsRes] = await Promise.all([
      supabaseAdmin
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      supabaseAdmin
        .from('repairs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
    ]);

    if (ordersRes.error) {
      return NextResponse.json(
        { error: ordersRes.error.message || 'تعذر جلب طلبات الشراء.' },
        { status: 400 }
      );
    }

    if (repairsRes.error) {
      return NextResponse.json(
        { error: repairsRes.error.message || 'تعذر جلب طلبات الصيانة.' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        orders: ordersRes.data || [],
        repairs: repairsRes.data || [],
      },
      { status: 200 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'خطأ غير متوقع في الخادم.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
