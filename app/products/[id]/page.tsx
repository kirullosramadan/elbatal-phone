'use client';

export const dynamic = 'force-dynamic';

import React, { useEffect, useMemo, useState } from 'react';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface ProductRecord {
  id: number | string;
  name: string;
  price: number;
  category: string;
  category_label?: string | null;
  warranty_period?: string | null;
  return_policy?: string | null;
  description: string;
  image_url?: string | null;
  in_stock?: boolean;
  brand?: string | null;
  model_name?: string | null;
  compatibility?: string | null;
  color?: string | null;
  specs?: Record<string, string> | null;
}

interface ReviewRecord {
  id: number | string;
  product_id: number | string;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at?: string;
}

interface StoredCartEntry {
  product: ProductRecord;
  quantity: number;
}

const CART_STORAGE_KEY = 'elbatal_phone_cart_v1';

const CATEGORY_LABELS_MAP: Record<string, string> = {
  phones: 'هواتف ذكية',
  accessories: 'إكسسوارات',
  phones_new: 'هواتف ذكية — جديدة',
  phones_used: 'هواتف ذكية — مستعملة',
  accessories_cases: 'إكسسوارات — جرابات',
  accessories_screens: 'إكسسوارات — إسكرينات',
  chargers_cables_type_c: 'شواحن ووصلات — تايب سي',
  chargers_cables_iphone: 'شواحن ووصلات — آيفون',
  chargers_cables_micro: 'شواحن ووصلات — مايكرو',
  car_chargers: 'شواحن السيارات',
  audio_handsfree: 'صوتيات — هاند فري',
  audio_airpods: 'صوتيات — إيربودز',
  audio_speakers: 'صوتيات — صب / سماعات',
  power_banks: 'باور بنك',
  smart_watches: 'الساعات الذكية',
};

