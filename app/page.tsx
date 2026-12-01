'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
  stock?: number | string | null;
}

interface ReviewRecord {
  id: number | string;
  product_id: number | string;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at?: string;
}

interface CartEntry {
  product: ProductRecord;
  quantity: number;
}

interface TrackedResult {
  kind: 'order' | 'repair';
  tracking_code: string;
  status: string;
  title: string;
  subtitle?: string;
  amount?: number;
  created_at?: string;
}

const CART_STORAGE_KEY = 'elbatal_phone_cart_v1';

const CATEGORY_FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'phones_new', label: 'هواتف ذكية — جديدة' },
  { value: 'phones_used', label: 'هواتف ذكية — مستعملة' },
  { value: 'accessories_cases', label: 'جرابات' },
  { value: 'accessories_screens', label: 'إسكرينات' },
  { value: 'chargers_cables_type_c', label: 'شواحن ووصلات تايب سي' },
  { value: 'chargers_cables_iphone', label: 'شواحن ووصلات آيفون' },
  { value: 'chargers_cables_micro', label: 'شواحن ووصلات مايكرو' },
  { value: 'car_chargers', label: 'شواحن سيارات' },
  { value: 'audio_handsfree', label: 'هاند فري' },
  { value: 'audio_airpods', label: 'إيربودز' },
  { value: 'audio_speakers', label: 'صب / سماعات' },
  { value: 'power_banks', label: 'باور بنك' },
  { value: 'smart_watches', label: 'ساعات ذكية' },
];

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

const ANNOUNCEMENTS = [
  {
    badge: 'عرض خاص • ELBATAL PHONE',
    title: 'أحدث الهواتف الذكية الجديدة والمستعملة بضمان وفحص شامل',
    desc: 'تشكيلة مختارة من الهواتف والإكسسوارات الأصلية مع توضيح فترة الضمان وسياسة الاسترجاع لكل منتج.',
    cta: 'تصفح المنتجات',
    targetId: 'products-section',
  },
  {
    badge: 'صيانة هاردوير متخصصة',
    title: 'تشخيص دقيق وفحص حراري وحقن فولتية ولحام دقيق للموبايل',
    desc: 'سجّل طلب الصيانة إلكترونياً واحصل على كود تتبع لمتابعة حالة جهازك خطوة بخطوة.',
    cta: 'اطلب صيانة الآن',
    targetId: 'repair-section',
  },
  {
    badge: 'البطل للتوصيل المنزلي',
    title: 'توصيل سريع داخل القنطرة غرب ومحافظة الإسماعيلية',
    desc: 'اطلب منتجاتك مباشرة من السلة وتابع حالة الطلب لحظة بلحظة عبر كود التتبع الخاص بك.',
    cta: 'تتبع طلبك',
    targetId: 'tracking-section',
  },
];

const REPAIR_STEPS = [
  {
    step: '01',
    title: 'استلام وتسجيل الجهاز',
    detail: 'تسجيل موديل الجهاز وتفاصيل العطل واستلام كود تتبع فوري.',
  },
  {
    step: '02',
    title: 'الفحص والتشخيص الهندسي',
    detail: 'فحص الدوائر ومسارات الفولتية والتيار لتحديد سبب العطل بدقة.',
  },
  {
    step: '03',
    title: 'الصيانة والاختبار النهائي',
    detail: 'إجراء الصيانة المطلوبة واختبار كافة الوظائف قبل التسليم.',
  },
  {
    step: '04',
    title: 'التسليم أو التوصيل',
    detail: 'استلام الجهاز من الفرع أو توصيله عبر خدمة التوصيل المنزلي.',
  },
];

const TRACKING_STAGES = [
  'قيد المراجعة',
  'قيد التنفيذ / الصيانة',
  'في مرحلة التوصيل',
  'تم الاستلام',
];

