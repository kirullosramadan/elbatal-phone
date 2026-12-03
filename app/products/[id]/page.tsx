'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { ElbatalStoreLogo } from '@/components/ElbatalStoreLogo';

interface ProductRecord {
  id: number | string;
  name: string;
  price: number;
  compare_at_price?: number | null;
  category: string;
  category_label?: string | null;
  warranty_period?: string | null;
  return_policy?: string | null;
  description?: string | null;
  description_ar?: string | null;
  description_en?: string | null;
  image_url?: string | null;
  images?: unknown;
  image_urls?: unknown;
  gallery_urls?: unknown;
  additional_images?: unknown;
  product_images?: unknown;
  in_stock?: boolean;
  brand?: string | null;
  model_name?: string | null;
  compatibility?: string | null;
  color?: string | null;
  specs?: string | Record<string, string> | null;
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

interface SubCategoryItem {
  value: string;
  label: string;
  labelEn: string;
}

interface CircleCategoryItem {
  id: string;
  label: string;
  labelEn: string;
  circleImage: string;
  filterValue: string;
  subCategories: SubCategoryItem[];
}

type UiLang = 'ar' | 'en';

const CART_STORAGE_KEY = 'elbatal_store_cart_v1';
const LEGACY_CART_STORAGE_KEY = 'elbatal_phone_cart_v1';
const THEME_STORAGE_KEY = 'elbatal_store_theme_mode_v1';
const LANG_STORAGE_KEY = 'elbatal_store_lang_v1';
const BRAND_NAME_AR = 'البطل ستور';
const BRAND_NAME_EN = 'ELBATAL STORE';

const CIRCLE_CATEGORIES: CircleCategoryItem[] = [
  {
    id: 'phones_group',
    label: 'الهواتف',
    labelEn: 'Phones',
    circleImage:
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=240&q=80',
    filterValue: 'group_phones',
    subCategories: [
      { value: 'phones_new', label: 'هواتف جديدة', labelEn: 'New Phones' },
      { value: 'phones_used', label: 'هواتف مستعملة', labelEn: 'Used Phones' },
      { value: 'phones', label: 'كل الهواتف الذكية', labelEn: 'All Smart Phones' },
    ],
  },
  {
    id: 'chargers_cables_group',
    label: 'الشواحن والكابلات',
    labelEn: 'Chargers & Cables',
    circleImage:
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=240&q=80',
    filterValue: 'group_chargers_cables',
    subCategories: [
      { value: 'chargers_cables_type_c', label: 'تايب سي', labelEn: 'Type-C' },
      { value: 'chargers_cables_iphone', label: 'آيفون', labelEn: 'iPhone' },
      { value: 'chargers_cables_micro', label: 'ميكرو', labelEn: 'Micro USB' },
      { value: 'car_chargers', label: 'شواحن سيارات', labelEn: 'Car Chargers' },
      { value: 'cables', label: 'كابلات', labelEn: 'Cables' },
    ],
  },
  {
    id: 'mobile_accessories_group',
    label: 'الإكسسوارات',
    labelEn: 'Accessories',
    circleImage:
      'https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=240&q=80',
    filterValue: 'group_mobile_accessories',
    subCategories: [
      { value: 'accessories_cases', label: 'جرابات', labelEn: 'Cases' },
      {
        value: 'accessories_screens',
        label: 'إسكرينات',
        labelEn: 'Screen Protectors',
      },
      { value: 'power_banks', label: 'باور بنك', labelEn: 'Power Banks' },
      { value: 'smart_watches', label: 'ساعات ذكية', labelEn: 'Smart Watches' },
      {
        value: 'accessories',
        label: 'إكسسوارات عامة',
        labelEn: 'All Accessories',
      },
    ],
  },
  {
    id: 'audio_group',
    label: 'الصوتيات',
    labelEn: 'Audio',
    circleImage:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=240&q=80',
    filterValue: 'group_audio',
    subCategories: [
      { value: 'audio_handsfree', label: 'هاند فري', labelEn: 'Handsfree' },
      { value: 'audio_airpods', label: 'إيربودز', labelEn: 'AirPods' },
      { value: 'audio_speakers', label: 'صب / سماعات', labelEn: 'Speakers' },
    ],
  },
  {
    id: 'home_appliances_group',
    label: 'الأجهزة المنزلية',
    labelEn: 'Home Appliances',
    circleImage:
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=240&q=80',
    filterValue: 'group_home_appliances',
    subCategories: [
      { value: 'home_large', label: 'أجهزة كبيرة', labelEn: 'Large Appliances' },
      { value: 'home_small', label: 'أجهزة صغيرة', labelEn: 'Small Appliances' },
      { value: 'home_kitchen', label: 'أجهزة مطبخ', labelEn: 'Kitchen' },
      {
        value: 'home_cooling',
        label: 'مراوح ومبردات',
        labelEn: 'Fans & Coolers',
      },
      {
        value: 'home_appliances',
        label: 'كل الأجهزة المنزلية',
        labelEn: 'All Appliances',
      },
    ],
  },
  {
    id: 'computer_laptop_group',
    label: 'الكمبيوتر واللاب توب',
    labelEn: 'Computer & Laptop',
    circleImage:
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=240&q=80',
    filterValue: 'group_computer_laptop',
    subCategories: [
      { value: 'laptops', label: 'لاب توب', labelEn: 'Laptops' },
      {
        value: 'mouse_keyboard',
        label: 'ماوس وكيبورد',
        labelEn: 'Mouse & Keyboard',
      },
      { value: 'monitors', label: 'شاشات', labelEn: 'Monitors' },
      { value: 'routers', label: 'راوتر', labelEn: 'Routers' },
      { value: 'laptop_bags', label: 'شنط لاب توب', labelEn: 'Laptop Bags' },
      { value: 'external_hdd', label: 'هارد خارجي', labelEn: 'External HDD' },
      { value: 'printers', label: 'طابعات', labelEn: 'Printers' },
      {
        value: 'cctv_cameras',
        label: 'كاميرات مراقبة',
        labelEn: 'CCTV Cameras',
      },
      {
        value: 'computer_laptop',
        label: 'كل الكمبيوتر واللاب توب',
        labelEn: 'All Computer & Laptop',
      },
    ],
  },
  {
    id: 'gaming_group',
    label: 'الألعاب والإكسسوارات',
    labelEn: 'Gaming & Gear',
    circleImage:
      'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&w=240&q=80',
    filterValue: 'group_gaming',
    subCategories: [
      { value: 'playstation', label: 'بلايستيشن', labelEn: 'PlayStation' },
      {
        value: 'game_controllers',
        label: 'أذرع التحكم',
        labelEn: 'Controllers',
      },
      { value: 'game_discs', label: 'أسطوانات اللعب', labelEn: 'Game Discs' },
      {
        value: 'gaming_accessories',
        label: 'إكسسوار الألعاب',
        labelEn: 'Gaming Gear',
      },
      {
        value: 'gaming',
        label: 'كل الألعاب والإكسسوارات',
        labelEn: 'All Gaming',
      },
    ],
  },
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
  cables: 'كابلات',
  audio_handsfree: 'صوتيات — هاند فري',
  audio_airpods: 'صوتيات — إيربودز',
  audio_speakers: 'صوتيات — صب / سماعات',
  power_banks: 'باور بنك',
  smart_watches: 'الساعات الذكية',
  home_appliances: 'أجهزة منزلية',
  home_large: 'أجهزة منزلية كبيرة',
  home_small: 'أجهزة منزلية صغيرة',
  home_kitchen: 'أجهزة مطبخ',
  home_cooling: 'مراوح ومبردات',
  computer_laptop: 'كمبيوتر ولاب توب',
  laptops: 'لاب توب',
  mouse_keyboard: 'ماوس وكيبورد',
  laptop_bags: 'شنط لاب توب',
  external_hdd: 'هارد خارجي',
  monitors: 'شاشات',
  routers: 'راوتر',
  printers: 'طابعات',
  cctv_cameras: 'كاميرات مراقبة',
  gaming: 'ألعاب وإكسسوارات',
  playstation: 'بلايستيشن',
  game_controllers: 'أذرع التحكم',
  game_discs: 'أسطوانات اللعب',
  gaming_accessories: 'إكسسوار الألعاب',
};

function parseImageListField(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          const candidate =
            obj.url ?? obj.image_url ?? obj.imageUrl ?? obj.src ?? '';
          return typeof candidate === 'string' ? candidate.trim() : '';
        }
        return '';
      })
      .filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        return parseImageListField(JSON.parse(trimmed));
      } catch {
        return [];
      }
    }
    return trimmed
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function getProductGalleryImages(product: ProductRecord): string[] {
  const combined = [
    ...(typeof product.image_url === 'string' && product.image_url.trim()
      ? [product.image_url.trim()]
      : []),
    ...parseImageListField(product.images),
    ...parseImageListField(product.image_urls),
    ...parseImageListField(product.gallery_urls),
    ...parseImageListField(product.additional_images),
    ...parseImageListField(product.product_images),
  ];

  const unique: string[] = [];
  for (const img of combined) {
    if (!unique.includes(img)) {
      unique.push(img);
    }
  }
  return unique;
}