export default function ProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id ?? '';
  const supabase = useMemo(() => createClient(), []);

  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState('');
  const [cartCount, setCartCount] = useState(0);

  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewIsError, setReviewIsError] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed: StoredCartEntry[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCartCount(
            parsed.reduce((acc, item) => acc + Number(item.quantity || 0), 0)
          );
        }
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      if (!productId) return;
      setLoading(true);
      setNotFoundError(false);

      try {
        const [prodRes, revResult] = await Promise.all([
          fetch('/api/products', { cache: 'no-store' }),
          supabase
            .from('reviews')
            .select('*')
            .order('created_at', { ascending: false }),
        ]);

        if (!active) return;

        let allProducts: ProductRecord[] = [];
        if (prodRes.ok) {
          const json = await prodRes.json().catch(() => ({}));
          allProducts = Array.isArray(json)
            ? json
            : Array.isArray(json?.products)
            ? json.products
            : Array.isArray(json?.data)
            ? json.data
            : [];
        }

        const matched =
          allProducts.find((item) => String(item.id) === String(productId)) ??
          null;

        if (!matched) {
          setNotFoundError(true);
          setProduct(null);
        } else {
          setProduct(matched);
          const others = allProducts
            .filter(
              (item) =>
                String(item.id) !== String(matched.id) &&
                item.category === matched.category
            )
            .slice(0, 3);
          setRelatedProducts(others);
        }

        if (!revResult.error && Array.isArray(revResult.data)) {
          const itemReviews = revResult.data.filter(
            (r) => String(r.product_id) === String(productId)
          );
          setReviews(itemReviews);
        }
      } catch {
        if (active) setNotFoundError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      active = false;
    };
  }, [productId, supabase]);

  const handleAddToCart = () => {
    if (!product) return;
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const currentCart: StoredCartEntry[] = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(currentCart) ? [...currentCart] : [];

      const existingIdx = list.findIndex(
        (entry) => String(entry.product?.id) === String(product.id)
      );
      if (existingIdx > -1) {
        list[existingIdx] = {
          ...list[existingIdx],
          quantity: Number(list[existingIdx].quantity || 0) + quantity,
        };
      } else {
        list.push({ product, quantity });
      }

      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(list));
      setCartCount(
        list.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
      );
      setAddedNotice(
        `تمت إضافة (${quantity}) من "${product.name}" إلى السلة بنجاح.`
      );
    } catch {
      setAddedNotice('تعذر حفظ المنتج في السلة، حاول مرة أخرى.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setReviewFeedback('');
    setReviewIsError(false);
    setReviewSubmitting(true);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.id,
          reviewer_name: reviewerName.trim(),
          rating: Number(rating),
          comment: comment.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReviewIsError(true);
        setReviewFeedback(data.error || 'تعذر حفظ التقييم.');
        return;
      }

      const created: ReviewRecord = data.review || {
        id: Date.now(),
        product_id: product.id,
        reviewer_name: reviewerName.trim(),
        rating: Number(rating),
        comment: comment.trim(),
        created_at: new Date().toISOString(),
      };

      setReviews((prev) => [created, ...prev]);
      setReviewerName('');
      setRating(5);
      setComment('');
      setReviewFeedback('تم نشر تقييمك بنجاح، شكراً لمشاركتك!');
    } catch {
      setReviewIsError(true);
      setReviewFeedback('حدث خطأ أثناء إرسال التقييم.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return null;
    const total = reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0);
    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  const ratingBreakdown = useMemo(() => {
    return [5, 4, 3, 2, 1].map((star) => {
      const count = reviews.filter((r) => Number(r.rating) === star).length;
      const pct =
        reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
      return { star, count, pct };
    });
  }, [reviews]);

  if (loading) {
    return (
      <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="h-10 w-64 rounded-xl bg-slate-900 animate-pulse" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 h-96 rounded-3xl bg-slate-900 animate-pulse" />
            <div className="lg:col-span-4 h-96 rounded-3xl bg-slate-900 animate-pulse" />
            <div className="lg:col-span-3 h-96 rounded-3xl bg-slate-900 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (notFoundError || !product) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full rounded-3xl bg-slate-900 border border-slate-800 p-8 text-center space-y-4">
          <h1 className="text-xl font-black text-white">المنتج غير موجود</h1>
          <p className="text-sm text-slate-400">
            تعذر العثور على المنتج المطلوب أو ربما تم حذفه من المتجر.
          </p>
          <Link
            href="/#products-section"
            className="inline-block px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
          >
            العودة إلى المنتجات
          </Link>
        </div>
      </div>
    );
  }

  const categoryTitle =
    product.category_label ||
    CATEGORY_LABELS_MAP[product.category] ||
    product.category;
  const warrantyText =
    product.warranty_period || 'ضمان 14 يوماً ضد عيوب الصناعة';
  const returnText =
    product.return_policy || 'الاستبدال أو الاسترجاع خلال 7 أيام بالحالة الأصلية';
  const isAvailable = product.in_stock !== false;

  const specRows: { label: string; value: string }[] = [
    { label: 'القسم', value: categoryTitle },
    { label: 'المتجر', value: product.brand || 'البطل فون • ELBATAL PHONE' },
    { label: 'حالة التوفر', value: isAvailable ? 'متوفر' : 'غير متوفر حالياً' },
    ...(product.model_name
      ? [{ label: 'الموديل', value: product.model_name }]
      : []),
    ...(product.compatibility
      ? [{ label: 'التوافق', value: product.compatibility }]
      : []),
    ...(product.color ? [{ label: 'اللون', value: product.color }] : []),
    ...(product.specs && typeof product.specs === 'object'
      ? Object.entries(product.specs).map(([k, v]) => ({
          label: k,
          value: String(v),
        }))
      : []),
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-base shadow-lg">
              بطل
            </div>
            <div>
              <span className="text-base sm:text-lg font-black text-amber-400 block">
                البطل فون • ELBATAL PHONE
              </span>
              <span className="text-[11px] text-slate-400">
                القنطرة غرب • الإسماعيلية
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-bold">
            <Link
              href="/#products-section"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
            >
              جميع المنتجات
            </Link>
            <Link
              href="/#cart-section"
              className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 transition"
            >
              السلة ({cartCount})
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-10">
        <nav className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
          <Link href="/" className="hover:text-amber-400">
            الرئيسية
          </Link>
          <span>/</span>
          <Link href="/#products-section" className="hover:text-amber-400">
            المنتجات
          </Link>
          <span>/</span>
          <span className="text-slate-200 font-bold">{categoryTitle}</span>
          <span>/</span>
          <span className="text-amber-400 font-bold truncate max-w-xs">
            {product.name}
          </span>
        </nav>

        {/* القسم العلوي الثلاثي على غرار صفحات المنتجات الحديثة */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* العمود الأيمن: صورة المنتج */}
          <div className="lg:col-span-5 rounded-3xl bg-slate-900 border border-slate-800 p-4 shadow-xl">
            <div className="aspect-square rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center relative">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-bold text-slate-500">
                  صورة المنتج غير متوفرة
                </span>
              )}
              <span className="absolute top-3 right-3 px-3 py-1 rounded-xl bg-slate-950/90 border border-slate-700 text-xs font-bold text-amber-400">
                {categoryTitle}
              </span>
            </div>
          </div>

          {/* العمود الأوسط: العنوان والسعر والتقييم والضمان */}
          <div className="lg:col-span-4 rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-4 shadow-xl">
            <div className="space-y-2">
              <span className="text-xs font-extrabold text-amber-400">
                {categoryTitle}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-white leading-snug">
                {product.name}
              </h1>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-black">
                {avgRating ? `★ ${avgRating}` : 'جديد'}
              </span>
              <a
                href="#reviews-section"
                className="text-slate-300 hover:text-amber-400 underline"
              >
                {reviews.length > 0
                  ? `${reviews.length} مراجعة`
                  : 'لا توجد مراجعات بعد'}
              </a>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-1">
              <div className="text-2xl sm:text-3xl font-black text-amber-400">
                {Number(product.price || 0).toLocaleString()} ج.م
              </div>
              <p
                className={`text-xs font-bold ${
                  isAvailable ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isAvailable ? 'متوفر للطلب الآن' : 'غير متوفر حالياً'}
              </p>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed pt-1">
              {product.description}
            </p>

            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2 text-xs">
              <p className="text-emerald-400 font-bold">
                الضمان:{' '}
                <span className="text-slate-200 font-normal">
                  {warrantyText}
                </span>
              </p>
              <p className="text-amber-300 font-bold">
                سياسة الاسترجاع:{' '}
                <span className="text-slate-200 font-normal">
                  {returnText}
                </span>
              </p>
              <p className="text-sky-300 font-bold">
                التوصيل:{' '}
                <span className="text-slate-200 font-normal">
                  متاح داخل القنطرة غرب ومحافظة الإسماعيلية أو الاستلام من الفرع
                </span>
              </p>
            </div>
          </div>

          {/* العمود الأيسر: صندوق الشراء والإضافة للسلة */}
          <aside className="lg:col-span-3 rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-5 shadow-xl">
            <div className="space-y-1 border-b border-slate-800 pb-4">
              <p className="text-xs text-slate-400">الموزع المعتمد</p>
              <p className="text-sm font-black text-white">
                البطل فون • ELBATAL PHONE
              </p>
              <p className="text-xs text-emerald-400 font-bold">
                فحص وضمان قبل التسليم
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-300">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                ✓ {returnText}
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                ✓ {warrantyText}
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                ✓ دعم فني وتواصل عبر 01070022015
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">الكمية:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-7 text-center text-sm font-black text-white">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!isAvailable}
                onClick={handleAddToCart}
                className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-sm transition cursor-pointer"
              >
                أضف إلى السلة
              </button>

              <Link
                href="/#cart-section"
                className="block w-full text-center py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 transition"
              >
                الانتقال إلى السلة وإتمام الطلب
              </Link>

              {addedNotice && (
                <p className="text-xs font-bold text-emerald-400 pt-1">
                  {addedNotice}
                </p>
              )}
            </div>
          </aside>
        </section>

        {/* الوصف والمواصفات */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-3">
            <h2 className="text-lg font-black text-white">وصف المنتج</h2>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 space-y-3">
            <h2 className="text-lg font-black text-white">المواصفات</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="p-3 rounded-2xl bg-slate-950 border border-slate-800"
                >
                  <span className="block text-[11px] text-slate-400">
                    {row.label}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-white">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* التقييمات والمراجعات */}
        <section
          id="reviews-section"
          className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6"
        >
          <h2 className="text-xl font-black text-white">
            تقييمات ومراجعات العملاء
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 rounded-2xl bg-slate-950 border border-slate-800 p-5 space-y-4">
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-black text-amber-400">
                  {avgRating ?? '—'}
                </span>
                <div className="text-xs text-slate-400">
                  <p className="font-bold text-slate-200">من 5 نجوم</p>
                  <p>بناءً على {reviews.length} مراجعة</p>
                </div>
              </div>

              <div className="space-y-2">
                {ratingBreakdown.map((item) => (
                  <div
                    key={item.star}
                    className="flex items-center gap-2 text-xs"
                  >
                    <span className="w-10 text-amber-400 font-bold">
                      {item.star} ★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-left text-slate-400">
                      {item.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <form
                onSubmit={handleReviewSubmit}
                className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3"
              >
                <p className="text-xs font-black text-amber-400">أضف تقييمك</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="اسمك"
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder:text-slate-400 text-xs focus:outline-none focus:border-amber-400"
                  />
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-400"
                  >
                    <option value={5}>5 نجوم — ممتاز</option>
                    <option value={4}>4 نجوم — جيد جداً</option>
                    <option value={3}>3 نجوم — جيد</option>
                    <option value={2}>2 نجوم — مقبول</option>
                    <option value={1}>نجمة واحدة — ضعيف</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="اكتب تجربتك مع المنتج..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder:text-slate-400 text-xs focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-xs transition cursor-pointer"
                >
                  {reviewSubmitting ? 'جاري الإرسال...' : 'إرسال التقييم'}
                </button>
                {reviewFeedback && (
                  <p
                    className={`text-xs font-bold ${
                      reviewIsError ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {reviewFeedback}
                  </p>
                )}
              </form>

              {reviews.length === 0 ? (
                <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 text-center text-xs text-slate-400">
                  لا توجد مراجعات لهذا المنتج حتى الآن. كن أول من يقيّمه.
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-white">{rev.reviewer_name}</span>
                        <span className="text-amber-400">
                          {'★'.repeat(
                            Math.max(1, Math.min(5, Number(rev.rating) || 5))
                          )}{' '}
                          ({rev.rating}/5)
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-300">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* منتجات مشابهة */}
        {relatedProducts.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-black text-white">
              منتجات أخرى في نفس القسم
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedProducts.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.id}`}
                  className="rounded-3xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 overflow-hidden transition flex flex-col"
                >
                  <div className="h-44 bg-slate-950 border-b border-slate-800 overflow-hidden flex items-center justify-center">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xs text-slate-500">لا توجد صورة</span>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="text-sm font-black text-white truncate">
                      {item.name}
                    </h3>
                    <p className="text-sm font-black text-amber-400">
                      {Number(item.price || 0).toLocaleString()} ج.م
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
