import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createServerSupabase();
  const body = await request.json();

  const { data, error } = await supabase
    .from('reviews')
    .insert({
      product_id: Number(body.product_id),
      reviewer_name: String(body.reviewer_name || '').trim(),
      rating: Number(body.rating),
      comment: String(body.comment || '').trim(),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}