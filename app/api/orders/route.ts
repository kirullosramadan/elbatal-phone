import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const body = await request.json();

  const trackingCode = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;

  const { data, error } = await supabase
    .from('orders')
    .insert({
      tracking_code: trackingCode,
      items: body.items ?? [],
      total_amount: Number(body.total_amount ?? 0),
      customer_phone: body.customer_phone ? String(body.customer_phone).trim() : null,
    })
    .select('id, tracking_code, total_amount, status, created_at')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}