function getProductDescriptionText(product: ProductRecord, lang: UiLang): string {
  if (
    lang === 'en' &&
    typeof product.description_en === 'string' &&
    product.description_en.trim()
  ) {
    return product.description_en.trim();
  }
  if (typeof product.description === 'string' && product.description.trim()) {
    return product.description.trim();
  }
  if (
    typeof product.description_ar === 'string' &&
    product.description_ar.trim()
  ) {
    return product.description_ar.trim();
  }
  if (typeof product.specs === 'string' && product.specs.trim()) {
    return product.specs.trim();
  }
  return '';
}

function getCategoryGroupValues(category?: string | null): string[] {
  if (!category) return [];
  const normalized = String(category).trim();
  const matchedGroup = CIRCLE_CATEGORIES.find(
    (group) =>
      group.filterValue === normalized ||
      group.subCategories.some((sub) => sub.value === normalized)
  );
  if (!matchedGroup) return [normalized];
  return [
    matchedGroup.filterValue,
    ...matchedGroup.subCategories.map((sub) => sub.value),
  ];
}

function ProductPageFallback() {
  return (
    <div dir="rtl" className="min-h-screen bg-[#f5f7fa] text-[#111827] p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="h-12 w-full rounded-xl bg-white border border-slate-200 animate-pulse" />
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
  const router = useRouter();
  const productId = params?.id ?? '';
  const supabase = useMemo(() => createClient(), []);

  const [isDarkMode, setIsDarkMode] = useState(false);
  const [lang, setLang] = useState<UiLang>('ar');
  const [headerSearch, setHeaderSearch] = useState('');

  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [sameCategoryProducts, setSameCategoryProducts] = useState<
    ProductRecord[]
  >([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState('');
  const [quickAddedId, setQuickAddedId] = useState<string | number | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [cartAnimating, setCartAnimating] = useState(false);
  const [trackingCode, setTrackingCode] = useState('');

  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewIsError, setReviewIsError] = useState(false);

  const triggerCartAnimation = () => {
    setCartAnimating(true);
    setTimeout(() => {
      setCartAnimating(false);
    }, 650);
  };

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark') setIsDarkMode(true);
      const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === 'en' || savedLang === 'ar') setLang(savedLang);
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, []);

  const toggleThemeMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // تجاهل أخطاء التخزين المحلي
      }
      return next;
    });
  };

  const toggleLanguage = () => {
    setLang((prev) => {
      const next: UiLang = prev === 'ar' ? 'en' : 'ar';
      try {
        localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // تجاهل أخطاء التخزين المحلي
      }
      return next;
    });
  };

  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(CART_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_CART_STORAGE_KEY);
      if (raw) {
        const parsed: StoredCartEntry[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCartCount(
            parsed.reduce((acc, item) => acc + Number(item.quantity || 0), 0)
          );
        }
      }
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const codeParam = params.get('track')?.trim();
        if (codeParam) setTrackingCode(codeParam);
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
      setSelectedImageIndex(0);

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
          setSameCategoryProducts([]);
        } else {
          setProduct(matched);
          const groupValues = getCategoryGroupValues(matched.category);
          const exactMatches = allProducts.filter(
            (item) =>
              String(item.id) !== String(matched.id) &&
              item.category === matched.category
          );
          const groupMatches = allProducts.filter(
            (item) =>
              String(item.id) !== String(matched.id) &&
              item.category !== matched.category &&
              groupValues.includes(item.category)
          );
          setSameCategoryProducts([...exactMatches, ...groupMatches]);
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

    void loadDetails();
    return () => {
      active = false;
    };
  }, [productId, supabase]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    if (!q) {
      router.push('/#products-section');
      return;
    }
    router.push(`/?q=${encodeURIComponent(q)}#products-section`);
  };

  const appendToCartStorage = (targetProduct: ProductRecord, qty: number) => {
    triggerCartAnimation();
    const raw =
      localStorage.getItem(CART_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_CART_STORAGE_KEY);
    const currentCart: StoredCartEntry[] = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(currentCart) ? [...currentCart] : [];

    const existingIdx = list.findIndex(
      (entry) => String(entry.product?.id) === String(targetProduct.id)
    );
    if (existingIdx > -1) {
      list[existingIdx] = {
        ...list[existingIdx],
        quantity: Number(list[existingIdx].quantity || 0) + qty,
      };
    } else {
      list.push({ product: targetProduct, quantity: qty });
    }

    const serialized = JSON.stringify(list);
    localStorage.setItem(CART_STORAGE_KEY, serialized);
    localStorage.setItem(LEGACY_CART_STORAGE_KEY, serialized);
    setCartCount(
      list.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
    );
  };

  const handleAddToCart = () => {
    if (!product) return;
    try {
      appendToCartStorage(product, quantity);
      setAddedNotice(
        lang === 'ar'
          ? `تمت إضافة (${quantity}) من "${product.name}" إلى السلة بنجاح.`
          : `Added (${quantity}) of "${product.name}" to cart.`
      );
    } catch {
      setAddedNotice(
        lang === 'ar'
          ? 'تعذر حفظ المنتج في السلة، حاول مرة أخرى.'
          : 'Could not update cart, please try again.'
      );
    }
  };

  const handleQuickAddRelated = (
    e: React.MouseEvent<HTMLButtonElement>,
    item: ProductRecord
  ) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      appendToCartStorage(item, 1);
      setQuickAddedId(item.id);
      window.setTimeout(() => {
        setQuickAddedId((prev) => (prev === item.id ? null : prev));
      }, 1800);
    } catch {
      // تجاهل أخطاء التخزين المحلي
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
        setReviewFeedback(
          data.error ||
            (lang === 'ar' ? 'تعذر حفظ التقييم.' : 'Could not save review.')
        );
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
      setReviewFeedback(
        lang === 'ar'
          ? 'تم نشر تقييمك بنجاح، شكراً لمشاركتك!'
          : 'Your review has been published. Thank you!'
      );
    } catch {
      setReviewIsError(true);
      setReviewFeedback(
        lang === 'ar'
          ? 'حدث خطأ أثناء إرسال التقييم.'
          : 'Error while submitting review.'
      );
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

  const brandName = lang === 'ar' ? BRAND_NAME_AR : BRAND_NAME_EN;
  const currencyLabel = lang === 'ar' ? 'ج.م' : 'EGP';
  const hasTrackingCode = Boolean(trackingCode.trim());

  const renderHeader = (breadcrumb?: React.ReactNode) => (
    <header
      className={`sticky top-0 z-30 border-b shadow-xs transition-colors ${
        isDarkMode
          ? 'bg-[#111827] border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-[#111827]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
        <ElbatalStoreLogo
          lang={lang}
          isDarkMode={isDarkMode}
          size="md"
          showSubtitle={false}
        />

        <form
          onSubmit={handleSearchSubmit}
          className={`w-full lg:flex-1 lg:max-w-md flex rounded-xl overflow-hidden border focus-within:border-[#16a34a] focus-within:ring-2 focus-within:ring-[#16a34a]/20 ${
            isDarkMode
              ? 'bg-[#1e293b] border-slate-700'
              : 'bg-[#f8fafc] border-slate-300'
          }`}
        >
          <input
            type="search"
            value={headerSearch}
            onChange={(e) => setHeaderSearch(e.target.value)}
            placeholder={
              lang === 'ar'
                ? 'ابحث عن منتج أو قسم...'
                : 'Search products or categories...'
            }
            className={`w-full px-3.5 py-2 text-xs sm:text-sm focus:outline-none ${
              isDarkMode
                ? 'bg-[#1e293b] text-white placeholder:text-slate-400'
                : 'bg-white text-slate-900 placeholder:text-slate-400'
            }`}
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm shrink-0 transition cursor-pointer"
          >
            {lang === 'ar' ? 'بحث' : 'Search'}
          </button>
        </form>

        <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold shrink-0">
          <button
            type="button"
            onClick={toggleThemeMode}
            aria-label={
              lang === 'ar'
                ? 'تبديل الوضع النهاري والليلي'
                : 'Toggle light and dark theme'
            }
            className={`px-3 py-2 rounded-xl text-xs font-black border transition cursor-pointer ${
              isDarkMode
                ? 'bg-amber-400/15 border-amber-400/40 text-amber-300 hover:bg-amber-400/25'
                : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isDarkMode
              ? lang === 'ar'
                ? '☀️ نهاري'
                : '☀️ Light'
              : lang === 'ar'
              ? '🌙 ليلي'
              : '🌙 Dark'}
          </button>

          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={
              lang === 'ar' ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic'
            }
            className={`px-3 py-2 rounded-xl text-xs font-black border transition cursor-pointer ${
              isDarkMode
                ? 'bg-[#1e293b] border-slate-700 text-emerald-300 hover:bg-slate-700'
                : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
            }`}
          >
            {lang === 'ar' ? '🌐 English' : '🌐 عربي'}
          </button>

          <div className="inline-flex items-center gap-2">
            {hasTrackingCode && (
              <Link
                href={`/?track=${encodeURIComponent(trackingCode)}#tracking-section`}
                className={`px-3 py-2 rounded-xl text-xs font-black border transition ${
                  isDarkMode
                    ? 'bg-sky-500/15 border-sky-400/40 text-sky-300 hover:bg-sky-500/25'
                    : 'bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100'
                }`}
              >
                {lang === 'ar' ? 'تتبع الطلبات' : 'Track Orders'}
              </Link>
            )}

            <Link
              href="/#cart-section"
              aria-label={lang === 'ar' ? 'سلة المشتريات' : 'Shopping Cart'}
              className={`px-3.5 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-black text-xs transition shadow-xs inline-flex items-center gap-1.5 ${
                cartAnimating ? 'scale-110 ring-4 ring-[#ea580c]/40' : ''
              }`}
            >
              <span className={cartAnimating ? 'animate-bounce' : ''}>🛒</span>
              <span>
                {lang === 'ar' ? `السلة (${cartCount})` : `Cart (${cartCount})`}
              </span>
            </Link>
          </div>
        </nav>
      </div>

      {breadcrumb && (
        <div className="bg-[#2b2f36] text-white">
          <div className="max-w-7xl mx-auto px-4 py-2 text-xs flex flex-wrap items-center gap-2 text-slate-200 font-bold">
            {breadcrumb}
          </div>
        </div>
      )}
    </header>
  );

  if (loading) {
    return (
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className={`min-h-screen ${
          isDarkMode
            ? 'bg-[#0b1120] text-slate-100'
            : 'bg-[#f5f7fa] text-[#111827]'
        }`}
      >
        {renderHeader()}
        <ProductPageFallback />
      </div>
    );
  }

  if (notFoundError || !product) {
    return (
      <div
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className={`min-h-screen flex flex-col ${
          isDarkMode
            ? 'bg-[#0b1120] text-slate-100'
            : 'bg-[#f5f7fa] text-[#111827]'
        }`}
      >
        {renderHeader()}
        <div className="flex-1 flex items-center justify-center p-6">
          <div
            className={`max-w-md w-full rounded-2xl border p-8 text-center space-y-4 shadow-xs ${
              isDarkMode
                ? 'bg-[#111827] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <h1 className="text-xl font-black">
              {lang === 'ar' ? 'المنتج غير موجود' : 'Product Not Found'}
            </h1>
            <p
              className={`text-sm ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar'
                ? 'تعذر العثور على المنتج المطلوب أو ربما تم حذفه من المتجر.'
                : 'The requested product could not be found or was removed.'}
            </p>
            <Link
              href="/#products-section"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-sm transition"
            >
              {lang === 'ar' ? 'العودة إلى المنتجات' : 'Back to Products'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const galleryImages = getProductGalleryImages(product);
  const safeImageIdx =
    galleryImages.length > 0 ? selectedImageIndex % galleryImages.length : 0;
  const activeImageUrl = galleryImages[safeImageIdx] || null;
  const fullDescription = getProductDescriptionText(product, lang);

  const handlePrevImage = () => {
    if (galleryImages.length <= 1) return;
    setSelectedImageIndex(
      (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
    );
  };

  const handleNextImage = () => {
    if (galleryImages.length <= 1) return;
    setSelectedImageIndex((prev) => (prev + 1) % galleryImages.length);
  };

  const categoryTitle =
    product.category_label ||
    CATEGORY_LABELS_MAP[product.category] ||
    product.category;
  const warrantyText =
    product.warranty_period ||
    (lang === 'ar'
      ? 'ضمان 14 يوماً ضد عيوب الصناعة'
      : '14-day warranty against manufacturing defects');
  const returnText =
    product.return_policy ||
    (lang === 'ar'
      ? 'الاستبدال أو الاسترجاع خلال 7 أيام بالحالة الأصلية'
      : 'Exchange or return within 7 days in original condition');
  const isAvailable = product.in_stock !== false;

  const specRows: { label: string; value: string }[] = [
    { label: lang === 'ar' ? 'القسم' : 'Category', value: categoryTitle },
    { label: lang === 'ar' ? 'المتجر' : 'Store', value: brandName },
    {
      label: lang === 'ar' ? 'حالة التوفر' : 'Availability',
      value: isAvailable
        ? lang === 'ar'
          ? 'متوفر'
          : 'In Stock'
        : lang === 'ar'
        ? 'غير متوفر حالياً'
        : 'Out of Stock',
    },
    ...(product.model_name
      ? [
          {
            label: lang === 'ar' ? 'الموديل' : 'Model',
            value: product.model_name,
          },
        ]
      : []),
    ...(product.compatibility
      ? [
          {
            label: lang === 'ar' ? 'التوافق' : 'Compatibility',
            value: product.compatibility,
          },
        ]
      : []),
    ...(product.color
      ? [{ label: lang === 'ar' ? 'اللون' : 'Color', value: product.color }]
      : []),
    ...(product.specs && typeof product.specs === 'object'
      ? Object.entries(product.specs).map(([k, v]) => ({
          label: k,
          value: String(v),
        }))
      : []),
  ];

  const cardSurface = isDarkMode
    ? 'bg-[#111827] border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-[#111827]';

  const subSurface = isDarkMode
    ? 'bg-[#1e293b] border-slate-700 text-slate-200'
    : 'bg-[#f8fafc] border-slate-200 text-slate-800';

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className={`min-h-screen antialiased transition-colors duration-200 ${
        isDarkMode
          ? 'bg-[#0b1120] text-slate-100'
          : 'bg-[#f5f7fa] text-[#111827]'
      }`}
    >
      {renderHeader(
        <>
          <Link href="/" className="hover:text-[#4ade80]">
            {lang === 'ar' ? 'الرئيسية' : 'Home'}
          </Link>
          <span>/</span>
          <Link href="/#products-section" className="hover:text-[#4ade80]">
            {lang === 'ar' ? 'المنتجات' : 'Products'}
          </Link>
          <span>/</span>
          <span className="text-white">{categoryTitle}</span>
          <span>/</span>
          <span className="text-[#4ade80] truncate max-w-xs">
            {product.name}
          </span>
        </>
      )}

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-10">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div
            className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 shadow-xs ${cardSurface}`}
          >
            <div
              className={`aspect-square rounded-xl border overflow-hidden flex items-center justify-center relative ${subSurface}`}
            >
              {activeImageUrl ? (
                <img
                  src={activeImageUrl}
                  alt={product.name}
                  className="w-full h-full object-contain p-3"
                />
              ) : (
                <span className="text-xs font-bold text-slate-500">
                  {lang === 'ar'
                    ? 'صورة المنتج غير متوفرة'
                    : 'No image available'}
                </span>
              )}
              <span className="absolute top-3 right-3 px-3 py-1 rounded-lg bg-[#2b2f36] text-white text-xs font-black">
                {categoryTitle}
              </span>
              {galleryImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrevImage}
                    aria-label={lang === 'ar' ? 'الصورة السابقة' : 'Previous image'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white font-black text-sm flex items-center justify-center transition cursor-pointer"
                  >
                    {lang === 'ar' ? '→' : '←'}
                  </button>
                  <button
                    type="button"
                    onClick={handleNextImage}
                    aria-label={lang === 'ar' ? 'الصورة التالية' : 'Next image'}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white font-black text-sm flex items-center justify-center transition cursor-pointer"
                  >
                    {lang === 'ar' ? '←' : '→'}
                  </button>
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/75 text-white text-xs font-bold">
                    {safeImageIdx + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePrevImage}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-black transition cursor-pointer ${subSurface}`}
                >
                  {lang === 'ar' ? 'السابق' : 'Prev'}
                </button>
                <div className="flex items-center gap-2 overflow-x-auto">
                  {galleryImages.map((imgUrl, idx) => {
                    const isActiveThumb = idx === safeImageIdx;
                    return (
                      <button
                        key={`${imgUrl}-${idx}`}
                        type="button"
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`w-14 h-14 rounded-xl border-2 overflow-hidden shrink-0 flex items-center justify-center p-1 transition cursor-pointer ${
                          isActiveThumb
                            ? 'border-[#16a34a] ring-2 ring-[#16a34a]/25 bg-white'
                            : isDarkMode
                            ? 'border-slate-700 bg-[#0f172a] hover:border-slate-500'
                            : 'border-slate-200 bg-[#f8fafc] hover:border-slate-400'
                        }`}
                        aria-label={
                          lang === 'ar'
                            ? `عرض الصورة ${idx + 1}`
                            : `View image ${idx + 1}`
                        }
                      >
                        <img
                          src={imgUrl}
                          alt={`${product.name} - ${idx + 1}`}
                          className="w-full h-full object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleNextImage}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-black transition cursor-pointer ${subSurface}`}
                >
                  {lang === 'ar' ? 'التالي' : 'Next'}
                </button>
              </div>
            )}
          </div>

          <div
            className={`lg:col-span-4 rounded-2xl border p-6 space-y-4 shadow-xs ${cardSurface}`}
          >
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-extrabold text-[#16a34a]">
                {categoryTitle}
              </span>
              <h1 className="text-xl sm:text-2xl font-black leading-snug">
                {product.name}
              </h1>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-500 font-black">
                {avgRating
                  ? `★ ${avgRating}`
                  : lang === 'ar'
                  ? 'جديد'
                  : 'New'}
              </span>
              <a
                href="#reviews-section"
                className="hover:text-[#16a34a] underline"
              >
                {reviews.length > 0
                  ? `${reviews.length} ${lang === 'ar' ? 'مراجعة' : 'reviews'}`
                  : lang === 'ar'
                  ? 'لا توجد مراجعات بعد'
                  : 'No reviews yet'}
              </a>
            </div>

            <div
              className={`pt-2 border-t space-y-1 ${
                isDarkMode ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-black">
                  {Number(product.price || 0).toLocaleString()} {currencyLabel}
                </span>
                {product.compare_at_price &&
                  Number(product.compare_at_price) >
                    Number(product.price || 0) && (
                    <span className="text-sm line-through text-slate-500">
                      {Number(product.compare_at_price).toLocaleString()}{' '}
                      {currencyLabel}
                    </span>
                  )}
              </div>
              <p
                className={`text-xs font-bold ${
                  isAvailable ? 'text-[#16a34a]' : 'text-rose-500'
                }`}
              >
                {isAvailable
                  ? lang === 'ar'
                    ? 'متوفر للطلب الآن'
                    : 'Available to order'
                  : lang === 'ar'
                  ? 'غير متوفر حالياً'
                  : 'Currently unavailable'}
              </p>
            </div>

            {fullDescription && (
              <p
                className={`text-xs sm:text-sm leading-relaxed pt-1 ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                {fullDescription}
              </p>
            )}

            <div
              className={`rounded-xl border p-4 space-y-2 text-xs ${subSurface}`}
            >
              <p className="text-[#16a34a] font-bold">
                {lang === 'ar' ? 'الضمان:' : 'Warranty:'}{' '}
                <span className="font-medium">{warrantyText}</span>
              </p>
              <p className="font-bold">
                {lang === 'ar' ? 'سياسة الاسترجاع:' : 'Return Policy:'}{' '}
                <span className="font-medium">{returnText}</span>
              </p>
              <p className="text-[#0284c7] font-bold">
                {lang === 'ar' ? 'التوصيل:' : 'Delivery:'}{' '}
                <span className="font-medium">
                  {lang === 'ar'
                    ? 'توصيل سريع أو الاستلام من الفرع'
                    : 'Fast delivery or branch pickup'}
                </span>
              </p>
            </div>
          </div>

          <aside
            className={`lg:col-span-3 rounded-2xl border p-6 space-y-5 shadow-xs ${cardSurface}`}
          >
            <div
              className={`space-y-1 border-b pb-4 ${
                isDarkMode ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <p className="text-xs text-slate-500 font-bold">
                {lang === 'ar' ? 'الموزع المعتمد' : 'Authorized Seller'}
              </p>
              <p className="text-sm font-black text-[#16a34a]">{brandName}</p>
              <p className="text-xs font-bold">
                {lang === 'ar'
                  ? 'فحص وضمان قبل التسليم'
                  : 'Inspected & guaranteed before delivery'}
              </p>
            </div>

            <div className="space-y-2 text-xs font-medium">
              <div className={`p-2.5 rounded-xl border ${subSurface}`}>
                ✓ {returnText}
              </div>
              <div className={`p-2.5 rounded-xl border ${subSurface}`}>
                ✓ {warrantyText}
              </div>
              <div className={`p-2.5 rounded-xl border ${subSurface}`}>
                ✓{' '}
                {lang === 'ar'
                  ? 'دعم فني وتواصل عبر 01070022015'
                  : 'Support & inquiries via 01070022015'}
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">
                  {lang === 'ar' ? 'الكمية:' : 'Quantity:'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className={`w-8 h-8 rounded-lg border font-black cursor-pointer ${subSurface}`}
                  >
                    -
                  </button>
                  <span className="w-7 text-center text-sm font-black">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className={`w-8 h-8 rounded-lg border font-black cursor-pointer ${subSurface}`}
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
                {lang === 'ar' ? 'أضف إلى السلة' : 'Add to Cart'}
              </button>

              <Link
                href="/#cart-section"
                className="block w-full text-center py-2.5 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-xs font-black text-white transition"
              >
                {lang === 'ar'
                  ? 'الانتقال إلى السلة وإتمام الطلب'
                  : 'Go to Cart & Checkout'}
              </Link>

              {addedNotice && (
                <p className="text-xs font-bold text-[#16a34a] pt-1">
                  {addedNotice}
                </p>
              )}
            </div>
          </aside>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div
            className={`rounded-2xl border p-6 space-y-3 shadow-xs ${cardSurface}`}
          >
            <h2 className="text-lg font-black">
              {lang === 'ar' ? 'وصف المنتج' : 'Product Description'}
            </h2>
            <p
              className={`text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                isDarkMode ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {fullDescription ||
                (lang === 'ar'
                  ? 'لا يوجد وصف إضافي مسجل لهذا المنتج حالياً.'
                  : 'No additional description available for this product.')}
            </p>
          </div>

          <div
            className={`rounded-2xl border p-6 space-y-3 shadow-xs ${cardSurface}`}
          >
            <h2 className="text-lg font-black">
              {lang === 'ar' ? 'المواصفات' : 'Specifications'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className={`p-3 rounded-xl border ${subSurface}`}
                >
                  <span className="block text-xs text-slate-500 font-bold">
                    {row.label}
                  </span>
                  <span className="text-xs sm:text-sm font-black">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {galleryImages.length > 0 && (
          <section
            aria-label={
              lang === 'ar' ? 'معرض صور المنتج الكامل' : 'Full Product Gallery'
            }
            className={`rounded-2xl border p-6 space-y-5 shadow-xs ${cardSurface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-black">
                {lang === 'ar' ? 'صور المنتج' : 'Product Images'}
              </h2>
              <span className="text-xs font-bold text-[#16a34a]">
                {galleryImages.length}{' '}
                {lang === 'ar' ? 'صور' : 'images'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {galleryImages.map((imgUrl, idx) => (
                <div
                  key={`full-gallery-${imgUrl}-${idx}`}
                  className={`rounded-xl border overflow-hidden p-3 flex items-center justify-center ${subSurface}`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} - ${idx + 1}`}
                    className="w-full h-auto max-h-[600px] object-contain"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        <section
          id="reviews-section"
          className={`rounded-2xl border p-6 sm:p-8 space-y-6 shadow-xs ${cardSurface}`}
        >
          <h2 className="text-xl font-black">
            {lang === 'ar'
              ? 'تقييمات ومراجعات العملاء'
              : 'Customer Reviews & Ratings'}
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div
              className={`lg:col-span-4 rounded-xl border p-5 space-y-4 ${subSurface}`}
            >
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-black text-amber-500">
                  {avgRating ?? '—'}
                </span>
                <div className="text-xs text-slate-500">
                  <p className="font-bold">
                    {lang === 'ar' ? 'من 5 نجوم' : 'out of 5 stars'}
                  </p>
                  <p>
                    {lang === 'ar'
                      ? `بناءً على ${reviews.length} مراجعة`
                      : `Based on ${reviews.length} reviews`}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {ratingBreakdown.map((item) => (
                  <div
                    key={item.star}
                    className="flex items-center gap-2 text-xs font-bold"
                  >
                    <span className="w-10 text-amber-500">{item.star} ★</span>
                    <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className="h-full bg-amber-500"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                    <span className="w-10 text-left text-slate-500">
                      {item.pct}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <form
                onSubmit={handleReviewSubmit}
                className={`rounded-xl border p-4 space-y-3 ${subSurface}`}
              >
                <p className="text-xs sm:text-sm font-black">
                  {lang === 'ar' ? 'أضف تقييمك' : 'Write a Review'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسمك' : 'Your name'}
                    className={`px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-[#16a34a] ${
                      isDarkMode
                        ? 'bg-[#0f172a] border-slate-700 text-white placeholder:text-slate-400'
                        : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className={`px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-[#16a34a] ${
                      isDarkMode
                        ? 'bg-[#0f172a] border-slate-700 text-white'
                        : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  >
                    <option value={5}>
                      {lang === 'ar'
                        ? '5 نجوم — ممتاز'
                        : '5 Stars — Excellent'}
                    </option>
                    <option value={4}>
                      {lang === 'ar'
                        ? '4 نجوم — جيد جداً'
                        : '4 Stars — Very Good'}
                    </option>
                    <option value={3}>
                      {lang === 'ar' ? '3 نجوم — جيد' : '3 Stars — Good'}
                    </option>
                    <option value={2}>
                      {lang === 'ar' ? '2 نجوم — مقبول' : '2 Stars — Fair'}
                    </option>
                    <option value={1}>
                      {lang === 'ar' ? 'نجمة واحدة — ضعيف' : '1 Star — Poor'}
                    </option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'اكتب تجربتك مع المنتج...'
                      : 'Share your experience...'
                  }
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#0f172a] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 text-white font-black text-xs transition cursor-pointer"
                >
                  {reviewSubmitting
                    ? lang === 'ar'
                      ? 'جاري الإرسال...'
                      : 'Submitting...'
                    : lang === 'ar'
                    ? 'إرسال التقييم'
                    : 'Submit Review'}
                </button>
                {reviewFeedback && (
                  <p
                    className={`text-xs font-bold ${
                      reviewIsError ? 'text-rose-500' : 'text-[#16a34a]'
                    }`}
                  >
                    {reviewFeedback}
                  </p>
                )}
              </form>

              {reviews.length === 0 ? (
                <div
                  className={`rounded-xl border p-6 text-center text-xs ${subSurface}`}
                >
                  {lang === 'ar'
                    ? 'لا توجد مراجعات لهذا المنتج حتى الآن. كن أول من يقيّمه.'
                    : 'No reviews yet. Be the first to review this product.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className={`p-4 rounded-xl border space-y-1.5 ${subSurface}`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{rev.reviewer_name}</span>
                        <span className="text-amber-500">
                          {'★'.repeat(
                            Math.max(1, Math.min(5, Number(rev.rating) || 5))
                          )}{' '}
                          ({rev.rating}/5)
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          aria-label={lang === 'ar' ? 'أقسام المتجر' : 'Store Categories'}
          className={`rounded-2xl border p-4 sm:p-5 shadow-xs ${cardSurface}`}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 items-start justify-items-center">
            {CIRCLE_CATEGORIES.map((group) => (
              <div
                key={`pdp-circle-${group.id}`}
                className="group relative w-full flex flex-col items-center gap-2.5 text-center focus-within:z-20 hover:z-20"
              >
                <Link
                  href={`/?cat=${encodeURIComponent(group.filterValue)}#products-section`}
                  className="w-full flex flex-col items-center gap-2.5 text-center focus:outline-none"
                >
                  <div
                    className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 p-0.5 transition-all duration-200 shadow-xs ${
                      isDarkMode
                        ? 'border-slate-700 group-hover:border-[#16a34a] bg-[#1e293b]'
                        : 'border-slate-200 group-hover:border-[#16a34a] bg-slate-50'
                    }`}
                  >
                    <img
                      src={group.circleImage}
                      alt={lang === 'ar' ? group.label : group.labelEn}
                      className="w-full h-full object-cover rounded-full group-hover:scale-105 transition duration-300"
                    />
                  </div>
                  <span className="text-xs sm:text-sm font-black leading-tight group-hover:text-[#16a34a] transition">
                    {lang === 'ar' ? group.label : group.labelEn}
                  </span>
                </Link>

                <div
                  className={`hidden group-hover:block group-focus-within:block absolute top-full mt-2 w-44 rounded-xl border p-1.5 shadow-lg z-30 ${
                    lang === 'ar' ? 'text-right' : 'text-left'
                  } ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                >
                  <Link
                    href={`/?cat=${encodeURIComponent(group.filterValue)}#products-section`}
                    className="block px-3 py-1.5 rounded-lg text-xs font-black text-[#16a34a] hover:bg-emerald-500/10 transition"
                  >
                    {lang === 'ar'
                      ? `كل ${group.label}`
                      : `All ${group.labelEn}`}
                  </Link>
                  <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
                  <div className="space-y-0.5">
                    {group.subCategories.map((sub) => (
                      <Link
                        key={sub.value}
                        href={`/?cat=${encodeURIComponent(sub.value)}#products-section`}
                        className={`block px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                          isDarkMode
                            ? 'hover:bg-slate-700 text-slate-200'
                            : 'hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        {lang === 'ar' ? sub.label : sub.labelEn}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {sameCategoryProducts.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-black">
                {lang === 'ar'
                  ? `منتجات أخرى في قسم: ${categoryTitle}`
                  : `More in ${categoryTitle}`}
              </h2>
              <Link
                href={`/?cat=${encodeURIComponent(product.category)}#products-section`}
                className="text-xs sm:text-sm font-black text-[#16a34a] hover:underline"
              >
                {lang === 'ar' ? 'عرض الكل' : 'View All'}
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sameCategoryProducts.map((item) => {
                const itemAvailable = item.in_stock !== false;
                const wasQuickAdded = quickAddedId === item.id;
                const itemImgs = getProductGalleryImages(item);

                return (
                  <div
                    key={item.id}
                    className={`rounded-2xl border hover:border-[#16a34a] overflow-hidden transition flex flex-col justify-between shadow-xs ${cardSurface}`}
                  >
                    <Link
                      href={`/products/${item.id}`}
                      className="flex-1 flex flex-col"
                    >
                      <div
                        className={`h-48 border-b overflow-hidden flex items-center justify-center p-3 ${subSurface}`}
                      >
                        {itemImgs[0] ? (
                          <img
                            src={itemImgs[0]}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-xs text-slate-500">
                            {lang === 'ar' ? 'لا توجد صورة' : 'No image'}
                          </span>
                        )}
                      </div>
                      <div className="p-4 space-y-1.5">
                        <h3 className="text-sm font-black line-clamp-2">
                          {item.name}
                        </h3>
                        <p className="text-base font-black text-[#16a34a]">
                          {Number(item.price || 0).toLocaleString()}{' '}
                          {currencyLabel}
                        </p>
                      </div>
                    </Link>

                    <div
                      className={`px-4 pb-4 pt-2 flex items-center gap-2 border-t ${
                        isDarkMode ? 'border-slate-800' : 'border-slate-100'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={!itemAvailable}
                        onClick={(e) => handleQuickAddRelated(e, item)}
                        className="flex-1 py-2 px-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-50 text-white font-black text-xs transition cursor-pointer"
                      >
                        {wasQuickAdded
                          ? lang === 'ar'
                            ? '✓ تمت الإضافة'
                            : '✓ Added'
                          : lang === 'ar'
                          ? 'أضف إلى السلة'
                          : 'Add to Cart'}
                      </button>
                      <Link
                        href={`/products/${item.id}`}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition ${subSurface}`}
                      >
                        {lang === 'ar' ? 'التفاصيل' : 'Details'}
                      </Link>
                    </div>
                  </div>
                );
              })}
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
