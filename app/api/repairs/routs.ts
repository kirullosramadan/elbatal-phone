import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const body = await request.json();

  const trackingCode = `REP-${Math.floor(100000 + Math.random() * 900000)}`;

  const { data, error } = await supabase
    .from('repair_requests')
    .insert({
      tracking_code: trackingCode,
      device_model: String(body.device_model || '').trim(),
      issue_description: String(body.issue_description || '').trim(),
      customer_phone: String(body.customer_phone || '').trim(),
    })
    .select('id, tracking_code, device_model, issue_description, status, created_at')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}