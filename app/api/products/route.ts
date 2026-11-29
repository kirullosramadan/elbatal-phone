import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createServerSupabase();

  const { data: products, error } = await supabase
    .from('products')
    .select('*, reviews(*)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(products ?? []);
}

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const adminEmails = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const isAllowed =
    Boolean(user) &&
    (user?.app_metadata?.role === 'admin' ||
      adminEmails.includes((user?.email ?? '').toLowerCase()));

  if (!isAllowed) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const { data, error } = await supabase
    .from('products')
    .insert({
      name: String(body.name || '').trim(),
      price: Number(body.price),
      category: body.category === 'accessories' ? 'accessories' : 'phones',
      description: String(body.description || '').trim(),
      image_url: body.image_url || null,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}