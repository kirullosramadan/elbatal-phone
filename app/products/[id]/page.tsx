'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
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

function ProductPageFallback() {
  return (
    <div dir="rtl" className="min-h-screen bg-[#f5f7fa] text-[#111827] p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="h-10 w-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          <div className="lg:col-span-4 h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          <div className="lg:col-span-3 h-96 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

function ProductDetailsContent() {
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
    return <ProductPageFallback />;
  }

  if (notFoundError || !product) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#f5f7fa] text-[#111827] flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4 shadow-xs">
          <h1 className="text-xl font-black text-slate-900">المنتج غير موجود</h1>
          <p className="text-sm text-slate-600">
            تعذر العثور على المنتج المطلوب أو ربما تم حذفه من المتجر.
          </p>
          <Link
            href="/#products-section"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-sm transition"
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
    <div dir="rtl" className="min-h-screen bg-[#f5f7fa] text-[#111827] antialiased">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/images/ab-logo.png"
              alt="البطل فون - ELBATAL PHONE"
              className="w-11 h-11 rounded-xl object-cover shadow-xs shrink-0 border border-slate-200"
            />
            <div>
              <span className="text-base sm:text-xl font-black text-slate-900 block leading-tight">
                البطل فون •{' '}
                <span className="text-[#16a34a]">ELBATAL PHONE</span>
              </span>
              <span className="text-xs text-slate-600 font-medium">
                القنطرة غرب • الإسماعيلية
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-bold">
            <Link
              href="/#products-section"
              className="px-3.5 py-2 rounded-xl bg-[#f8fafc] hover:bg-slate-100 border border-slate-300 text-slate-900 transition"
            >
              جميع المنتجات
            </Link>
            <Link
              href="/#cart-section"
              className="px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-black transition shadow-xs"
            >
              السلة ({cartCount})
            </Link>
          </nav>
        </div>

        <div className="bg-[#2b2f36] text-white">
          <div className="max-w-7xl mx-auto px-4 py-2 text-xs flex flex-wrap items-center gap-2 text-slate-200 font-bold">
            <Link href="/" className="hover:text-[#4ade80]">
              الرئيسية
            </Link>
            <span>/</span>
            <Link href="/#products-section" className="hover:text-[#4ade80]">
              المنتجات
            </Link>
            <span>/</span>
            <span className="text-white">{categoryTitle}</span>
            <span>/</span>
            <span className="text-[#4ade80] truncate max-w-xs">
              {product.name}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-10">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
            <div className="aspect-square rounded-xl bg-[#f8fafc] border border-slate-200 overflow-hidden flex items-center justify-center relative">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-full object-contain p-3"
                />
              ) : (
                <span className="text-xs font-bold text-slate-500">
                  صورة المنتج غير متوفرة
                </span>
              )}
              <span className="absolute top-3 right-3 px-3 py-1 rounded-lg bg-[#2b2f36] text-white text-xs font-black">
                {categoryTitle}
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-xs">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-[#15803d]">
                {categoryTitle}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                {product.name}
              </h1>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-black">
                {avgRating ? `★ ${avgRating}` : 'جديد'}
              </span>
              <a
                href="#reviews-section"
                className="text-slate-700 hover:text-[#16a34a] underline"
              >
                {reviews.length > 0
                  ? `${reviews.length} مراجعة`
                  : 'لا توجد مراجعات بعد'}
              </a>
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-1">
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                {Number(product.price || 0).toLocaleString()} ج.م
              </div>
              <p
                className={`text-xs font-bold ${
                  isAvailable ? 'text-[#15803d]' : 'text-rose-600'
                }`}
              >
                {isAvailable ? 'متوفر للطلب الآن' : 'غير متوفر حالياً'}
              </p>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1">
              {product.description}
            </p>

            <div className="rounded-xl bg-[#f8fafc] border border-slate-200 p-4 space-y-2 text-xs">
              <p className="text-[#15803d] font-bold">
                الضمان:{' '}
                <span className="text-slate-800 font-medium">
                  {warrantyText}
                </span>
              </p>
              <p className="text-slate-900 font-bold">
                سياسة الاسترجاع:{' '}
                <span className="text-slate-700 font-medium">
                  {returnText}
                </span>
              </p>
              <p className="text-[#0369a1] font-bold">
                التوصيل:{' '}
                <span className="text-slate-800 font-medium">
                  متاح داخل القنطرة غرب ومحافظة الإسماعيلية أو الاستلام من الفرع
                </span>
              </p>
            </div>
          </div>

          <aside className="lg:col-span-3 rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-xs">
            <div className="space-y-1 border-b border-slate-200 pb-4">
              <p className="text-xs text-slate-500 font-bold">الموزع المعتمد</p>
              <p className="text-sm font-black text-slate-900">
                البطل فون •{' '}
                <span className="text-[#16a34a]">ELBATAL PHONE</span>
              </p>
              <p className="text-xs text-[#15803d] font-bold">
                فحص وضمان قبل التسليم
              </p>
            </div>

            <div className="space-y-2 text-xs text-slate-700 font-medium">
              <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200">
                ✓ {returnText}
              </div>
              <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200">
                ✓ {warrantyText}
              </div>
              <div className="p-2.5 rounded-xl bg-[#f8fafc] border border-slate-200">
                ✓ دعم فني وتواصل عبر 01070022015
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">الكمية:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-lg bg-[#f8fafc] hover:bg-slate-100 border border-slate-300 text-slate-900 font-black cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-7 text-center text-sm font-black text-slate-900">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-8 h-8 rounded-lg bg-[#f8fafc] hover:bg-slate-100 border border-slate-300 text-slate-900 font-black cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!isAvailable}
                onClick={handleAddToCart}
                className="w-full py-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-50 text-white font-black text-xs sm:text-sm transition cursor-pointer"
              >
                أضف إلى السلة
              </button>

              <Link
                href="/#cart-section"
                className="block w-full text-center py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-xs font-black text-white transition"
              >
                الانتقال إلى السلة وإتمام الطلب
              </Link>

              {addedNotice && (
                <p className="text-xs font-bold text-[#15803d] pt-1">
                  {addedNotice}
                </p>
              )}
            </div>
          </aside>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 shadow-xs">
            <h2 className="text-lg font-black text-slate-900">وصف المنتج</h2>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3 shadow-xs">
            <h2 className="text-lg font-black text-slate-900">المواصفات</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="p-3 rounded-xl bg-[#f8fafc] border border-slate-200"
                >
                  <span className="block text-xs text-slate-500 font-bold">
                    {row.label}
                  </span>
                  <span className="text-xs sm:text-sm font-black text-slate-900">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="reviews-section"
          className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6 shadow-xs"
        >
          <h2 className="text-xl font-black text-slate-900">
            تقييمات ومراجعات العملاء
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 rounded-xl bg-[#f8fafc] border border-slate-200 p-5 space-y-4">
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-black text-amber-600">
                  {avgRating ?? '—'}
                </span>
                <div className="text-xs text-slate-600">
                  <p className="font-bold text-slate-900">من 5 نجوم</p>
                  <p>بناءً على {reviews.length} مراجعة</p>
                </div>
              </div>

              <div className="space-y-2">
                {ratingBreakdown.map((item) => (
                  <div
                    key={item.star}
                    className="flex items-center gap-2 text-xs font-bold"
                  >
                    <span className="w-10 text-amber-600">
                      {item.star} ★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-amber-500"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-left text-slate-600">
                      {item.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <form
                onSubmit={handleReviewSubmit}
                className="rounded-xl bg-[#f8fafc] border border-slate-200 p-4 space-y-3"
              >
                <p className="text-xs sm:text-sm font-black text-slate-900">
                  أضف تقييمك
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="اسمك"
                    className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:border-[#16a34a]"
                  />
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#16a34a]"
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
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:border-[#16a34a]"
                />
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 text-white font-black text-xs transition cursor-pointer"
                >
                  {reviewSubmitting ? 'جاري الإرسال...' : 'إرسال التقييم'}
                </button>
                {reviewFeedback && (
                  <p
                    className={`text-xs font-bold ${
                      reviewIsError ? 'text-rose-600' : 'text-[#15803d]'
                    }`}
                  >
                    {reviewFeedback}
                  </p>
                )}
              </form>

              {reviews.length === 0 ? (
                <div className="rounded-xl bg-[#f8fafc] border border-slate-200 p-6 text-center text-xs text-slate-600">
                  لا توجد مراجعات لهذا المنتج حتى الآن. كن أول من يقيّمه.
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-900">
                          {rev.reviewer_name}
                        </span>
                        <span className="text-amber-600">
                          {'★'.repeat(
                            Math.max(1, Math.min(5, Number(rev.rating) || 5))
                          )}{' '}
                          ({rev.rating}/5)
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {relatedProducts.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-black text-slate-900">
              منتجات أخرى في نفس القسم
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedProducts.map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.id}`}
                  className="rounded-2xl bg-white border border-slate-200 hover:border-[#16a34a] overflow-hidden transition flex flex-col shadow-xs"
                >
                  <div className="h-44 bg-[#f8fafc] border-b border-slate-200 overflow-hidden flex items-center justify-center p-3">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-xs text-slate-500">لا توجد صورة</span>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="text-sm font-black text-slate-900 truncate">
                      {item.name}
                    </h3>
                    <p className="text-sm font-black text-[#15803d]">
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

export default function ProductDetailsPage() {
  return (
    <Suspense fallback={<ProductPageFallback />}>
      <ProductDetailsContent />
    </Suspense>
  );
}
