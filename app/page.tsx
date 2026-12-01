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

function generateRepairTrackingCode(): string {
  return `REP-${Math.floor(100000 + Math.random() * 900000)}`;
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
      const trimmedModel = deviceModel.trim();
      const trimmedPhone = repairPhone.trim();
      const trimmedAddress = repairAddress.trim();
      const composedIssue = `${issueDescription.trim()} — العنوان: ${trimmedAddress}`;

      let code = '';
      let status = 'قيد المراجعة';
      let apiSucceeded = false;

      try {
        const res = await fetch('/api/repairs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            device_model: trimmedModel,
            issue_description: composedIssue,
            customer_phone: trimmedPhone,
            customer_address: trimmedAddress,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          apiSucceeded = true;
          code =
            data.tracking_code ||
            data.repair?.tracking_code ||
            generateRepairTrackingCode();
          status = data.status || data.repair?.status || 'قيد المراجعة';
        }
      } catch {
        apiSucceeded = false;
      }

      if (!code) {
        code = generateRepairTrackingCode();
      }

      // ضمان وصول طلب الصيانة إلى جدول repairs ليظهر في قسم طلبات الصيانة بلوحة الإدارة
      const { error: directRepairError } = await supabase
        .from('repairs')
        .insert([
          {
            tracking_code: code,
            device_model: trimmedModel,
            issue_description: composedIssue,
            customer_phone: trimmedPhone,
            status,
          },
        ]);

      if (directRepairError && !apiSucceeded) {
        const { error: fallbackError } = await supabase
          .from('repairs')
          .insert([
            {
              tracking_code: code,
              device_model: trimmedModel,
              issue_description: `${composedIssue} | هاتف: ${trimmedPhone}`,
              status,
            },
          ]);

        if (fallbackError) {
          setRepairError(
            fallbackError.message || 'تعذر تسجيل طلب الصيانة في قاعدة البيانات.'
          );
          return;
        }
      }

      setRepairResult({
        tracking_code: code,
        status,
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
          .from('repairs')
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
    <div dir="rtl" className="min-h-screen bg-[#eaeded] text-[#0f1111]">
      {/* شريط أمازون العلوي الرئيسي (#131921) */}
      <header className="sticky top-0 z-30 bg-[#131921] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-md bg-[#febd69] text-[#131921] font-black flex items-center justify-center text-base shadow">
              بطل
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black text-white leading-tight">
                البطل فون • <span className="text-[#febd69]">ELBATAL PHONE</span>
              </h1>
              <p className="text-[11px] text-gray-300">
                التوصيل إلى القنطرة غرب • الإسماعيلية
              </p>
            </div>
          </div>

          {/* شريط البحث بنمط أمازون */}
          <div className="flex-1 max-w-xl min-w-[220px] flex rounded-md overflow-hidden bg-white text-[#0f1111] focus-within:ring-2 focus-within:ring-[#f90]">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث في البطل فون عن هاتف، شاحن، إيربودز، باور بنك..."
              className="w-full px-3.5 py-2 text-xs sm:text-sm text-[#0f1111] placeholder:text-gray-500 focus:outline-none"
            />
            <span className="px-3.5 flex items-center justify-center bg-[#febd69] text-[#131921] font-black text-xs">
              بحث
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <a
              href="#repair-section"
              className="px-3 py-2 rounded bg-[#232f3e] hover:bg-[#37475a] text-white transition"
            >
              الصيانة
            </a>
            <a
              href="#tracking-section"
              className="px-3 py-2 rounded bg-[#232f3e] hover:bg-[#37475a] text-white transition"
            >
              تتبع الطلب
            </a>
            <a
              href="#cart-section"
              className="px-3.5 py-2 rounded bg-[#febd69] hover:bg-[#f3a847] text-[#131921] font-black transition"
            >
              عربة التسوق ({cart.reduce((s, c) => s + c.quantity, 0)})
            </a>
            <Link
              href="/admin"
              className="px-3 py-2 rounded bg-[#ff9900] hover:bg-[#fa8900] text-[#131921] font-black transition"
            >
              لوحة الإدارة
            </Link>
          </nav>
        </div>

        {/* شريط الأقسام الفرعي (#232f3e) */}
        <div className="bg-[#232f3e] text-white border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs">
            <a
              href="#products-section"
              className="shrink-0 font-black text-[#febd69] px-2 py-1"
            >
              الكل • الأقسام:
            </a>
            {CATEGORY_FILTERS.map((cat) => {
              const active = selectedCategory === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setSelectedCategory(cat.value)}
                  className={`shrink-0 px-3 py-1 rounded text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#febd69] text-[#131921] font-black'
                      : 'text-gray-200 hover:bg-[#37475a]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-8">
        {/* بانر العروض والإعلانات */}
        <section className="rounded-lg bg-white border border-gray-300 p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-block px-3 py-1 rounded bg-[#fef6e7] border border-[#f5d08a] text-[#b12704] text-xs font-extrabold">
                {activeSlide.badge}
              </span>
              <h2 className="text-xl sm:text-3xl font-black text-[#0f1111] leading-snug">
                {activeSlide.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#565959] leading-relaxed">
                {activeSlide.desc}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href={`#${activeSlide.targetId}`}
                  className="px-5 py-2.5 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-[#0f1111] font-bold text-xs sm:text-sm shadow-2xs transition"
                >
                  {activeSlide.cta}
                </a>
                <span className="text-xs text-[#565959]">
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
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === slideIndex
                        ? 'w-7 lg:w-2.5 lg:h-7 bg-[#e47911]'
                        : 'w-2.5 h-2.5 bg-gray-300 hover:bg-gray-400'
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
                  className="px-3 py-1.5 rounded border border-gray-300 bg-[#f0f2f2] hover:bg-gray-200 text-xs font-bold text-[#0f1111] cursor-pointer"
                >
                  السابق
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length)
                  }
                  className="px-3 py-1.5 rounded border border-gray-300 bg-[#f0f2f2] hover:bg-gray-200 text-xs font-bold text-[#0f1111] cursor-pointer"
                >
                  التالي
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* قسم المنتجات والأقسام */}
        <section
          id="products-section"
          className="rounded-lg bg-white border border-gray-300 p-5 sm:p-6 space-y-5 shadow-xs"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-200 pb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-[#0f1111]">
                المنتجات والأقسام الأكثر طلباً
              </h2>
              <p className="text-xs text-[#565959] mt-0.5">
                كل منتج مرفق بفترة الضمان وسياسة الاسترجاع ومراجعات العملاء
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-[#565959]">
                ترتيب حسب:
              </label>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'default' | 'price_asc' | 'price_desc'
                  )
                }
                className="px-3 py-1.5 rounded-md bg-[#f0f2f2] border border-gray-300 text-[#0f1111] text-xs font-bold focus:outline-none focus:border-[#e77600]"
              >
                <option value="default">الأكثر صلة</option>
                <option value="price_asc">السعر: من الأقل إلى الأعلى</option>
                <option value="price_desc">السعر: من الأعلى إلى الأقل</option>
              </select>
            </div>
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-lg bg-[#f7f8f8] border border-gray-200 animate-pulse p-6"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-lg bg-[#f7f8f8] border border-gray-200 p-10 text-center space-y-2">
              <p className="text-base font-bold text-[#0f1111]">
                لا توجد منتجات مطابقة للفئة أو البحث الحالي.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setSortBy('default');
                }}
                className="px-4 py-2 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] text-[#0f1111] font-bold text-xs cursor-pointer"
              >
                عرض جميع المنتجات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredProducts.map((product, index) => {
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
                    className="rounded-lg bg-white border border-gray-200 hover:border-gray-400 overflow-hidden flex flex-col justify-between transition"
                  >
                    <div>
                      <Link
                        href={`/products/${product.id}`}
                        className="h-52 bg-[#f7f8f8] border-b border-gray-200 relative flex items-center justify-center overflow-hidden group"
                      >
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="w-full h-full object-contain p-3 group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <span className="text-xs font-bold text-gray-400">
                            صورة المنتج غير متوفرة
                          </span>
                        )}
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded bg-[#e47911] text-white text-[11px] font-black">
                          #{index + 1} • {categoryTitle}
                        </span>
                      </Link>

                      <div className="p-4 space-y-2.5">
                        <Link
                          href={`/products/${product.id}`}
                          className="text-base font-bold text-[#0f1111] hover:text-[#c7511f] transition line-clamp-2"
                        >
                          {product.name}
                        </Link>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#de7921] font-bold">
                            {avgRating
                              ? `★ ${avgRating} (${productReviews.length})`
                              : '★ 4.8 (تقييمات العملاء)'}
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
                            className="text-[#007185] hover:text-[#c7511f] hover:underline font-bold cursor-pointer"
                          >
                            {isReviewOpen
                              ? 'إغلاق المراجعات'
                              : 'المراجعات وإضافة تقييم'}
                          </button>
                        </div>

                        <div className="text-lg font-black text-[#0f1111]">
                          {Number(product.price || 0).toLocaleString()}{' '}
                          <span className="text-xs font-bold text-[#565959]">
                            ج.م
                          </span>
                        </div>

                        <p className="text-xs text-[#565959] leading-relaxed line-clamp-3">
                          {product.description}
                        </p>

                        <div className="rounded bg-[#f7f8f8] border border-gray-200 p-2.5 space-y-1 text-[11px]">
                          <p className="text-[#067d62] font-bold">
                            الضمان:{' '}
                            <span className="text-[#0f1111] font-normal">
                              {warrantyText}
                            </span>
                          </p>
                          <p className="text-[#0f1111] font-bold">
                            الاسترجاع:{' '}
                            <span className="text-[#565959] font-normal">
                              {returnText}
                            </span>
                          </p>
                        </div>

                        {isReviewOpen && (
                          <div className="mt-3 p-3.5 rounded-lg bg-[#f7f8f8] border border-gray-200 space-y-3">
                            <div className="space-y-2 max-h-40 overflow-y-auto">
                              {productReviews.length === 0 ? (
                                <p className="text-xs text-[#565959]">
                                  كن أول من يقيّم هذا المنتج.
                                </p>
                              ) : (
                                productReviews.map((rev) => (
                                  <div
                                    key={rev.id}
                                    className="p-2 rounded bg-white border border-gray-200 text-xs space-y-1"
                                  >
                                    <div className="flex justify-between font-bold">
                                      <span className="text-[#0f1111]">
                                        {rev.reviewer_name}
                                      </span>
                                      <span className="text-[#de7921]">
                                        {'★'.repeat(
                                          Math.max(
                                            1,
                                            Math.min(5, Number(rev.rating) || 5)
                                          )
                                        )}{' '}
                                        ({rev.rating}/5)
                                      </span>
                                    </div>
                                    <p className="text-[#565959]">{rev.comment}</p>
                                  </div>
                                ))
                              )}
                            </div>

                            <form
                              onSubmit={(e) => handleReviewSubmit(e, product.id)}
                              className="space-y-2 pt-2 border-t border-gray-200"
                            >
                              <input
                                type="text"
                                required
                                value={reviewerName}
                                onChange={(e) => setReviewerName(e.target.value)}
                                placeholder="اسمك"
                                className="w-full px-3 py-1.5 rounded bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs focus:outline-none focus:border-[#e77600]"
                              />
                              <select
                                value={rating}
                                onChange={(e) => setRating(Number(e.target.value))}
                                className="w-full px-3 py-1.5 rounded bg-white border border-gray-300 text-[#0f1111] text-xs focus:outline-none focus:border-[#e77600]"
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
                                className="w-full px-3 py-1.5 rounded bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs focus:outline-none focus:border-[#e77600]"
                              />
                              <button
                                type="submit"
                                disabled={reviewSubmitting}
                                className="w-full py-2 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] disabled:opacity-60 text-[#0f1111] font-bold text-xs transition cursor-pointer"
                              >
                                {reviewSubmitting
                                  ? 'جاري الإرسال...'
                                  : 'إرسال التقييم'}
                              </button>
                              {reviewFeedback && (
                                <p
                                  className={`text-xs font-bold ${
                                    reviewIsError
                                      ? 'text-[#b12704]'
                                      : 'text-[#067d62]'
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

                    <div className="p-4 pt-0 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => addToCart(product)}
                        className="py-2 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] border border-[#fcd200] text-[#0f1111] font-bold text-xs transition cursor-pointer"
                      >
                        أضف إلى العربة
                      </button>
                      <button
                        type="button"
                        onClick={() => buyNowProduct(product)}
                        className="py-2 rounded-full bg-[#ffa41c] hover:bg-[#fa8900] border border-[#ff8f00] text-[#0f1111] font-bold text-xs transition cursor-pointer"
                      >
                        اشترِ الآن
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* سلة المشتريات وإتمام الطلب (رقم الهاتف والعنوان إجباريان) */}
        <section
          id="cart-section"
          className="rounded-lg bg-white border border-gray-300 p-6 space-y-5 shadow-xs"
        >
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-gray-200 pb-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-[#0f1111]">
                عربة التسوق وإتمام الطلب
              </h2>
              <p className="text-xs text-[#565959] mt-0.5">
                رقم الهاتف والعنوان إجباريان للتواصل الصحيح وتوصيل طلبك
              </p>
            </div>
            <span className="text-base font-black text-[#b12704]">
              الإجمالي الفرعي: {cartTotal.toLocaleString()} ج.م
            </span>
          </div>

          {cart.length === 0 ? (
            <p className="text-xs sm:text-sm text-[#565959]">
              عربة التسوق فارغة حالياً. اختر منتجات من الأعلى لإضافتها.
            </p>
          ) : (
            <div className="space-y-2.5">
              {cart.map((entry) => (
                <div
                  key={entry.product.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-[#f7f8f8] border border-gray-200 text-xs sm:text-sm"
                >
                  <div>
                    <p className="font-bold text-[#0f1111]">
                      {entry.product.name}
                    </p>
                    <p className="text-[#067d62] font-bold">
                      {Number(entry.product.price).toLocaleString()} ج.م للقطعة
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(entry.product.id, -1)}
                      className="w-8 h-8 rounded bg-[#f0f2f2] hover:bg-gray-200 border border-gray-300 text-[#0f1111] font-black cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-2 font-bold text-[#0f1111]">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(entry.product.id, 1)}
                      className="w-8 h-8 rounded bg-[#f0f2f2] hover:bg-gray-200 border border-gray-300 text-[#0f1111] font-black cursor-pointer"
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
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2"
          >
            <input
              type="text"
              value={orderName}
              onChange={(e) => setOrderName(e.target.value)}
              placeholder="اسم العميل (اختياري)"
              className="px-3.5 py-2.5 rounded-md bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
            />
            <input
              type="tel"
              required
              value={orderPhone}
              onChange={(e) => setOrderPhone(e.target.value)}
              placeholder="رقم الهاتف للتواصل والتوصيل (إجباري) *"
              className="px-3.5 py-2.5 rounded-md bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
            />
            <input
              type="text"
              required
              value={orderAddress}
              onChange={(e) => setOrderAddress(e.target.value)}
              placeholder="العنوان بالتفصيل (إجباري) *"
              className="px-3.5 py-2.5 rounded-md bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
            />
            <button
              type="submit"
              disabled={orderSubmitting || cart.length === 0}
              className="py-2.5 px-5 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] disabled:opacity-50 border border-[#fcd200] text-[#0f1111] font-bold text-xs sm:text-sm transition cursor-pointer"
            >
              {orderSubmitting ? 'جاري تأكيد الطلب...' : 'تأكيد الطلب'}
            </button>
            <input
              type="text"
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="ملاحظات إضافية للتوصيل (اختياري)"
              className="sm:col-span-2 lg:col-span-4 px-3.5 py-2 rounded-md bg-[#f7f8f8] border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
            />
          </form>

          {orderError && (
            <p className="text-xs sm:text-sm font-bold text-[#b12704]">
              {orderError}
            </p>
          )}
          {orderResult && (
            <div className="p-4 rounded-lg bg-[#f4fbf7] border border-[#067d62] text-xs sm:text-sm text-[#067d62] space-y-1">
              <p className="font-black">تم تسجيل طلبك بنجاح!</p>
              <p className="text-[#0f1111]">
                كود التتبع الخاص بك:{' '}
                <strong>{orderResult.tracking_code}</strong> — الإجمالي:{' '}
                {orderResult.total_amount.toLocaleString()} ج.م
              </p>
            </div>
          )}
        </section>

        {/* الصيانة وتتبع الطلبات */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section
            id="repair-section"
            className="rounded-lg bg-white border border-gray-300 p-6 space-y-5 shadow-xs"
          >
            <div className="border-b border-gray-200 pb-3">
              <h2 className="text-xl font-black text-[#0f1111]">
                قسم الصيانة وخطوات العمل
              </h2>
              <p className="text-xs text-[#565959] mt-0.5">
                صيانة الهاردوير وتشخيص الأعطال بدقة مع وصول الطلب مباشرة لطلبات الصيانة.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {REPAIR_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="p-3 rounded-lg bg-[#f7f8f8] border border-gray-200 space-y-1"
                >
                  <span className="text-[11px] font-black text-[#c7511f]">
                    الخطوة {item.step}
                  </span>
                  <h3 className="text-xs font-black text-[#0f1111]">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#565959] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>

            <form onSubmit={handleRepairSubmit} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-bold text-[#0f1111] mb-1">
                  موديل الجهاز *
                </label>
                <input
                  type="text"
                  required
                  value={deviceModel}
                  onChange={(e) => setDeviceModel(e.target.value)}
                  placeholder="مثال: Samsung S23 Ultra أو iPhone 14 Pro"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0f1111] mb-1">
                  وصف العطل *
                </label>
                <textarea
                  rows={3}
                  required
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="اشرح المشكلة بدقة (فاصل باور، شاشة، شحن، شبكة، حرارة...)"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0f1111] mb-1">
                  رقم هاتف العميل (إجباري) *
                </label>
                <input
                  type="tel"
                  required
                  value={repairPhone}
                  onChange={(e) => setRepairPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#0f1111] mb-1">
                  العنوان بالتفصيل (إجباري) *
                </label>
                <input
                  type="text"
                  required
                  value={repairAddress}
                  onChange={(e) => setRepairAddress(e.target.value)}
                  placeholder="المحافظة / المدينة / الشارع / علامة مميزة"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
                />
              </div>

              <button
                type="submit"
                disabled={repairSubmitting}
                className="w-full py-3 rounded-full bg-[#ffd814] hover:bg-[#f7ca00] disabled:opacity-60 border border-[#fcd200] text-[#0f1111] font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                {repairSubmitting ? 'جاري تسجيل الطلب...' : 'إرسال طلب الصيانة'}
              </button>

              {repairError && (
                <p className="text-xs sm:text-sm font-bold text-[#b12704]">
                  {repairError}
                </p>
              )}
              {repairResult && (
                <div className="p-4 rounded-lg bg-[#f4fbf7] border border-[#067d62] text-xs sm:text-sm text-[#067d62] space-y-1">
                  <p className="font-black">تم تسجيل طلب الصيانة بنجاح!</p>
                  <p className="text-[#0f1111]">
                    كود المتابعة:{' '}
                    <strong>{repairResult.tracking_code}</strong>
                  </p>
                </div>
              )}
            </form>
          </section>

          <section
            id="tracking-section"
            className="rounded-lg bg-white border border-gray-300 p-6 space-y-5 shadow-xs"
          >
            <div className="border-b border-gray-200 pb-3">
              <h2 className="text-xl font-black text-[#0f1111]">
                تتبع حالة الطلب
              </h2>
              <p className="text-xs text-[#565959] mt-0.5">
                أدخل كود التتبع لمتابعة طلب صيانة أو طلب شراء منتجات عبر المراحل المعتمدة.
              </p>
            </div>

            <form onSubmit={handleTrackSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#0f1111] mb-1">
                  كود التتبع
                </label>
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="مثال: REP-123456 أو ORD-123456"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-gray-300 text-[#0f1111] placeholder:text-gray-500 text-xs sm:text-sm focus:outline-none focus:border-[#e77600]"
                />
              </div>

              <button
                type="submit"
                disabled={trackingLoading}
                className="w-full py-3 rounded-full bg-[#f0f2f2] hover:bg-gray-200 border border-gray-300 text-[#0f1111] font-bold text-xs sm:text-sm transition cursor-pointer"
              >
                {trackingLoading ? 'جاري البحث...' : 'استعلام عن الحالة'}
              </button>
            </form>

            {trackError && (
              <p className="text-xs sm:text-sm font-bold text-[#b12704]">
                {trackError}
              </p>
            )}

            {trackedItem && (
              <div className="p-4 rounded-lg bg-[#f7f8f8] border border-gray-200 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#c7511f]">
                      {trackedItem.tracking_code}
                    </span>
                    <h3 className="text-base font-black text-[#0f1111]">
                      {trackedItem.title}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded bg-[#fef6e7] border border-[#f5d08a] text-xs font-black text-[#b12704]">
                    {trackedItem.status}
                  </span>
                </div>

                {trackedItem.subtitle && (
                  <p className="text-xs text-[#565959]">{trackedItem.subtitle}</p>
                )}

                {typeof trackedItem.amount === 'number' && (
                  <p className="text-xs font-bold text-[#067d62]">
                    قيمة الطلب: {trackedItem.amount.toLocaleString()} ج.م
                  </p>
                )}

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-bold text-[#565959]">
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
                          className={`p-2.5 rounded border text-xs font-bold flex items-center justify-between ${
                            current
                              ? 'bg-[#fef6e7] border-[#e77600] text-[#b12704]'
                              : completed
                              ? 'bg-[#f4fbf7] border-[#067d62] text-[#067d62]'
                              : 'bg-white border-gray-200 text-gray-400'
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
