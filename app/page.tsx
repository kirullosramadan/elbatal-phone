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

export default function StoreHomePage() {
  const supabase = useMemo(() => createClient(), []);

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [orderPhone, setOrderPhone] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<{
    tracking_code: string;
    total_amount: number;
  } | null>(null);
  const [orderError, setOrderError] = useState('');

  const [deviceModel, setDeviceModel] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [repairPhone, setRepairPhone] = useState('');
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
    return products.filter((item) => {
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
  }, [products, selectedCategory, searchQuery]);

  const addToCart = (product: ProductRecord) => {
    setOrderResult(null);
    setOrderError('');
    setCart((prev) => {
      const existingIndex = prev.findIndex((c) => c.product.id === product.id);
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

  const updateCartQuantity = (productId: number | string, delta: number) => {
    setCart((prev) =>
      prev
        .map((entry) =>
          entry.product.id === productId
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

    setOrderSubmitting(true);
    try {
      const itemsPayload = cart.map((entry) => ({
        product_id: entry.product.id,
        name: entry.product.name,
        price: Number(entry.product.price),
        quantity: entry.quantity,
      }));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: itemsPayload,
          total_amount: cartTotal,