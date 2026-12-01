import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabase();
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'بيانات التقييم غير صالحة.' },
        { status: 400 }
      );
    }

    const productId = Number(body.product_id);
    const reviewerName = String(body.reviewer_name || '').trim();
    const rating = Number(body.rating);
    const comment = String(body.comment || '').trim();

    if (!Number.isFinite(productId) || productId <= 0) {
      return NextResponse.json(
        { error: 'معرف المنتج غير صالح.' },
        { status: 400 }
      );
    }

    if (!reviewerName) {
      return NextResponse.json(
        { error: 'يرجى إدخال اسم المراجع.' },
        { status: 400 }
      );
    }

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'التقييم يجب أن يكون رقماً بين 1 و 5.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('reviews')
      .insert({
        product_id: productId,
        reviewer_name: reviewerName,
        rating,
        comment,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message || 'تعذر حفظ التقييم.' },
        { status: 400 }
      );
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'خطأ غير متوقع في الخادم.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