function getStageIndex(status?: string | null): number {
  const normalized = (status || '').trim();
  if (
    normalized.includes('استلام') &&
    (normalized.includes('تم') || normalized.includes('مكتمل'))
  ) {
    return 3;
  }
  if (normalized.includes('توصيل') || normalized.includes('شحن')) {
    return 2;
  }
  if (
    normalized.includes('تنفيذ') ||
    normalized.includes('صيانة') ||
    normalized.includes('تجهيز') ||
    normalized.includes('فحص')
  ) {
    return 1;
  }
  return 0;
}

function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 8;
}

interface AdminOrderSummary {
  id: number | string;
  tracking_code: string;
  status?: string;
  total_amount?: number;
  customer_phone?: string | null;
  customer_address?: string | null;
  created_at?: string;
}

interface AdminRepairSummary {
  id: number | string;
  tracking_code: string;
  device_model?: string;
  issue_description?: string;
  status?: string;
  customer_phone?: string | null;
  customer_address?: string | null;
  created_at?: string;
}

export default function StoreHomePage() {
  const supabase = useMemo(() => createClient(), []);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [adminOrders, setAdminOrders] = useState<AdminOrderSummary[]>([]);
  const [adminRepairs, setAdminRepairs] = useState<AdminRepairSummary[]>([]);

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>(
    'default'
  );
  const [slideIndex, setSlideIndex] = useState(0);

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);

  // بيانات إتمام الشراء (رقم الهاتف والعنوان إجباريان)
  const [orderName, setOrderName] = useState('');
  const [orderPhone, setOrderPhone] = useState('');
  const [orderAddress, setOrderAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<{
    tracking_code: string;
    total_amount: number;
  } | null>(null);
  const [orderError, setOrderError] = useState('');

  // بيانات طلب الصيانة (رقم الهاتف والعنوان إجباريان)
  const [deviceModel, setDeviceModel] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [repairPhone, setRepairPhone] = useState('');
  const [repairAddress, setRepairAddress] = useState('');
  const [repairSubmitting, setRepairSubmitting] = useState(false);
  const [repairResult, setRepairResult] = useState<{
    tracking_code: string;
    status?: string;
  } | null>(null);
  const [repairError, setRepairError] = useState('');

  const [trackCode, setTrackCode] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackedItem, setTrackedItem] = useState<TrackedResult | null>(null);
  const [trackError, setTrackError] = useState('');

  const [activeReviewProductId, setActiveReviewProductId] = useState<
    number | string | null
  >(null);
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
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCart(parsed);
        }
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, [cart, cartHydrated]);

  const loadStoreData = async () => {
    setLoadingProducts(true);
    try {
      const [prodRes, revResult] = await Promise.all([
        fetch('/api/products', { cache: 'no-store' }),
        supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

      if (prodRes.ok) {
        const prodJson = await prodRes.json().catch(() => ({}));
        const list = Array.isArray(prodJson)
          ? prodJson
          : Array.isArray(prodJson?.products)
          ? prodJson.products
          : Array.isArray(prodJson?.data)
          ? prodJson.data
          : [];
        setProducts(list);
      }

      if (!revResult.error && Array.isArray(revResult.data)) {
        setReviews(revResult.data);
      }
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    loadStoreData();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const filteredProducts = useMemo(() => {
    const base = products.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.category_label || '').toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });

    if (sortBy === 'price_asc') {
      return [...base].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === 'price_desc') {
      return [...base].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return base;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const addToCart = (product: ProductRecord) => {
    setOrderResult(null);
    setOrderError('');
    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (c) => String(c.product.id) === String(product.id)
      );
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return updated;
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const buyNowProduct = (product: ProductRecord) => {
    addToCart(product);
    document
      .getElementById('cart-section')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const updateCartQuantity = (productId: number | string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          String(entry.product.id) === String(productId)
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  };

  const cartTotal = useMemo(
    () =>
      cart.reduce(
        (sum, entry) => sum + Number(entry.product.price || 0) * entry.quantity,
        0
      ),
    [cart]
  );

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError('');
    setOrderResult(null);

    if (cart.length === 0) {
      setOrderError('السلة فارغة؛ أضف منتجاً واحداً على الأقل لإتمام الطلب.');
      return;
    }

    if (!isValidPhoneNumber(orderPhone)) {
      setOrderError(
        'رقم الهاتف إجباري ويجب أن يكون صحيحاً للتواصل والتوصيل.'
      );
      return;
    }

    if (orderAddress.trim().length < 5) {
      setOrderError('العنوان إجباري؛ يرجى كتابة العنوان بالتفصيل لإتمام الطلب.');
      return;
    }

    setOrderSubmitting(true);
    try {
      const itemsPayload = cart.map((entry) => ({
        product_id: entry.product.id,
        name: entry.product.name,
        price: Number(entry.product.price),
        quantity: entry.quantity,
      }));

      const trimmedPhone = orderPhone.trim();
      const trimmedAddress = orderAddress.trim();
      const trimmedName = orderName.trim();
      const trimmedNotes = orderNotes.trim();

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: itemsPayload,
          total_amount: cartTotal,
          customer_phone: trimmedPhone,
          customer_address: trimmedAddress,
          customer_name: trimmedName || null,
          notes: trimmedNotes || null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOrderError(data.error || 'تعذر إرسال الطلب، حاول مرة أخرى.');
        return;
      }

      const code = data.tracking_code || data.order?.tracking_code || 'ORD-NEW';

      // محاولة إثراء سجل الطلب في Supabase بحقول العنوان والاسم والملاحظات إن لم يضفها الـ API
      if (data.order?.id || data.id) {
        const orderId = data.order?.id || data.id;
        await supabase
          .from('orders')
          .update({
            customer_phone: trimmedPhone,
            customer_address: trimmedAddress,
            ...(trimmedName ? { customer_name: trimmedName } : {}),
            ...(trimmedNotes ? { notes: trimmedNotes } : {}),
          })
          .eq('id', orderId);
      }

      setOrderResult({
        tracking_code: code,
        total_amount: cartTotal,
      });
      setTrackCode(code);
      setCart([]);
      setOrderName('');
      setOrderPhone('');
      setOrderAddress('');
      setOrderNotes('');
    } catch {
      setOrderError('حدث خطأ في الاتصال أثناء إرسال الطلب.');
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleRepairSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRepairError('');
    setRepairResult(null);

    if (!isValidPhoneNumber(repairPhone)) {
      setRepairError('رقم هاتف العميل إجباري ويجب أن يكون صحيحاً.');
      return;
    }

    if (repairAddress.trim().length < 5) {
      setRepairError('العنوان إجباري؛ يرجى كتابة العنوان بالتفصيل.');
      return;
    }

    setRepairSubmitting(true);

    try {
      const trimmedPhone = repairPhone.trim();
      const trimmedAddress = repairAddress.trim();
      const composedIssue = `${issueDescription.trim()} — العنوان: ${trimmedAddress}`;

      const res = await fetch('/api/repairs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_model: deviceModel.trim(),
          issue_description: composedIssue,
          customer_phone: trimmedPhone,
          customer_address: trimmedAddress,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRepairError(data.error || 'تعذر تسجيل طلب الصيانة.');
        return;
      }

      const code =
        data.tracking_code || data.repair?.tracking_code || 'REP-NEW';
      setRepairResult({
        tracking_code: code,
        status: data.status || data.repair?.status || 'قيد المراجعة',
      });
      setTrackCode(code);
      setDeviceModel('');
      setIssueDescription('');
      setRepairPhone('');
      setRepairAddress('');
    } catch {
      setRepairError('حدث خطأ في الاتصال أثناء تسجيل طلب الصيانة.');
    } finally {
      setRepairSubmitting(false);
    }
  };

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = trackCode.trim().toUpperCase();
    setTrackError('');
    setTrackedItem(null);

    if (!code) {
      setTrackError('يرجى إدخال كود التتبع أولاً.');
      return;
    }

    setTrackingLoading(true);
    try {
      const repairApiRes = await fetch(
        `/api/repairs?code=${encodeURIComponent(code)}`,
        { cache: 'no-store' }
      );
      const orderApiRes = await fetch(
        `/api/orders?code=${encodeURIComponent(code)}`,
        { cache: 'no-store' }
      );

      if (orderApiRes.ok) {
        const orderJson = await orderApiRes.json().catch(() => ({}));
        const orderRow = orderJson.order ?? orderJson.data ?? orderJson;
        if (orderRow?.tracking_code) {
          setTrackedItem({
            kind: 'order',
            tracking_code: orderRow.tracking_code,
            status: orderRow.status || 'قيد المراجعة',
            title: 'طلب شراء منتجات',
            subtitle:
              [
                orderRow.customer_phone
                  ? `هاتف العميل: ${orderRow.customer_phone}`
                  : null,
                orderRow.customer_address
                  ? `العنوان: ${orderRow.customer_address}`
                  : null,
              ]
                .filter(Boolean)
                .join(' • ') || undefined,
            amount: Number(orderRow.total_amount || 0),
            created_at: orderRow.created_at,
          });
          return;
        }
      }

      if (repairApiRes.ok) {
        const repairJson = await repairApiRes.json().catch(() => ({}));
        const repairRow = repairJson.repair ?? repairJson.data ?? repairJson;
        if (repairRow?.tracking_code) {
          setTrackedItem({
            kind: 'repair',
            tracking_code: repairRow.tracking_code,
            status: repairRow.status || 'قيد المراجعة',
            title: `طلب صيانة: ${repairRow.device_model || 'جهاز'}`,
            subtitle:
              repairRow.issue || repairRow.issue_description || undefined,
            created_at: repairRow.created_at,
          });
          return;
        }
      }

      const [orderRes, legacyRepairRes] = await Promise.all([
        supabase
          .from('orders')
          .select('*')
          .ilike('tracking_code', code)
          .maybeSingle(),
        supabase
          .from('repair_requests')
          .select('*')
          .ilike('tracking_code', code)
          .maybeSingle(),
      ]);

      if (orderRes.data) {
        setTrackedItem({
          kind: 'order',
          tracking_code: orderRes.data.tracking_code,
          status: orderRes.data.status || 'قيد المراجعة',
          title: 'طلب شراء منتجات',
          subtitle:
            [
              orderRes.data.customer_phone
                ? `هاتف العميل: ${orderRes.data.customer_phone}`
                : null,
              orderRes.data.customer_address
                ? `العنوان: ${orderRes.data.customer_address}`
                : null,
            ]
              .filter(Boolean)
              .join(' • ') || undefined,
          amount: Number(orderRes.data.total_amount || 0),
          created_at: orderRes.data.created_at,
        });
        return;
      }

      if (legacyRepairRes.data) {
        setTrackedItem({
          kind: 'repair',
          tracking_code: legacyRepairRes.data.tracking_code,
          status: legacyRepairRes.data.status || 'قيد المراجعة',
          title: `طلب صيانة: ${legacyRepairRes.data.device_model}`,
          subtitle: legacyRepairRes.data.issue_description,
          created_at: legacyRepairRes.data.created_at,
        });
        return;
      }

      setTrackError(
        'لم يتم العثور على طلب بهذا الكود. تأكد من كتابة كود التتبع بشكل صحيح.'
      );
    } catch {
      setTrackError('تعذر جلب حالة الطلب حالياً.');
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleReviewSubmit = async (
    e: React.FormEvent,
    productId: number | string
  ) => {
    e.preventDefault();
    setReviewFeedback('');
    setReviewIsError(false);
    setReviewSubmitting(true);

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId,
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

      const createdReview: ReviewRecord = data.review || {
        id: Date.now(),
        product_id: productId,
        reviewer_name: reviewerName.trim(),
        rating: Number(rating),
        comment: comment.trim(),
        created_at: new Date().toISOString(),
      };

      setReviews((prev) => [createdReview, ...prev]);
      setReviewerName('');
      setRating(5);
      setComment('');
      setReviewIsError(false);
      setReviewFeedback('تم نشر تقييمك بنجاح، شكراً لمشاركتك!');
    } catch {
      setReviewIsError(true);
      setReviewFeedback('حدث خطأ أثناء إرسال التقييم.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const activeSlide = ANNOUNCEMENTS[slideIndex];

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500 text-slate-950 font-black flex items-center justify-center text-lg shadow-lg">
              بطل
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-amber-400">
                البطل فون • ELBATAL PHONE
              </h1>
              <p className="text-xs text-slate-400">
                هواتف • إكسسوارات • صيانة هاردوير • توصيل منزلي
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm font-bold">
            <a
              href="#products-section"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
            >
              المنتجات
            </a>
            <a
              href="#repair-section"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
            >
              الصيانة
            </a>
            <a
              href="#tracking-section"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
            >
              تتبع الطلب
            </a>
            <a
              href="#cart-section"
              className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 transition"
            >
              السلة ({cart.reduce((s, c) => s + c.quantity, 0)})
            </a>
            <Link
              href="/admin"
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black transition"
            >
              لوحة الإدارة
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-12">
        <section className="rounded-3xl bg-gradient-to-l from-slate-900 via-slate-900 to-amber-950/40 border border-slate-800 p-6 sm:p-10 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-block px-3.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-extrabold">
                {activeSlide.badge}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white leading-snug">
                {activeSlide.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {activeSlide.desc}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href={`#${activeSlide.targetId}`}
                  className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition"
                >
                  {activeSlide.cta}
                </a>
                <span className="text-xs text-slate-400">
                  القنطرة غرب • الإسماعيلية • 01070022015 / 01226223349
                </span>
              </div>
            </div>

            <div className="flex lg:flex-col items-center justify-between lg:justify-center gap-3">
              <div className="flex lg:flex-col gap-2">
                {ANNOUNCEMENTS.map((item, idx) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    className={`h-3 rounded-full transition-all cursor-pointer ${
                      idx === slideIndex
                        ? 'w-8 lg:w-3 lg:h-8 bg-amber-400'
                        : 'w-3 h-3 bg-slate-700 hover:bg-slate-500'
                    }`}
                    aria-label={`عرض الإعلان ${idx + 1}`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex(
                      (prev) =>
                        (prev - 1 + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  السابق
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length)
                  }
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer"
                >
                  التالي
                </button>
              </div>
            </div>
          </div>
        </section>

        <section id="products-section" className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black text-white">
                المنتجات والأقسام
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                كل منتج مرفق بفترة الضمان وسياسة الاسترجاع ومراجعات العملاء
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'default' | 'price_asc' | 'price_desc'
                  )
                }
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-amber-400"
              >
                <option value="default">الترتيب الافتراضي</option>
                <option value="price_asc">السعر: من الأقل للأعلى</option>
                <option value="price_desc">السعر: من الأعلى للأقل</option>
              </select>

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن هاتف، شاحن، إيربودز، باور بنك..."
                className="flex-1 md:w-72 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {CATEGORY_FILTERS.map((cat) => {
              const active = selectedCategory === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setSelectedCategory(cat.value)}
                  className={`shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                      : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-3xl bg-slate-900 border border-slate-800 animate-pulse p-6"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-10 text-center space-y-2">
              <p className="text-base font-bold text-white">
                لا توجد منتجات مطابقة للفئة أو البحث الحالي.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setSortBy('default');
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs cursor-pointer"
              >
                عرض جميع المنتجات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const productReviews = reviews.filter(
                  (r) => String(r.product_id) === String(product.id)
                );
                const avgRating =
                  productReviews.length > 0
                    ? (
                        productReviews.reduce(
                          (acc, r) => acc + Number(r.rating || 5),
                          0
                        ) / productReviews.length
                      ).toFixed(1)
                    : null;

                const categoryTitle =
                  product.category_label ||
                  CATEGORY_LABELS_MAP[product.category] ||
                  product.category;

                const warrantyText =
                  product.warranty_period ||
                  'ضمان 14 يوماً ضد عيوب الصناعة';
                const returnText =
                  product.return_policy ||
                  'الاستبدال أو الاسترجاع خلال 7 أيام بالحالة الأصلية';

                const isReviewOpen =
                  String(activeReviewProductId) === String(product.id);

                return (
                  <article
                    key={product.id}
                    className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden flex flex-col justify-between shadow-xl"
                  >
                    <div>
                      <Link
                        href={`/products/${product.id}`}
                        className="h-52 bg-slate-950 border-b border-slate-800 relative flex items-center justify-center overflow-hidden group"
                      >
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <span className="text-xs font-bold text-slate-500">
                            صورة المنتج غير متوفرة
                          </span>
                        )}
                        <span className="absolute top-3 right-3 px-3 py-1 rounded-xl bg-slate-950/90 border border-slate-700 text-xs font-bold text-amber-400">
                          {categoryTitle}
                        </span>
                      </Link>

                      <div className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/products/${product.id}`}
                            className="text-lg font-black text-white hover:text-amber-400 transition"
                          >
                            {product.name}
                          </Link>
                          <span className="shrink-0 text-base font-black text-amber-400">
                            {Number(product.price || 0).toLocaleString()} ج.م
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {product.description}
                        </p>

                        <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3 space-y-1.5 text-xs">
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
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1">
                          <span className="text-amber-400 font-bold">
                            {avgRating
                              ? `★ ${avgRating} (${productReviews.length} مراجعة)`
                              : 'لا توجد تقييمات بعد'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setReviewFeedback('');
                              setReviewIsError(false);
                              setActiveReviewProductId(
                                isReviewOpen ? null : product.id
                              );
                            }}
                            className="text-slate-200 hover:text-amber-400 underline font-bold cursor-pointer"
                          >
                            {isReviewOpen
                              ? 'إغلاق المراجعات'
                              : 'المراجعات وإضافة تقييم'}
                          </button>
                        </div>

                        {isReviewOpen && (
                          <div className="mt-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                              {productReviews.length === 0 ? (
                                <p className="text-xs text-slate-400">
                                  كن أول من يقيّم هذا المنتج.
                                </p>
                              ) : (
                                productReviews.map((rev) => (
                                  <div
                                    key={rev.id}
                                    className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1"
                                  >
                                    <div className="flex justify-between font-bold">
                                      <span className="text-white">
                                        {rev.reviewer_name}
                                      </span>
                                      <span className="text-amber-400">
                                        {'★'.repeat(
                                          Math.max(
                                            1,
                                            Math.min(5, Number(rev.rating) || 5)
                                          )
                                        )}{' '}
                                        ({rev.rating}/5)
                                      </span>
                                    </div>
                                    <p className="text-slate-300">{rev.comment}</p>
                                  </div>
                                ))
                              )}
                            </div>

                            <form
                              onSubmit={(e) => handleReviewSubmit(e, product.id)}
                              className="space-y-2.5 pt-2 border-t border-slate-800"
                            >
                              <input
                                type="text"
                                required
                                value={reviewerName}
                                onChange={(e) => setReviewerName(e.target.value)}
                                placeholder="اسمك"
                                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder:text-slate-400 text-xs focus:outline-none focus:border-amber-400"
                              />
                              <select
                                value={rating}
                                onChange={(e) => setRating(Number(e.target.value))}
                                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-400"
                              >
                                <option value={5}>5 نجوم — ممتاز</option>
                                <option value={4}>4 نجوم — جيد جداً</option>
                                <option value={3}>3 نجوم — جيد</option>
                                <option value={2}>2 نجوم — مقبول</option>
                                <option value={1}>نجمة واحدة — ضعيف</option>
                              </select>
                              <textarea
                                rows={2}
                                required
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="اكتب رأيك في المنتج أو الخدمة..."
                                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder:text-slate-400 text-xs focus:outline-none focus:border-amber-400"
                              />
                              <button
                                type="submit"
                                disabled={reviewSubmitting}
                                className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-xs transition cursor-pointer"
                              >
                                {reviewSubmitting
                                  ? 'جاري الإرسال...'
                                  : 'إرسال التقييم'}
                              </button>
                              {reviewFeedback && (
                                <p
                                  className={`text-xs font-bold ${
                                    reviewIsError
                                      ? 'text-rose-400'
                                      : 'text-emerald-400'
                                  }`}
                                >
                                  {reviewFeedback}
                                </p>
                              )}
                            </form>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-5 pt-0 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition cursor-pointer"
                      >
                        أضف إلى السلة
                      </button>
                      <button
                        type="button"
                        onClick={() => buyNowProduct(product)}
                        className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-black text-xs sm:text-sm transition cursor-pointer"
                      >
                        شراء الآن
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section
          id="cart-section"
          className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                سلة المشتريات وإتمام الطلب
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                رقم الهاتف والعنوان إجباريان لضمان التواصل الصحيح وتوصيل طلبك
              </p>
            </div>
            <span className="text-sm font-black text-amber-400">
              الإجمالي: {cartTotal.toLocaleString()} ج.م
            </span>
          </div>

          {cart.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-400">
              سلة المشتريات فارغة حالياً. اختر منتجات من الأعلى لإضافتها.
            </p>
          ) : (
            <div className="space-y-3">
              {cart.map((entry) => (
                <div
                  key={entry.product.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs sm:text-sm"
                >
                  <div>
                    <p className="font-bold text-white">{entry.product.name}</p>
                    <p className="text-amber-400 font-bold">
                      {Number(entry.product.price).toLocaleString()} ج.م للقطعة
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(entry.product.id, -1)}
                      className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-2 font-bold text-white">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(entry.product.id, 1)}
                      className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-black cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleCheckout}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2"
          >
            <input
              type="text"
              value={orderName}
              onChange={(e) => setOrderName(e.target.value)}
              placeholder="اسم العميل (اختياري)"
              className="px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
            />
            <input
              type="tel"
              required
              value={orderPhone}
              onChange={(e) => setOrderPhone(e.target.value)}
              placeholder="رقم الهاتف للتواصل والتوصيل (إجباري) *"
              className="px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
            />
            <input
              type="text"
              required
              value={orderAddress}
              onChange={(e) => setOrderAddress(e.target.value)}
              placeholder="العنوان بالتفصيل (إجباري) *"
              className="px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={orderSubmitting || cart.length === 0}
              className="py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-sm transition cursor-pointer"
            >
              {orderSubmitting ? 'جاري تأكيد الطلب...' : 'تأكيد الطلب'}
            </button>
            <input
              type="text"
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="ملاحظات إضافية للتوصيل (اختياري)"
              className="sm:col-span-2 lg:col-span-4 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder:text-slate-500 text-xs sm:text-sm focus:outline-none focus:border-amber-400"
            />
          </form>

          {orderError && (
            <p className="text-xs sm:text-sm font-bold text-rose-400">
              {orderError}
            </p>
          )}
          {orderResult && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 text-xs sm:text-sm text-emerald-300 space-y-1">
              <p className="font-black">تم تسجيل طلبك بنجاح!</p>
              <p>
                كود التتبع الخاص بك:{' '}
                <strong className="text-white">{orderResult.tracking_code}</strong>{' '}
                — الإجمالي: {orderResult.total_amount.toLocaleString()} ج.م
              </p>
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section
            id="repair-section"
            className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6"
          >
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-amber-400">
                قسم الصيانة وخطوات العمل
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                صيانة الهاردوير وتشخيص الأعطال بدقة مع توضيح مراحل العمل من الاستلام حتى التسليم.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {REPAIR_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1"
                >
                  <span className="text-xs font-black text-amber-400">
                    الخطوة {item.step}
                  </span>
                  <h3 className="text-sm font-black text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            <form onSubmit={handleRepairSubmit} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  موديل الجهاز *
                </label>
                <input
                  type="text"
                  required
                  value={deviceModel}
                  onChange={(e) => setDeviceModel(e.target.value)}
                  placeholder="مثال: Samsung S23 Ultra أو iPhone 14 Pro"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  وصف العطل *
                </label>
                <textarea
                  rows={3}
                  required
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="اشرح المشكلة بدقة (فاصل باور، شاشة، شحن، شبكة، حرارة...)"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  رقم هاتف العميل (إجباري) *
                </label>
                <input
                  type="tel"
                  required
                  value={repairPhone}
                  onChange={(e) => setRepairPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  العنوان بالتفصيل (إجباري) *
                </label>
                <input
                  type="text"
                  required
                  value={repairAddress}
                  onChange={(e) => setRepairAddress(e.target.value)}
                  placeholder="المحافظة / المدينة / الشارع / علامة مميزة"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                disabled={repairSubmitting}
                className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-sm transition cursor-pointer"
              >
                {repairSubmitting ? 'جاري تسجيل الطلب...' : 'إرسال طلب الصيانة'}
              </button>

              {repairError && (
                <p className="text-xs sm:text-sm font-bold text-rose-400">
                  {repairError}
                </p>
              )}
              {repairResult && (
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 text-xs sm:text-sm text-emerald-300 space-y-1">
                  <p className="font-black">تم تسجيل طلب الصيانة بنجاح!</p>
                  <p>
                    كود المتابعة:{' '}
                    <strong className="text-white">
                      {repairResult.tracking_code}
                    </strong>
                  </p>
                </div>
              )}
            </form>
          </section>

          <section
            id="tracking-section"
            className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6"
          >
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">
                تتبع حالة الطلب
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                أدخل كود التتبع لمتابعة طلب صيانة أو طلب شراء منتجات عبر المراحل المعتمدة.
              </p>
            </div>

            <form onSubmit={handleTrackSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">
                  كود التتبع
                </label>
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="مثال: REP-123456 أو ORD-123456"
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-400 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                disabled={trackingLoading}
                className="w-full py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-amber-500/50 text-amber-400 font-black text-sm transition cursor-pointer"
              >
                {trackingLoading ? 'جاري البحث...' : 'استعلام عن الحالة'}
              </button>
            </form>

            {trackError && (
              <p className="text-xs sm:text-sm font-bold text-rose-400">
                {trackError}
              </p>
            )}

            {trackedItem && (
              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-amber-400">
                      {trackedItem.tracking_code}
                    </span>
                    <h3 className="text-base font-black text-white">
                      {trackedItem.title}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs font-black text-amber-300">
                    {trackedItem.status}
                  </span>
                </div>

                {trackedItem.subtitle && (
                  <p className="text-xs text-slate-300">{trackedItem.subtitle}</p>
                )}

                {typeof trackedItem.amount === 'number' && (
                  <p className="text-xs font-bold text-emerald-400">
                    قيمة الطلب: {trackedItem.amount.toLocaleString()} ج.م
                  </p>
                )}

                <div className="space-y-2 pt-2">
                  <p className="text-xs font-bold text-slate-400">
                    مراحل حالة الطلب:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {TRACKING_STAGES.map((stageLabel, idx) => {
                      const currentIdx = getStageIndex(trackedItem.status);
                      const completed = idx <= currentIdx;
                      const current = idx === currentIdx;
                      return (
                        <div
                          key={stageLabel}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between ${
                            current
                              ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                              : completed
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              : 'bg-slate-900 border-slate-800 text-slate-500'
                          }`}
                        >
                          <span>{stageLabel}</span>
                          <span>{completed ? '✓' : '•'}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
