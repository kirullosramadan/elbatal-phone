'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

interface ProductRecord {
  id: number | string;
  name: string;
  price: number;
  compare_at_price?: number | null;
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

interface PromoSlide {
  id: string;
  badge: string;
  title: string;
  desc: string;
  cta: string;
  targetId: string;
  imageUrl?: string | null;
  tag?: string;
  isCustom?: boolean;
}

const CART_STORAGE_KEY = 'elbatal_phone_cart_v1';
const CUSTOM_PROMOS_STORAGE_KEY = 'elbatal_phone_custom_promos_v1';
const ADMIN_FLAG_STORAGE_KEY = 'elbatal_phone_is_admin_v1';

const CATEGORY_FILTERS: { value: string; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'phones_new', label: 'موبايلات جديدة' },
  { value: 'phones_used', label: 'موبايلات مستعملة' },
  { value: 'accessories_cases', label: 'جرابات' },
  { value: 'accessories_screens', label: 'إسكرينات' },
  { value: 'chargers_cables_type_c', label: 'شواحن تايب سي' },
  { value: 'chargers_cables_iphone', label: 'شواحن آيفون' },
  { value: 'chargers_cables_micro', label: 'شواحن مايكرو' },
  { value: 'car_chargers', label: 'شواحن سيارات' },
  { value: 'audio_handsfree', label: 'هاند فري' },
  { value: 'audio_airpods', label: 'إيربودز' },
  { value: 'audio_speakers', label: 'صب / سماعات' },
  { value: 'power_banks', label: 'باور بنك' },
  { value: 'smart_watches', label: 'ساعات ذكية' },
];

const QUICK_SUB_TABS: { value: string; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'phones_new', label: 'موبايلات' },
  { value: 'audio_airpods', label: 'إير بودز' },
  { value: 'smart_watches', label: 'ساعات ذكية' },
  { value: 'power_banks', label: 'باور بنك' },
  { value: 'chargers_cables_type_c', label: 'شواحن' },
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

const ANNOUNCEMENTS: PromoSlide[] = [
  {
    id: 'promo-1',
    badge: 'عرض خاص • ELBATAL PHONE',
    title: 'أحدث الهواتف الذكية الجديدة والمستعملة بضمان وفحص شامل',
    desc: 'تشكيلة مختارة من الهواتف والإكسسوارات الأصلية مع توضيح فترة الضمان وسياسة الاسترجاع لكل منتج.',
    cta: 'تصفح المنتجات',
    targetId: 'products-section',
    tag: 'هواتف وعروض',
  },
  {
    id: 'promo-2',
    badge: 'صيانة هاردوير متخصصة',
    title: 'تشخيص دقيق وفحص حراري وحقن فولتية ولحام دقيق للموبايل',
    desc: 'سجّل طلب الصيانة إلكترونياً واحصل على كود تتبع لمتابعة حالة جهازك خطوة بخطوة.',
    cta: 'اطلب صيانة الآن',
    targetId: 'repair-section',
    tag: 'صيانة احترافية',
  },
  {
    id: 'promo-3',
    badge: 'البطل للتوصيل المنزلي',
    title: 'توصيل سريع داخل القنطرة غرب ومحافظة الإسماعيلية',
    desc: 'اطلب منتجاتك مباشرة من السلة وتابع حالة الطلب لحظة بلحظة عبر كود التتبع الخاص بك.',
    cta: 'تتبع طلبك',
    targetId: 'tracking-section',
    tag: 'توصيل سريع',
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

const FEATURED_BRANDS = [
  'SAMSUNG',
  'APPLE',
  'XIAOMI',
  'REALME',
  'OPPO',
  'HONOR',
  'ANKER',
  'JOYROOM',
  'HUAWEI',
  'LENOVO',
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
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [adminOrders, setAdminOrders] = useState<AdminOrderSummary[]>([]);
  const [adminRepairs, setAdminRepairs] = useState<AdminRepairSummary[]>([]);
  const [currentYear, setCurrentYear] = useState('2026');

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>(
    'default'
  );
  const [slideIndex, setSlideIndex] = useState(0);

  // عروض وصور إعلانات مضافة من الأدمن
  const [customPromos, setCustomPromos] = useState<PromoSlide[]>([]);
  const [showPromoUploader, setShowPromoUploader] = useState(false);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoBadge, setPromoBadge] = useState('عرض حصري • البطل فون');
  const [promoImageUrl, setPromoImageUrl] = useState('');
  const [promoTargetId, setPromoTargetId] = useState('products-section');
  const [promoSaving, setPromoSaving] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState('');

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);

  // بيانات إتمام الشراء (رقم الهاتف والعنوان *)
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

  // بيانات طلب الصيانة (رقم الهاتف والعنوان *)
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
    setCurrentYear(String(new Date().getFullYear()));
  }, []);

  // التحقق من صلاحية الأدمن عبر Supabase Auth أو علامة الجلسة/الرابط
  useEffect(() => {
    let active = true;

    const checkAdminRole = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        if (params.get('admin') === '1') {
          localStorage.setItem(ADMIN_FLAG_STORAGE_KEY, 'true');
          if (active) setIsAdminUser(true);
        } else if (localStorage.getItem(ADMIN_FLAG_STORAGE_KEY) === 'true') {
          if (active) setIsAdminUser(true);
        }

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!active) return;

        if (user) {
          const role =
            user.user_metadata?.role ||
            user.app_metadata?.role ||
            (user.email?.toLowerCase().includes('admin') ? 'admin' : null);

          if (role === 'admin') {
            setIsAdminUser(true);
            return;
          }

          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .maybeSingle();

          if (active && profile?.role === 'admin') {
            setIsAdminUser(true);
          }
        }
      } catch {
        // تجاهل أخطاء التحقق عند عدم وجود جلسة
      }
    };

    checkAdminRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const role =
        session?.user?.user_metadata?.role ||
        session?.user?.app_metadata?.role ||
        (session?.user?.email?.toLowerCase().includes('admin') ? 'admin' : null);
      if (role === 'admin') {
        setIsAdminUser(true);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  // اختصار سريع للانتقال إلى لوحة الإدارة (Ctrl + Shift + A)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 'a'
      ) {
        e.preventDefault();
        try {
          localStorage.setItem(ADMIN_FLAG_STORAGE_KEY, 'true');
        } catch {
          // تجاهل
        }
        setIsAdminUser(true);
        router.push('/admin');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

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

  useEffect(() => {
    try {
      const savedPromos = localStorage.getItem(CUSTOM_PROMOS_STORAGE_KEY);
      if (savedPromos) {
        const parsed = JSON.parse(savedPromos);
        if (Array.isArray(parsed)) {
          setCustomPromos(parsed);
        }
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, []);

  const allAnnouncements = useMemo<PromoSlide[]>(() => {
    const productSlides: PromoSlide[] = products
      .filter((p) => Boolean(p.image_url))
      .slice(0, 4)
      .map((p) => ({
        id: `prod-slide-${p.id}`,
        badge: 'منتج مميز • عرض متاح',
        title: `${p.name || 'منتج'} — ${Number(p.price || 0).toLocaleString()} ج.م`,
        desc:
          p.description ||
          'متوفر في البطل فون بضمان وفحص شامل وإمكانية التوصيل.',
        cta: 'عرض المنتج',
        targetId: 'products-section',
        imageUrl: p.image_url,
        tag:
          p.category_label ||
          CATEGORY_LABELS_MAP[p.category] ||
          p.category ||
          'عرض منتج',
      }));

    return [...customPromos, ...ANNOUNCEMENTS, ...productSlides];
  }, [customPromos, products]);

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
    const len = allAnnouncements.length || 1;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % len);
    }, 4800);
    return () => clearInterval(timer);
  }, [allAnnouncements.length]);

  const handlePromoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPromoImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddPromoSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoFeedback('');
    if (!promoTitle.trim()) {
      setPromoFeedback('يرجى كتابة عنوان العرض أو الإعلان.');
      return;
    }

    setPromoSaving(true);
    try {
      const newSlide: PromoSlide = {
        id: `custom-${Date.now()}`,
        badge: promoBadge.trim() || 'عرض جديد • البطل فون',
        title: promoTitle.trim(),
        desc:
          promoDesc.trim() ||
          'عرض ترويجي جديد من متجر البطل فون — تواصل معنا أو اطلب الآن.',
        cta: 'اكتشف العرض',
        targetId: promoTargetId || 'products-section',
        imageUrl: promoImageUrl.trim() || null,
        tag: 'عرض الأدمن',
        isCustom: true,
      };

      const updated = [newSlide, ...customPromos];
      setCustomPromos(updated);
      try {
        localStorage.setItem(
          CUSTOM_PROMOS_STORAGE_KEY,
          JSON.stringify(updated)
        );
      } catch {
        // تجاهل امتلاء التخزين المحلي
      }

      try {
        await supabase.from('promo_banners').insert([
          {
            title: newSlide.title,
            description: newSlide.desc,
            badge: newSlide.badge,
            image_url: newSlide.imageUrl,
          },
        ]);
      } catch {
        // تجاهل إذا لم يكن الجدول منشأً
      }

      setSlideIndex(0);
      setPromoTitle('');
      setPromoDesc('');
      setPromoImageUrl('');
      setPromoFeedback('تمت إضافة صورة العرض إلى الشريط المتحرك بنجاح!');
    } finally {
      setPromoSaving(false);
    }
  };

  const handleDeleteCustomPromo = (id: string) => {
    const updated = customPromos.filter((item) => item.id !== id);
    setCustomPromos(updated);
    setSlideIndex(0);
    try {
      localStorage.setItem(CUSTOM_PROMOS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // تجاهل
    }
  };

  const filteredProducts = useMemo(() => {
    const base = products.filter((item) => {
      if (!item) return false;
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const itemName = String(item.name ?? '').toLowerCase();
      const itemDesc = String(item.description ?? '').toLowerCase();
      const itemCatLabel = String(item.category_label ?? '').toLowerCase();

      const matchesSearch =
        !q ||
        itemName.includes(q) ||
        itemDesc.includes(q) ||
        itemCatLabel.includes(q);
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
    setTimeout(() => {
      document
        .getElementById('cart-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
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
      setOrderError('يرجى إدخال رقم هاتف صحيح * للتواصل والتوصيل.');
      return;
    }

    if (orderAddress.trim().length < 5) {
      setOrderError('يرجى كتابة العنوان بالتفصيل * لإتمام الطلب.');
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
      setRepairError('يرجى إدخال رقم هاتف صحيح * للعميل.');
      return;
    }

    if (repairAddress.trim().length < 5) {
      setRepairError('يرجى كتابة العنوان بالتفصيل * لطلب الصيانة.');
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
      setTrackedItem({
        kind: 'repair',
        tracking_code: code,
        status,
        title: `طلب صيانة: ${trimmedModel}`,
        subtitle: composedIssue,
      });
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

  const safeIndex =
    allAnnouncements.length > 0 ? slideIndex % allAnnouncements.length : 0;
  const activeSlide = allAnnouncements[safeIndex] || ANNOUNCEMENTS[0];
  const hasCartItems = cart.length > 0;
  const showRepairSteps = Boolean(repairResult || trackedItem);

  return (
    <div dir="rtl" className="min-h-screen bg-[#f5f7fa] text-[#111827] antialiased">
      {/* شريط علوي ترويجي وتنقل متجر إلكتروني */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
        <div className="bg-[#f8fafc] border-b border-slate-200/90">
          <div className="max-w-7xl mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-md bg-[#16a34a] text-white font-black text-[11px]">
                عروض الكاش والضمان
              </span>
              <span className="text-slate-700">
                فحص فوري قبل الاستلام • القنطرة غرب والإسماعيلية
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <a
                href="#repair-section"
                className="text-slate-800 hover:text-[#ea580c] transition"
              >
                قسم الصيانة
              </a>
              <a
                href="#tracking-section"
                className="text-slate-800 hover:text-[#ea580c] transition"
              >
                تتبع طلبك
              </a>
              {isAdminUser && (
                <Link
                  href="/admin"
                  className="text-[#15803d] hover:underline font-black"
                >
                  لوحة الإدارة
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#16a34a] text-white font-black flex items-center justify-center text-base shadow-xs">
              بطل
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-black text-slate-900 leading-tight">
                البطل فون •{' '}
                <span className="text-[#16a34a]">ELBATAL PHONE</span>
              </h1>
              <p className="text-xs text-slate-600 font-medium">
                موبايلات • إكسسوارات • صيانة هاردوير • 01070022015
              </p>
            </div>
          </div>

          {/* شريط البحث */}
          <div className="flex-1 max-w-xl min-w-[220px] flex rounded-xl overflow-hidden bg-[#f8fafc] border border-slate-300 focus-within:border-[#16a34a] focus-within:ring-2 focus-within:ring-[#16a34a]/20">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ما الذي تبحث عنه؟ (موبايل، إيربودز، شاحن، باور بنك...)"
              className="w-full px-3.5 py-2 text-xs sm:text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none"
            />
            <span className="px-4 flex items-center justify-center bg-[#16a34a] text-white font-black text-xs sm:text-sm">
              بحث
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold">
            <a
              href="#products-section"
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200 transition"
            >
              المنتجات
            </a>
            {hasCartItems && (
              <a
                href="#cart-section"
                className="px-4 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-black transition shadow-xs"
              >
                السلة ({cart.reduce((s, c) => s + c.quantity, 0)})
              </a>
            )}
          </nav>
        </div>

        {/* شريط التنقل الداكن للأقسام */}
        <div className="bg-[#2b2f36] text-white">
          <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs sm:text-[13px]">
            <a
              href="#products-section"
              className="shrink-0 font-black text-[#4ade80] px-2 py-1"
            >
              الأقسام:
            </a>
            {CATEGORY_FILTERS.map((cat) => {
              const active = selectedCategory === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setSelectedCategory(cat.value)}
                  className={`shrink-0 px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#16a34a] text-white font-black'
                      : 'text-slate-200 hover:bg-white/10'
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
        {/* مزيج متحرك لإعلانات المنتجات والعروض والصور + إضافة صور للعروض للأدمن */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-7 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#16a34a] animate-ping" />
              <span className="text-xs sm:text-sm font-black text-slate-900">
                عروض المنتجات والإعلانات المتحركة
              </span>
            </div>

            {isAdminUser && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPromoUploader((prev) => !prev)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#2b2f36] hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                >
                  {showPromoUploader
                    ? 'إغلاق إضافة صورة عرض'
                    : '+ إضافة صورة عرض (أدمن)'}
                </button>
              </div>
            )}
          </div>

          {isAdminUser && showPromoUploader && (
            <form
              onSubmit={handleAddPromoSlide}
              className="rounded-xl bg-[#f8fafc] border border-slate-200 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-black text-slate-900">
                  إضافة إعلان أو صورة عرض جديدة إلى الشريط المتحرك
                </p>
                {customPromos.length > 0 && (
                  <span className="text-xs text-slate-600 font-medium">
                    العروض المضافة: {customPromos.length}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={promoTitle}
                  onChange={(e) => setPromoTitle(e.target.value)}
                  placeholder="عنوان العرض أو المنتج *"
                  className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
                <input
                  type="text"
                  value={promoBadge}
                  onChange={(e) => setPromoBadge(e.target.value)}
                  placeholder="شارة العرض (مثال: خصم خاص)"
                  className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
                <input
                  type="text"
                  value={promoImageUrl}
                  onChange={(e) => setPromoImageUrl(e.target.value)}
                  placeholder="رابط صورة العرض (URL)"
                  className="px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
                <label className="px-3 py-2 rounded-lg bg-white border border-dashed border-[#16a34a] text-[#15803d] text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-emerald-50 transition">
                  <span>رفع صورة من الجهاز</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePromoFileChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  placeholder="وصف مختصر للعرض أو السعر..."
                  className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
                <button
                  type="submit"
                  disabled={promoSaving}
                  className="py-2 px-4 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm transition cursor-pointer"
                >
                  {promoSaving ? 'جاري الإضافة...' : 'نشر العرض المتحرك'}
                </button>
              </div>

              {promoImageUrl && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={promoImageUrl}
                    alt="معاينة العرض"
                    className="w-16 h-16 rounded-lg object-cover border border-slate-300 bg-white"
                  />
                  <span className="text-xs text-[#15803d] font-bold">
                    معاينة صورة العرض جاهزة للنشر
                  </span>
                </div>
              )}

              {promoFeedback && (
                <p className="text-xs sm:text-sm font-bold text-[#15803d]">
                  {promoFeedback}
                </p>
              )}

              {customPromos.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200">
                  {customPromos.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-800"
                    >
                      <span>{item.title}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPromo(item.id)}
                        className="text-rose-600 hover:text-rose-800 font-black cursor-pointer"
                        title="حذف العرض"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </form>
          )}

          {/* الشريحة الرئيسية المتحركة */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 transition-all duration-500">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#15803d] text-xs font-extrabold">
                {activeSlide.badge}
              </span>
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 leading-snug">
                {activeSlide.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {activeSlide.desc}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href={`#${activeSlide.targetId}`}
                  className="px-5 py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm shadow-xs transition"
                >
                  {activeSlide.cta}
                </a>
                <span className="text-xs text-slate-600 font-medium">
                  القنطرة غرب • الإسماعيلية • 01070022015 / 01226223349
                </span>
              </div>
            </div>

            {activeSlide.imageUrl && (
              <div className="w-full lg:w-64 h-40 rounded-2xl bg-[#f8fafc] border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                <img
                  src={activeSlide.imageUrl}
                  alt={activeSlide.title}
                  className="w-full h-full object-contain p-2 transition-transform duration-500 hover:scale-105"
                />
              </div>
            )}

            <div className="flex lg:flex-col items-center justify-between lg:justify-center gap-3">
              <div className="flex flex-wrap lg:flex-col gap-1.5 max-h-36 overflow-y-auto">
                {allAnnouncements.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      idx === safeIndex
                        ? 'w-7 lg:w-2.5 lg:h-6 bg-[#16a34a]'
                        : 'w-2.5 h-2.5 bg-slate-300 hover:bg-slate-400'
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
                        (prev - 1 + allAnnouncements.length) %
                        allAnnouncements.length
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-[#f8fafc] hover:bg-slate-100 text-xs font-bold text-slate-900 cursor-pointer"
                >
                  السابق
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex(
                      (prev) => (prev + 1) % allAnnouncements.length
                    )
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-[#f8fafc] hover:bg-slate-100 text-xs font-bold text-slate-900 cursor-pointer"
                >
                  التالي
                </button>
              </div>
            </div>
          </div>

          {/* شريط بطاقات العروض والمنتجات المتحرك أسفل البانر */}
          <div className="flex gap-3 overflow-x-auto pb-2 pt-2 border-t border-slate-100">
            {allAnnouncements.map((item, idx) => {
              const isCurrent = idx === safeIndex;
              return (
                <button
                  key={`strip-${item.id}`}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  className={`shrink-0 w-44 rounded-xl p-2.5 text-right border transition cursor-pointer flex items-center gap-2.5 ${
                    isCurrent
                      ? 'bg-emerald-50/80 border-[#16a34a] shadow-xs'
                      : 'bg-[#f8fafc] border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 text-[11px] font-black text-slate-900">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span>{item.tag || 'عرض'}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#15803d] font-bold truncate">
                      {item.badge}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* قسم المنتجات والأقسام مع التبويبات السريعة والبانر الجانبي */}
        <section
          id="products-section"
          className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5 shadow-xs"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                موبايلات وإكسسوارات
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                كل منتج مرفق بفترة الضمان وسياسة الاسترجاع ومراجعات العملاء
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {QUICK_SUB_TABS.map((tab) => {
                const active = selectedCategory === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setSelectedCategory(tab.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#2b2f36] text-white font-black'
                        : 'bg-[#f8fafc] text-slate-800 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'default' | 'price_asc' | 'price_desc'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-[#f8fafc] border border-slate-300 text-slate-900 text-xs font-bold focus:outline-none focus:border-[#16a34a]"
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
                  className="h-80 rounded-xl bg-slate-100 border border-slate-200 animate-pulse p-6"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-xl bg-[#f8fafc] border border-slate-200 p-10 text-center space-y-2">
              <p className="text-base font-bold text-slate-900">
                لا توجد منتجات مطابقة للفئة أو البحث الحالي.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                  setSortBy('default');
                }}
                className="px-4 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm cursor-pointer"
              >
                عرض جميع المنتجات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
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

                  const numericPrice = Number(product.price || 0);
                  const hasCompare =
                    product.compare_at_price &&
                    Number(product.compare_at_price) > numericPrice;
                  const savingsAmount = hasCompare
                    ? Number(product.compare_at_price) - numericPrice
                    : 0;
                  const monthlyInstallment =
                    numericPrice > 0 ? Math.ceil(numericPrice / 12) : 0;

                  return (
                    <article
                      key={product.id}
                      className="rounded-xl bg-white border border-slate-200 hover:border-[#16a34a] overflow-hidden flex flex-col justify-between transition shadow-xs"
                    >
                      <div>
                        <Link
                          href={`/products/${product.id}`}
                          className="h-52 bg-[#f8fafc] border-b border-slate-200 relative flex items-center justify-center overflow-hidden group"
                        >
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="w-full h-full object-contain p-3 group-hover:scale-105 transition duration-300"
                            />
                          ) : (
                            <span className="text-xs font-bold text-slate-500">
                              صورة المنتج غير متوفرة
                            </span>
                          )}
                          <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md bg-[#2b2f36] text-white text-xs font-black">
                            #{index + 1} • {categoryTitle}
                          </span>
                          {savingsAmount > 0 && (
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#e11d48] text-white text-xs font-black">
                              وفر {savingsAmount.toLocaleString()} ج.م
                            </span>
                          )}
                        </Link>

                        <div className="p-4 space-y-2.5">
                          <Link
                            href={`/products/${product.id}`}
                            className="block text-sm sm:text-base font-extrabold text-slate-900 hover:text-[#16a34a] transition line-clamp-2"
                          >
                            {product.name}
                          </Link>

                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="text-amber-600 font-bold">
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
                              className="text-[#15803d] hover:underline font-bold cursor-pointer"
                            >
                              {isReviewOpen
                                ? 'إغلاق المراجعات'
                                : 'المراجعات وإضافة تقييم'}
                            </button>
                          </div>

                          <div className="flex items-baseline gap-2">
                            <span className="text-lg sm:text-xl font-black text-slate-900">
                              {numericPrice.toLocaleString()} ج.م
                            </span>
                            {hasCompare && (
                              <span className="text-xs line-through text-slate-500">
                                {Number(
                                  product.compare_at_price
                                ).toLocaleString()}{' '}
                                ج.م
                              </span>
                            )}
                          </div>

                          {monthlyInstallment > 0 && (
                            <p className="text-xs text-[#0369a1] font-bold">
                              تقسيط يبدأ من {monthlyInstallment.toLocaleString()}{' '}
                              ج.م / شهر
                            </p>
                          )}

                          <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed line-clamp-2">
                            {product.description}
                          </p>

                          <div className="rounded-lg bg-[#f8fafc] border border-slate-200 p-2.5 space-y-1 text-xs">
                            <p className="text-[#15803d] font-bold">
                              الضمان:{' '}
                              <span className="text-slate-800 font-medium">
                                {warrantyText}
                              </span>
                            </p>
                            <p className="text-slate-900 font-bold">
                              الاسترجاع:{' '}
                              <span className="text-slate-700 font-medium">
                                {returnText}
                              </span>
                            </p>
                          </div>

                          {isReviewOpen && (
                            <div className="mt-3 p-3.5 rounded-xl bg-[#f8fafc] border border-slate-200 space-y-3">
                              <div className="space-y-2 max-h-40 overflow-y-auto">
                                {productReviews.length === 0 ? (
                                  <p className="text-xs text-slate-600">
                                    كن أول من يقيّم هذا المنتج.
                                  </p>
                                ) : (
                                  productReviews.map((rev) => (
                                    <div
                                      key={rev.id}
                                      className="p-2 rounded-lg bg-white border border-slate-200 text-xs space-y-1"
                                    >
                                      <div className="flex justify-between font-bold">
                                        <span className="text-slate-900">
                                          {rev.reviewer_name}
                                        </span>
                                        <span className="text-amber-600">
                                          {'★'.repeat(
                                            Math.max(
                                              1,
                                              Math.min(
                                                5,
                                                Number(rev.rating) || 5
                                              )
                                            )
                                          )}{' '}
                                          ({rev.rating}/5)
                                        </span>
                                      </div>
                                      <p className="text-slate-700">
                                        {rev.comment}
                                      </p>
                                    </div>
                                  ))
                                )}
                              </div>

                              <form
                                onSubmit={(e) =>
                                  handleReviewSubmit(e, product.id)
                                }
                                className="space-y-2 pt-2 border-t border-slate-200"
                              >
                                <input
                                  type="text"
                                  required
                                  value={reviewerName}
                                  onChange={(e) =>
                                    setReviewerName(e.target.value)
                                  }
                                  placeholder="اسمك"
                                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:border-[#16a34a]"
                                />
                                <select
                                  value={rating}
                                  onChange={(e) =>
                                    setRating(Number(e.target.value))
                                  }
                                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-[#16a34a]"
                                >
                                  <option value={5}>5 نجوم — ممتاز</option>
                                  <option value={4}>4 نجوم — جيد جداً</option>
                                  <option value={3}>3 نجوم — جيد</option>
                                  <option value={2}>2 نجوم — مقبول</option>
                                  <option value={1}>
                                    نجمة واحدة — ضعيف
                                  </option>
                                </select>
                                <textarea
                                  rows={2}
                                  required
                                  value={comment}
                                  onChange={(e) => setComment(e.target.value)}
                                  placeholder="اكتب رأيك في المنتج أو الخدمة..."
                                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs focus:outline-none focus:border-[#16a34a]"
                                />
                                <button
                                  type="submit"
                                  disabled={reviewSubmitting}
                                  className="w-full py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 text-white font-black text-xs transition cursor-pointer"
                                >
                                  {reviewSubmitting
                                    ? 'جاري الإرسال...'
                                    : 'إرسال التقييم'}
                                </button>
                                {reviewFeedback && (
                                  <p
                                    className={`text-xs font-bold ${
                                      reviewIsError
                                        ? 'text-rose-600'
                                        : 'text-[#15803d]'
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
                          className="py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs transition cursor-pointer"
                        >
                          أضف إلى السلة
                        </button>
                        <button
                          type="button"
                          onClick={() => buyNowProduct(product)}
                          className="py-2.5 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-bold text-xs transition cursor-pointer"
                        >
                          اشترِ الآن
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* بانر جانبي ترويجي */}
              <aside className="lg:col-span-3 rounded-2xl bg-gradient-to-b from-[#0284c7] to-[#0369a1] text-white p-5 space-y-4 shadow-xs">
                <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-black">
                  حماية وضمان البطل فون
                </span>
                <h3 className="text-lg font-black leading-snug">
                  فحص شامل وصيانة هاردوير معتمدة لكل جهاز
                </h3>
                <p className="text-xs sm:text-[13px] text-sky-100 leading-relaxed">
                  احصل على تجربة شراء آمنة وتوصيل سريع داخل القنطرة غرب
                  ومحافظة الإسماعيلية مع متابعة فورية لحالة طلبك أو صيانتك.
                </p>
                <div className="space-y-2 pt-1 text-xs font-medium">
                  <div className="p-2.5 rounded-xl bg-white/10">
                    ✓ ضمان واضح على المنتجات حسب الفئة
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10">
                    ✓ تشخيص دقيق للأعطال وتتبع بكود فوري
                  </div>
                </div>
                <a
                  href="#repair-section"
                  className="block text-center py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm transition"
                >
                  اطلب صيانة الآن
                </a>
              </aside>
            </div>
          )}
        </section>

        {/* سلة المشتريات وإتمام الطلب — تظهر فقط بعد اختيار منتج وإضافته للسلة */}
        {hasCartItems && (
          <section
            id="cart-section"
            className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-xs"
          >
            <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                  سلة المشتريات وإتمام الطلب
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  الحقول المعلّمة بـ * مطلوبة للتواصل الصحيح وتوصيل طلبك
                </p>
              </div>
              <span className="text-base sm:text-lg font-black text-[#15803d]">
                الإجمالي الفرعي: {cartTotal.toLocaleString()} ج.م
              </span>
            </div>

            <div className="space-y-2.5">
              {cart.map((entry) => (
                <div
                  key={entry.product.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#f8fafc] border border-slate-200 text-xs sm:text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {entry.product.name}
                    </p>
                    <p className="text-[#15803d] font-bold">
                      {Number(entry.product.price).toLocaleString()} ج.م للقطعة
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(entry.product.id, -1)}
                      className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 font-black cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-2 font-bold text-slate-900">
                      {entry.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(entry.product.id, 1)}
                      className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 font-black cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCheckout}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2"
            >
              <input
                type="text"
                value={orderName}
                onChange={(e) => setOrderName(e.target.value)}
                placeholder="اسم العميل (اختياري)"
                className="px-3.5 py-2.5 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
              />
              <input
                type="tel"
                required
                value={orderPhone}
                onChange={(e) => setOrderPhone(e.target.value)}
                placeholder="رقم الهاتف للتواصل والتوصيل *"
                className="px-3.5 py-2.5 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
              />
              <input
                type="text"
                required
                value={orderAddress}
                onChange={(e) => setOrderAddress(e.target.value)}
                placeholder="العنوان بالتفصيل *"
                className="px-3.5 py-2.5 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
              />
              <button
                type="submit"
                disabled={orderSubmitting || cart.length === 0}
                className="py-2.5 px-5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-50 text-white font-black text-xs sm:text-sm transition cursor-pointer"
              >
                {orderSubmitting ? 'جاري تأكيد الطلب...' : 'تأكيد الطلب'}
              </button>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="ملاحظات إضافية للتوصيل (اختياري)"
                className="sm:col-span-2 lg:col-span-4 px-3.5 py-2 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
              />
            </form>

            {orderError && (
              <p className="text-xs sm:text-sm font-bold text-rose-600">
                {orderError}
              </p>
            )}
            {orderResult && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs sm:text-sm text-emerald-950 space-y-1">
                <p className="font-black">تم تسجيل طلبك بنجاح!</p>
                <p className="text-slate-800">
                  كود التتبع الخاص بك:{' '}
                  <strong>{orderResult.tracking_code}</strong> — الإجمالي:{' '}
                  {orderResult.total_amount.toLocaleString()} ج.م
                </p>
              </div>
            )}
          </section>
        )}

        {/* الصيانة وتتبع الطلبات */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section
            id="repair-section"
            className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-xs"
          >
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-xl font-black text-slate-900">
                قسم الصيانة وطلب إصلاح الجهاز
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                صيانة الهاردوير وتشخيص الأعطال بدقة مع وصول الطلب مباشرة لطلبات
                الصيانة.
              </p>
            </div>

            <form onSubmit={handleRepairSubmit} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                  موديل الجهاز *
                </label>
                <input
                  type="text"
                  required
                  value={deviceModel}
                  onChange={(e) => setDeviceModel(e.target.value)}
                  placeholder="مثال: Samsung S23 Ultra أو iPhone 14 Pro"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                  وصف العطل *
                </label>
                <textarea
                  rows={3}
                  required
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="اشرح المشكلة بدقة (فاصل باور، شاشة، شحن، شبكة، حرارة...)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                  رقم هاتف العميل *
                </label>
                <input
                  type="tel"
                  required
                  value={repairPhone}
                  onChange={(e) => setRepairPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                  العنوان بالتفصيل *
                </label>
                <input
                  type="text"
                  required
                  value={repairAddress}
                  onChange={(e) => setRepairAddress(e.target.value)}
                  placeholder="المحافظة / المدينة / الشارع / علامة مميزة"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
              </div>

              <button
                type="submit"
                disabled={repairSubmitting}
                className="w-full py-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 text-white font-black text-xs sm:text-sm transition cursor-pointer"
              >
                {repairSubmitting ? 'جاري تسجيل الطلب...' : 'إرسال طلب الصيانة'}
              </button>

              {repairError && (
                <p className="text-xs sm:text-sm font-bold text-rose-600">
                  {repairError}
                </p>
              )}
              {repairResult && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs sm:text-sm text-emerald-950 space-y-1">
                  <p className="font-black">تم تسجيل طلب الصيانة بنجاح!</p>
                  <p className="text-slate-800">
                    كود المتابعة:{' '}
                    <strong>{repairResult.tracking_code}</strong>
                  </p>
                </div>
              )}
            </form>

            {/* خطوات تتبع العطل تظهر بعد الإرسال أو الاستعلام عن الحالة */}
            {showRepairSteps && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200">
                <p className="text-xs sm:text-sm font-black text-slate-900">
                  خطوات تتبع العطل والصيانة:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {REPAIR_STEPS.map((item) => (
                    <div
                      key={item.step}
                      className="p-3 rounded-xl bg-[#f8fafc] border border-slate-200 space-y-1"
                    >
                      <span className="text-xs font-black text-[#15803d]">
                        الخطوة {item.step}
                      </span>
                      <h3 className="text-xs sm:text-sm font-black text-slate-900">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section
            id="tracking-section"
            className="rounded-2xl bg-white border border-slate-200 p-6 space-y-5 shadow-xs"
          >
            <div className="border-b border-slate-200 pb-3">
              <h2 className="text-xl font-black text-slate-900">
                تتبع حالة الطلب
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                أدخل كود التتبع لمتابعة طلب صيانة أو طلب شراء منتجات عبر
                المراحل المعتمدة.
              </p>
            </div>

            <form onSubmit={handleTrackSubmit} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-slate-900 mb-1">
                  كود التتبع
                </label>
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="مثال: REP-123456 أو ORD-123456"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f8fafc] border border-slate-300 text-slate-900 placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                />
              </div>

              <button
                type="submit"
                disabled={trackingLoading}
                className="w-full py-3 rounded-xl bg-[#2b2f36] hover:bg-slate-800 text-white font-black text-xs sm:text-sm transition cursor-pointer"
              >
                {trackingLoading ? 'جاري البحث...' : 'استعلام عن الحالة'}
              </button>
            </form>

            {trackError && (
              <p className="text-xs sm:text-sm font-bold text-rose-600">
                {trackError}
              </p>
            )}

            {trackedItem && (
              <div className="p-4 rounded-xl bg-[#f8fafc] border border-slate-200 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#15803d]">
                      {trackedItem.tracking_code}
                    </span>
                    <h3 className="text-base font-black text-slate-900">
                      {trackedItem.title}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-amber-100 border border-amber-300 text-xs font-black text-amber-950">
                    {trackedItem.status}
                  </span>
                </div>

                {trackedItem.subtitle && (
                  <p className="text-xs text-slate-700">
                    {trackedItem.subtitle}
                  </p>
                )}

                {typeof trackedItem.amount === 'number' && (
                  <p className="text-xs font-bold text-[#15803d]">
                    قيمة الطلب: {trackedItem.amount.toLocaleString()} ج.م
                  </p>
                )}

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-bold text-slate-700">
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
                          className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-between ${
                            current
                              ? 'bg-amber-50 border-amber-400 text-amber-950'
                              : completed
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-white border-slate-200 text-slate-500'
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

        {/* بانر مزايا التوصيل والدعم */}
        <section className="rounded-2xl bg-gradient-to-l from-[#0284c7] to-[#0369a1] text-white p-6 space-y-4 shadow-xs">
          <div>
            <h2 className="text-lg sm:text-xl font-black">
              توصيل سريع لحد باب البيت
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 mt-0.5">
              خيارات دفع آمنة ودعم عملاء مخصص لمتجر البطل فون
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-[13px]">
            <div className="p-4 rounded-xl bg-white/10 border border-white/15">
              <p className="font-black text-sm">نوصلك في أي مكان</p>
              <p className="text-sky-100 mt-1">
                توصيل داخل القنطرة غرب ومحافظة الإسماعيلية
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 border border-white/15">
              <p className="font-black text-sm">فحص وضمان واضح</p>
              <p className="text-sky-100 mt-1">
                ضمان وسياسة استرجاع واضحة لكل منتج
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/10 border border-white/15">
              <p className="font-black text-sm">صيانة هاردوير متخصصة</p>
              <p className="text-sky-100 mt-1">
                تشخيص دقيق وتتبع مباشر بكود متابعة
              </p>
            </div>
          </div>
        </section>

        {/* شريط الماركات */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
          <h2 className="text-center text-base sm:text-lg font-black text-slate-900">
            أفضل الماركات
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-7 text-xs sm:text-sm font-black tracking-wide text-slate-600">
            {FEATURED_BRANDS.map((brand) => (
              <span
                key={brand}
                className="px-3.5 py-1.5 rounded-lg bg-[#f8fafc] border border-slate-200 hover:text-slate-900 transition"
              >
                {brand}
              </span>
            ))}
          </div>
        </section>
      </main>

      {/* فوتر داكن سفلي */}
      <footer className="mt-10 bg-[#2b2f36] text-slate-200 rounded-t-3xl">
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs sm:text-[13px]">
          <div className="space-y-2">
            <p className="text-base font-black text-white">
              البطل فون • <span className="text-[#4ade80]">ELBATAL PHONE</span>
            </p>
            <p className="text-slate-300 leading-relaxed">
              القنطرة غرب — الإسماعيلية، مصر
              <br />
              الهاتف: 01070022015 / 01226223349
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-black text-white">المنتجات</p>
            <ul className="space-y-1.5 text-slate-300">
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  موبايلات جديدة ومستعملة
                </a>
              </li>
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  إكسسوارات وشواحن
                </a>
              </li>
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  باور بنك وساعات ذكية
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-black text-white">خدماتنا</p>
            <ul className="space-y-1.5 text-slate-300">
              <li>
                <a href="#repair-section" className="hover:text-[#4ade80]">
                  طلب صيانة هاردوير
                </a>
              </li>
              <li>
                <a href="#tracking-section" className="hover:text-[#4ade80]">
                  تتبع حالة الطلب
                </a>
              </li>
              {isAdminUser && (
                <li>
                  <Link href="/admin" className="hover:text-[#4ade80]">
                    لوحة الإدارة
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-black text-white">التواصل السريع</p>
            <p className="text-slate-300 leading-relaxed">
              البطل للتوصيل المنزلي داخل القنطرة غرب ومحافظة الإسماعيلية.
            </p>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>© {currentYear} البطل فون — جميع الحقوق محفوظة</span>
            <span>ELBATAL PHONE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
