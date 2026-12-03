'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

type UiLang = 'ar' | 'en';

const BUCKET_NAME = 'product-images';
const THEME_STORAGE_KEY = 'elbatal_phone_theme_mode_v1';
const ALT_THEME_STORAGE_KEY = 'elbatal_store_theme_mode_v1';
const LANG_STORAGE_KEY = 'elbatal_store_lang_v1';
const CUSTOM_PROMOS_STORAGE_KEY = 'elbatal_phone_custom_promos_v1';
const ADS_SYNC_STORAGE_KEY = 'elbatal_store_ads_v1';
const BRAND_NAME_AR = 'البطل ستور';
const BRAND_NAME_EN = 'ELBATAL STORE';

const ORDER_STAGES = [
  'قيد المراجعة',
  'قيد التنفيذ / الصيانة',
  'في مرحلة التوصيل',
  'تم الاستلام',
] as const;

interface CategoryOption {
  value: string;
  label: string;
  group: string;
}

const PRODUCT_CATEGORIES: CategoryOption[] = [
  // الهواتف الذكية
  {
    value: 'phones_new',
    label: 'هواتف ذكية — جديدة',
    group: 'الهواتف الذكية',
  },
  {
    value: 'phones_used',
    label: 'هواتف ذكية — مستعملة',
    group: 'الهواتف الذكية',
  },
  {
    value: 'phones',
    label: 'هواتف ذكية — عامة',
    group: 'الهواتف الذكية',
  },

  // الإكسسوارات
  {
    value: 'accessories_cases',
    label: 'إكسسوارات — جرابات',
    group: 'الإكسسوارات',
  },
  {
    value: 'accessories_screens',
    label: 'إكسسوارات — إسكرينات',
    group: 'الإكسسوارات',
  },
  {
    value: 'accessories',
    label: 'إكسسوارات — عامة',
    group: 'الإكسسوارات',
  },

  // الشواحن والوصلات
  {
    value: 'chargers_cables_type_c',
    label: 'شواحن ووصلات — تايب سي (Type-C)',
    group: 'الشواحن والوصلات',
  },
  {
    value: 'chargers_cables_iphone',
    label: 'شواحن ووصلات — آيفون (Lightning / MagSafe)',
    group: 'الشواحن والوصلات',
  },
  {
    value: 'chargers_cables_micro',
    label: 'شواحن ووصلات — مايكرو (Micro USB)',
    group: 'الشواحن والوصلات',
  },
  {
    value: 'cables',
    label: 'كابلات (Cables)',
    group: 'الشواحن والوصلات',
  },

  // شواحن السيارات
  {
    value: 'car_chargers',
    label: 'شواحن السيارات (Car Chargers)',
    group: 'شواحن السيارات',
  },

  // الصوتيات
  {
    value: 'audio_handsfree',
    label: 'صوتيات — هاند فري (Hands-Free)',
    group: 'الصوتيات',
  },
  {
    value: 'audio_airpods',
    label: 'صوتيات — إيربودز (AirPods)',
    group: 'الصوتيات',
  },
  {
    value: 'audio_speakers',
    label: 'صوتيات — صب / سماعات (Speakers)',
    group: 'الصوتيات',
  },

  // باور بنك
  {
    value: 'power_banks',
    label: 'باور بنك (Power Banks)',
    group: 'باور بنك',
  },

  // الساعات الذكية
  {
    value: 'smart_watches',
    label: 'الساعات الذكية (Smart Watches)',
    group: 'الساعات الذكية',
  },

  // الأدوات المنزلية
  {
    value: 'home_large',
    label: 'أدوات منزلية — أجهزة منزلية كبيرة',
    group: 'الأدوات المنزلية',
  },
  {
    value: 'home_small',
    label: 'أدوات منزلية — أجهزة منزلية صغيرة',
    group: 'الأدوات المنزلية',
  },
  {
    value: 'home_kitchen',
    label: 'أدوات منزلية — أجهزة مطبخ',
    group: 'الأدوات المنزلية',
  },
  {
    value: 'home_cooling',
    label: 'أدوات منزلية — مراوح ومبردات',
    group: 'الأدوات المنزلية',
  },

  // الكمبيوتر واللاب توب
  {
    value: 'laptops',
    label: 'كمبيوتر ولاب توب — لاب توب',
    group: 'الكمبيوتر واللاب توب',
  },
  {
    value: 'mouse_keyboard',
    label: 'كمبيوتر ولاب توب — ماوس وكيبورد',
    group: 'الكمبيوتر واللاب توب',
  },
  {
    value: 'laptop_bags',
    label: 'كمبيوتر ولاب توب — شنط',
    group: 'الكمبيوتر واللاب توب',
  },
  {
    value: 'external_hdd',
    label: 'كمبيوتر ولاب توب — هارد خارجي',
    group: 'الكمبيوتر واللاب توب',
  },
  {
    value: 'monitors',
    label: 'كمبيوتر ولاب توب — شاشات',
    group: 'الكمبيوتر واللاب توب',
  },
  {
    value: 'routers',
    label: 'كمبيوتر ولاب توب — راوتر',
    group: 'الكمبيوتر واللاب توب',
  },
  {
    value: 'printers',
    label: 'كمبيوتر ولاب توب — طابعات',
    group: 'الكمبيوتر واللاب توب',
  },
  {
    value: 'cctv_cameras',
    label: 'كمبيوتر ولاب توب — كاميرات مراقبة',
    group: 'الكمبيوتر واللاب توب',
  },

  // الألعاب والإكسسوارات
  {
    value: 'playstation',
    label: 'ألعاب وإكسسوارات — بلايستيشن',
    group: 'الألعاب والإكسسوارات',
  },
  {
    value: 'game_controllers',
    label: 'ألعاب وإكسسوارات — أذرع التحكم',
    group: 'الألعاب والإكسسوارات',
  },
  {
    value: 'game_discs',
    label: 'ألعاب وإكسسوارات — أسطوانات اللعب',
    group: 'الألعاب والإكسسوارات',
  },
  {
    value: 'gaming_accessories',
    label: 'ألعاب وإكسسوارات — إكسسوار الألعاب',
    group: 'الألعاب والإكسسوارات',
  },
];

const WARRANTY_PRESETS = [
  'ضمان 14 يوماً ضد عيوب الصناعة',
  'ضمان شهر كامل من البطل ستور',
  'ضمان 6 أشهر على الجهاز',
  'ضمان وكيل / سنة كاملة',
  'فحص وتجربة فورية بالمحل',
];

const RETURN_POLICY_PRESETS = [
  'الاستبدال أو الاسترجاع خلال 7 أيام بالحالة الأصلية والعلبة',
  'الاستبدال خلال 14 يوماً في حال وجود عيب فني مثبت',
  'الاسترجاع أو الاستبدال خلال 48 ساعة للمنتجات المفتوحة بشرط سلامة الملحقات',
  'يخضع للفحص الفني قبل الاستلام ولا يُرد بعد الاستخدام الجائر',
];

const GROUPED_CATEGORIES = PRODUCT_CATEGORIES.reduce<
  Record<string, CategoryOption[]>
>((acc, item) => {
  if (!acc[item.group]) {
    acc[item.group] = [];
  }
  acc[item.group].push(item);
  return acc;
}, {});

interface OrderItemDetail {
  id?: number | string;
  product_id?: number | string;
  name?: string;
  product_name?: string;
  price?: number | string;
  quantity?: number | string;
}

interface RepairRequest {
  id: number | string;
  tracking_code: string;
  device_model: string;
  issue_description?: string | null;
  problem_description?: string | null;
  customer_phone?: string | null;
  phone?: string | null;
  customer_name?: string | null;
  client_name?: string | null;
  name?: string | null;
  status?: string;
  created_at?: string;
}

interface OrderRecord {
  id: number | string;
  tracking_code: string;
  total_amount?: number | string | null;
  total?: number | string | null;
  customer_phone?: string | null;
  phone?: string | null;
  customer_name?: string | null;
  client_name?: string | null;
  name?: string | null;
  customer_address?: string | null;
  notes?: string | null;
  status?: string;
  items?: OrderItemDetail[] | string | unknown;
  created_at?: string;
}

interface ProductRecord {
  id: number | string;
  name: string;
  price: number | string;
  category?: string;
  category_label?: string;
  warranty_period?: string;
  return_policy?: string;
  description?: string;
  image_url?: string | null;
  images?: string[] | null;
  specs?: Record<string, string> | string[] | null;
  stock?: number | string | null;
  created_at?: string;
}

interface ReviewRecord {
  id: number | string;
  product_id: number | string;
  reviewer_name: string;
  rating: number;
  comment: string;
  created_at?: string;
  products?: {
    name?: string;
  } | null;
}

interface AdminPromoSlide {
  id: string;
  badge: string;
  title: string;
  desc: string;
  cta: string;
  targetId: string;
  imageUrl?: string | null;
  image_url?: string | null;
  tag?: string;
  isCustom?: boolean;
  active?: boolean;
}

function parseOrderItems(items: OrderRecord['items']): OrderItemDetail[] {
  if (Array.isArray(items)) return items;
  if (typeof items === 'string' && items.trim()) {
    try {
      const parsed = JSON.parse(items);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function getOrderTotalAmount(order: OrderRecord): number {
  const raw = order.total_amount ?? order.total ?? 0;
  return Number(raw) || 0;
}

function getCustomerName(
  record: {
    customer_name?: string | null;
    client_name?: string | null;
    name?: string | null;
  },
  fallback = 'غير محدد'
): string {
  const val =
    record.customer_name?.trim() ||
    record.client_name?.trim() ||
    record.name?.trim();
  return val && val.length > 0 ? val : fallback;
}

function getCustomerPhone(record: {
  customer_phone?: string | null;
  phone?: string | null;
}): string {
  const val = record.customer_phone?.trim() || record.phone?.trim();
  return val && val.length > 0 ? val : 'غير مسجل';
}

function getRepairIssue(record: RepairRequest): string {
  return (
    record.issue_description?.trim() ||
    record.problem_description?.trim() ||
    'غير محدد'
  );
}

function formatDateArabic(dateStr?: string) {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleString('ar-EG', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function sanitizePhoneDigits(phone?: string | null) {
  if (!phone) return '';
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('01') && digits.length === 11) {
    return `2${digits}`;
  }
  return digits;
}

export default function AdminPage() {
  const supabase = useMemo(() => createClient(), []);
  const pdfSectionRef = useRef<HTMLDivElement | null>(null);

  const [isDarkMode, setIsDarkMode] = useState(true);
  const [lang, setLang] = useState<UiLang>('ar');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  // إضافة / تعديل منتج + دعم حتى 4 صور
  const [editingProductId, setEditingProductId] = useState<
    number | string | null
  >(null);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stockInput, setStockInput] = useState('10');
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0].value);
  const [warrantyPeriod, setWarrantyPeriod] = useState<string>(
    WARRANTY_PRESETS[0]
  );
  const [returnPolicy, setReturnPolicy] = useState<string>(
    RETURN_POLICY_PRESETS[0]
  );
  const [description, setDescription] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>(['', '', '', '']);
  const [imageFiles, setImageFiles] = useState<(File | null)[]>([
    null,
    null,
    null,
    null,
  ]);
  const [uploadingSlotIndex, setUploadingSlotIndex] = useState<number | null>(
    null
  );
  const [fileInputKey, setFileInputKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showAddProductForm, setShowAddProductForm] = useState(true);

  // إدارة صور وعروض الإعلانات المتحركة من الأدمن
  const [adminPromos, setAdminPromos] = useState<AdminPromoSlide[]>([]);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoBadge, setPromoBadge] = useState(`عرض حصري • ${BRAND_NAME_AR}`);
  const [promoDesc, setPromoDesc] = useState('');
  const [promoImageUrl, setPromoImageUrl] = useState('');
  const [promoFile, setPromoFile] = useState<File | null>(null);
  const [promoFileKey, setPromoFileKey] = useState(0);
  const [promoSaving, setPromoSaving] = useState(false);

  // فترة تقرير PDF
  const [reportFromDate, setReportFromDate] = useState('');
  const [reportToDate, setReportToDate] = useState('');

  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const [repairsTableName, setRepairsTableName] = useState<
    'repairs' | 'repair_requests'
  >('repairs');
  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // تعديل الصنف والرصيد للمنتجات
  const [draftStocks, setDraftStocks] = useState<Record<string, string>>({});
  const [draftCategories, setDraftCategories] = useState<Record<string, string>>(
    {}
  );
  const [savingProductId, setSavingProductId] = useState<string | null>(null);

  // تفاصيل الطلب أو الصيانة وإتمام العملية
  const [selectedOrderId, setSelectedOrderId] = useState<
    number | string | null
  >(null);
  const [selectedRepairId, setSelectedRepairId] = useState<
    number | string | null
  >(null);

  // فلاتر وبحث للتقارير والمنتجات والطلبات والصيانة
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [repairSearch, setRepairSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');

  useEffect(() => {
    try {
      const savedTheme =
        localStorage.getItem(ALT_THEME_STORAGE_KEY) ||
        localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'light') {
        setIsDarkMode(false);
      } else if (savedTheme === 'dark') {
        setIsDarkMode(true);
      }

      const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === 'en' || savedLang === 'ar') {
        setLang(savedLang);
      }

      const syncedAdsRaw = localStorage.getItem(ADS_SYNC_STORAGE_KEY);
      const customPromosRaw = localStorage.getItem(CUSTOM_PROMOS_STORAGE_KEY);

      let initialPromos: AdminPromoSlide[] = [];
      if (syncedAdsRaw) {
        const parsedSynced = JSON.parse(syncedAdsRaw);
        if (Array.isArray(parsedSynced)) {
          initialPromos = parsedSynced;
        }
      }
      if (initialPromos.length === 0 && customPromosRaw) {
        const parsedCustom = JSON.parse(customPromosRaw);
        if (Array.isArray(parsedCustom)) {
          initialPromos = parsedCustom;
        }
      }
      setAdminPromos(initialPromos);
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, []);

  const toggleThemeMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      try {
        const modeVal = next ? 'dark' : 'light';
        localStorage.setItem(THEME_STORAGE_KEY, modeVal);
        localStorage.setItem(ALT_THEME_STORAGE_KEY, modeVal);
      } catch {
        // تجاهل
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
        // تجاهل
      }
      return next;
    });
  };

  const persistPromosEverywhere = (list: AdminPromoSlide[]) => {
    setAdminPromos(list);
    try {
      localStorage.setItem(ADS_SYNC_STORAGE_KEY, JSON.stringify(list));
      localStorage.setItem(CUSTOM_PROMOS_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // تجاهل
    }
  };

  const syncProductDrafts = (list: ProductRecord[]) => {
    const nextStocks: Record<string, string> = {};
    const nextCats: Record<string, string> = {};
    for (const p of list) {
      const key = String(p.id);
      nextStocks[key] =
        p.stock !== null && p.stock !== undefined && p.stock !== ''
          ? String(p.stock)
          : '0';
      nextCats[key] = p.category || PRODUCT_CATEGORIES[0].value;
    }
    setDraftStocks(nextStocks);
    setDraftCategories(nextCats);
  };

  const loadAdminData = useCallback(async () => {
    let activeRepairsTable: 'repairs' | 'repair_requests' = 'repairs';

    let repairsRes = await supabase
      .from('repairs')
      .select('*')
      .order('created_at', { ascending: false });

    if (repairsRes.error) {
      repairsRes = await supabase.from('repairs').select('*');
    }

    if (
      repairsRes.error ||
      !Array.isArray(repairsRes.data) ||
      repairsRes.data.length === 0
    ) {
      const altRes = await supabase
        .from('repair_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (
        !altRes.error &&
        Array.isArray(altRes.data) &&
        altRes.data.length > 0
      ) {
        repairsRes = altRes;
        activeRepairsTable = 'repair_requests';
      } else if (repairsRes.error && !altRes.error) {
        repairsRes = altRes;
        activeRepairsTable = 'repair_requests';
      }
    }

    setRepairsTableName(activeRepairsTable);

    const [
      { data: repairsData, error: repairsError },
      { data: ordersData, error: ordersError },
      { data: productsData, error: productsError },
      { data: reviewsData, error: reviewsError },
      apiAdsRes,
    ] = await Promise.all([
      Promise.resolve(repairsRes),
      supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('reviews')
        .select('*, products(name)')
        .order('created_at', { ascending: false }),
      fetch('/api/ads', { cache: 'no-store' }).catch(() => null),
    ]);

    if (!repairsError && Array.isArray(repairsData)) {
      setRepairs(repairsData);
    }
    if (!ordersError && Array.isArray(ordersData)) {
      setOrders(ordersData);
    }
    if (!productsError && Array.isArray(productsData)) {
      setProducts(productsData);
      syncProductDrafts(productsData);
    }
    if (!reviewsError && Array.isArray(reviewsData)) {
      setReviews(reviewsData);
    }

    if (apiAdsRes && apiAdsRes.ok) {
      const adsJson = await apiAdsRes.json().catch(() => ({}));
      const serverAds = Array.isArray(adsJson)
        ? adsJson
        : Array.isArray(adsJson?.ads)
        ? adsJson.ads
        : Array.isArray(adsJson?.data)
        ? adsJson.data
        : [];
      if (serverAds.length > 0) {
        const normalized: AdminPromoSlide[] = serverAds.map(
          (a: Record<string, unknown>, idx: number) => ({
            id: String(a.id ?? `server-ad-${idx}`),
            badge: String(a.badge ?? `عرض حصري • ${BRAND_NAME_AR}`),
            title: String(a.title ?? ''),
            desc: String(a.desc ?? a.description ?? ''),
            cta: String(a.cta ?? 'تصفح العروض'),
            targetId: String(a.targetId ?? 'products-section'),
            imageUrl:
              (a.imageUrl as string | undefined) ||
              (a.image_url as string | undefined) ||
              null,
            image_url:
              (a.image_url as string | undefined) ||
              (a.imageUrl as string | undefined) ||
              null,
            tag: String(a.tag ?? 'إعلان الأدمن'),
            isCustom: true,
            active: a.active !== false,
          })
        );
        persistPromosEverywhere(normalized);
      }
    }
  }, [supabase]);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        if (data.user?.email) {
          setUserEmail(data.user.email);
          void loadAdminData();
        }
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, [supabase, loadAdminData]);

  const uploadImageToBucket = useCallback(
    async (file: File): Promise<string> => {
      const rawExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const safeExt = rawExt.replace(/[^a-z0-9]/g, '') || 'jpg';
      const filePath = `products/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${safeExt}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(
          uploadError.message || 'فشل رفع الصورة إلى حاوية product-images'
        );
      }

      const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
      return data.publicUrl;
    },
    [supabase]
  );

  const handleMultiFileChange = async (
    slotIndex: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFile = e.target.files?.[0] ?? null;
    if (!selectedFile) {
      setImageFiles((prev) => {
        const next = [...prev];
        next[slotIndex] = null;
        return next;
      });
      return;
    }

    if (!selectedFile.type.startsWith('image/')) {
      setIsError(true);
      setMessage('يرجى اختيار ملف صورة صالح (JPG, PNG, WEBP...)');
      setFileInputKey((k) => k + 1);
      return;
    }

    setIsError(false);
    setMessage('');
    setUploadingSlotIndex(slotIndex);

    try {
      const uploadedUrl = await uploadImageToBucket(selectedFile);
      setImageUrls((prev) => {
        const next = [...prev];
        next[slotIndex] = uploadedUrl;
        return next;
      });
      setImageFiles((prev) => {
        const next = [...prev];
        next[slotIndex] = null;
        return next;
      });
      setMessage(`تم رفع الصورة ${slotIndex + 1} بنجاح.`);
    } catch {
      // الاحتفاظ بالملف لرفعه تلقائياً عند حفظ المنتج إذا لم يكتمل الرفع الفوري
      setImageFiles((prev) => {
        const next = [...prev];
        next[slotIndex] = selectedFile;
        return next;
      });
    } finally {
      setUploadingSlotIndex(null);
      e.target.value = '';
    }
  };

  const handlePromoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setIsError(true);
      setMessage('يرجى اختيار صورة إعلان صالحة.');
      setPromoFile(null);
      setPromoFileKey((k) => k + 1);
      return;
    }
    setIsError(false);
    setMessage('');
    setPromoFile(file);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsError(false);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setIsError(true);
      setMessage(error.message || 'تعذر تسجيل الدخول');
      return;
    }

    setUserEmail(data.user?.email ?? null);
    await loadAdminData();
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUserEmail(null);
    setRepairs([]);
    setOrders([]);
    setProducts([]);
    setReviews([]);
    setSelectedOrderId(null);
    setSelectedRepairId(null);
    setMessage('');
    setIsError(false);
  };

  const handleAddAdminPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsError(false);

    if (!promoTitle.trim()) {
      setIsError(true);
      setMessage('يرجى كتابة عنوان الإعلان أو العرض.');
      return;
    }

    setPromoSaving(true);
    try {
      let resolvedImage: string | null = promoImageUrl.trim() || null;

      if (promoFile) {
        try {
          resolvedImage = await uploadImageToBucket(promoFile);
        } catch {
          resolvedImage = await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(promoFile);
          });
        }
      }

      const newSlide: AdminPromoSlide = {
        id: `admin-promo-${Date.now()}`,
        badge: promoBadge.trim() || `عرض حصري • ${BRAND_NAME_AR}`,
        title: promoTitle.trim(),
        desc:
          promoDesc.trim() ||
          `إعلان وعرض جديد من ${BRAND_NAME_AR} — متاح الآن.`,
        cta: 'تصفح العروض',
        targetId: 'products-section',
        imageUrl: resolvedImage,
        image_url: resolvedImage,
        tag: 'إعلان الأدمن',
        isCustom: true,
        active: true,
      };

      const updated = [newSlide, ...adminPromos];
      persistPromosEverywhere(updated);

      await fetch('/api/ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSlide),
      }).catch(() => null);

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
        // تجاهل إذا لم يكن الجدول منشأً بعد
      }

      setPromoTitle('');
      setPromoDesc('');
      setPromoImageUrl('');
      setPromoFile(null);
      setPromoFileKey((k) => k + 1);
      setIsError(false);
      setMessage(
        'تمت إضافة الإعلان وحفظه ليظهر فوراً في الصفحة الرئيسية للمتجر.'
      );
    } finally {
      setPromoSaving(false);
    }
  };

  const handleDeleteAdminPromo = async (id: string) => {
    const updated = adminPromos.filter((item) => item.id !== id);
    persistPromosEverywhere(updated);
    await fetch(`/api/ads?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }).catch(() => null);
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setName('');
    setPrice('');
    setStockInput('10');
    setCategory(PRODUCT_CATEGORIES[0].value);
    setWarrantyPeriod(WARRANTY_PRESETS[0]);
    setReturnPolicy(RETURN_POLICY_PRESETS[0]);
    setDescription('');
    setImageUrls(['', '', '', '']);
    setImageFiles([null, null, null, null]);
    setUploadingSlotIndex(null);
    setFileInputKey((k) => k + 1);
  };

  const handleStartEditProduct = (prod: ProductRecord) => {
    setShowAddProductForm(true);
    setEditingProductId(prod.id);
    setName(prod.name || '');
    setPrice(String(prod.price ?? ''));
    setStockInput(
      prod.stock !== null && prod.stock !== undefined && prod.stock !== ''
        ? String(prod.stock)
        : '0'
    );
    setCategory(prod.category || PRODUCT_CATEGORIES[0].value);
    setWarrantyPeriod(prod.warranty_period || WARRANTY_PRESETS[0]);
    setReturnPolicy(prod.return_policy || RETURN_POLICY_PRESETS[0]);
    setDescription(prod.description || '');

    const existingList =
      Array.isArray(prod.images) && prod.images.length > 0
        ? prod.images
        : prod.image_url
        ? [prod.image_url]
        : [];
    setImageUrls([
      existingList[0] || '',
      existingList[1] || '',
      existingList[2] || '',
      existingList[3] || '',
    ]);
    setImageFiles([null, null, null, null]);
    setFileInputKey((k) => k + 1);
    document
      .getElementById('add-product-section')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsError(false);
    setSubmitting(true);

    try {
      const resolvedSlots: string[] = ['', '', '', ''];

      for (let idx = 0; idx < 4; idx += 1) {
        const fileForSlot = imageFiles[idx];
        const urlForSlot = (imageUrls[idx] || '').trim();
        if (fileForSlot) {
          const uploadedUrl = await uploadImageToBucket(fileForSlot);
          resolvedSlots[idx] = uploadedUrl;
        } else if (urlForSlot) {
          resolvedSlots[idx] = urlForSlot;
        }
      }

      const finalImages = resolvedSlots.filter(Boolean).slice(0, 4);

      const selectedCategoryMeta = PRODUCT_CATEGORIES.find(
        (c) => c.value === category
      );

      const numericStock = Number(stockInput);
      const payload: Record<string, unknown> = {
        name: name.trim(),
        price: Number(price),
        category,
        category_label: selectedCategoryMeta?.label ?? category,
        warranty_period: warrantyPeriod.trim(),
        return_policy: returnPolicy.trim(),
        description: description.trim(),
        image_url: finalImages[0] || null,
        images: finalImages,
        image1: resolvedSlots[0],
        image2: resolvedSlots[1],
        image3: resolvedSlots[2],
        image4: resolvedSlots[3],
      };
      if (Number.isFinite(numericStock) && numericStock >= 0) {
        payload.stock = numericStock;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      if (editingProductId !== null) {
        let updateRes = await fetch(`/api/products/${editingProductId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(payload),
        });
        if (!updateRes.ok) {
          updateRes = await fetch('/api/products', {
            method: 'PUT',
            headers,
            body: JSON.stringify({ id: editingProductId, ...payload }),
          });
        }
        if (!updateRes.ok) {
          const { error: sbErr } = await supabase
            .from('products')
            .update(payload)
            .eq('id', editingProductId);
          if (sbErr) {
            throw new Error(sbErr.message || 'تعذر تحديث بيانات المنتج');
          }
        }
        setMessage('تم تحديث بيانات المنتج والصور الأربع بنجاح');
      } else {
        const response = await fetch('/api/products', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
          setIsError(true);
          setMessage(result.error || 'تعذر حفظ المنتج في قاعدة البيانات');
          return;
        }
        setMessage(
          'تم رفع الصور الأربع وحفظ المنتج والضمان وسياسة الاسترجاع بنجاح'
        );
      }

      resetProductForm();
      setIsError(false);
      await loadAdminData();
    } catch (err: unknown) {
      setIsError(true);
      setMessage(
        err instanceof Error
          ? err.message
          : 'حدث خطأ أثناء رفع الصورة أو حفظ المنتج'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProductStockAndCategory = async (prod: ProductRecord) => {
    const key = String(prod.id);
    setMessage('');
    setIsError(false);
    setSavingProductId(key);

    const chosenCategory =
      draftCategories[key] || prod.category || PRODUCT_CATEGORIES[0].value;
    const categoryMeta = PRODUCT_CATEGORIES.find(
      (c) => c.value === chosenCategory
    );
    const parsedStock = Math.max(
      0,
      Number(draftStocks[key] ?? prod.stock ?? 0)
    );
    const safeStock = Number.isFinite(parsedStock) ? parsedStock : 0;

    let { error } = await supabase
      .from('products')
      .update({
        category: chosenCategory,
        category_label: categoryMeta?.label ?? chosenCategory,
        stock: safeStock,
      })
      .eq('id', prod.id);

    let stockColumnMissing = false;
    if (error && /stock/i.test(error.message || '')) {
      stockColumnMissing = true;
      const catOnlyRes = await supabase
        .from('products')
        .update({
          category: chosenCategory,
          category_label: categoryMeta?.label ?? chosenCategory,
        })
        .eq('id', prod.id);
      error = catOnlyRes.error;
    }

    setSavingProductId(null);

    if (error) {
      setIsError(true);
      setMessage(error.message || 'تعذر تحديث صنف أو رصيد المنتج');
      return;
    }

    setProducts((prev) =>
      prev.map((item) =>
        item.id === prod.id
          ? {
              ...item,
              category: chosenCategory,
              category_label: categoryMeta?.label ?? chosenCategory,
              stock: stockColumnMissing ? item.stock : safeStock,
            }
          : item
      )
    );

    setIsError(false);
    setMessage(
      stockColumnMissing
        ? `تم تحديث صنف "${prod.name}" بنجاح (أضف عمود stock رقمياً في جدول products لحفظ الأرصدة في قاعدة البيانات).`
        : `تم تحديث صنف ورصيد "${prod.name}" (الرصيد الحالي: ${safeStock}) بنجاح.`
    );
  };

  const handleUpdateOrderStatus = async (
    orderId: number | string,
    newStatus: string
  ) => {
    setMessage('');
    setIsError(false);
    setUpdatingStatusId(`order-${orderId}`);

    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    setUpdatingStatusId(null);

    if (error) {
      setIsError(true);
      setMessage(error.message || 'تعذر تحديث حالة طلب الشراء');
      return;
    }

    setOrders((prev) =>
      prev.map((item) =>
        item.id === orderId ? { ...item, status: newStatus } : item
      )
    );
    setIsError(false);
    setMessage(`تم تحديث حالة الطلب إلى "${newStatus}"`);
  };

  const handleUpdateRepairStatus = async (
    repairId: number | string,
    newStatus: string
  ) => {
    setMessage('');
    setIsError(false);
    setUpdatingStatusId(`repair-${repairId}`);

    const { error } = await supabase
      .from(repairsTableName)
      .update({ status: newStatus })
      .eq('id', repairId);

    setUpdatingStatusId(null);

    if (error) {
      setIsError(true);
      setMessage(error.message || 'تعذر تحديث حالة طلب الصيانة');
      return;
    }

    setRepairs((prev) =>
      prev.map((item) =>
        item.id === repairId ? { ...item, status: newStatus } : item
      )
    );
    setIsError(false);
    setMessage(`تم تحديث حالة الصيانة إلى "${newStatus}"`);
  };

  const handleDeleteProduct = async (productId: number | string) => {
    setMessage('');
    setIsError(false);

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);

    if (error) {
      setIsError(true);
      setMessage(error.message || 'تعذر حذف المنتج');
      return;
    }

    setProducts((prev) => prev.filter((item) => item.id !== productId));
    if (editingProductId === productId) {
      resetProductForm();
    }
    setIsError(false);
    setMessage('تم حذف المنتج بنجاح');
  };

  const handleDeleteReview = async (reviewId: number | string) => {
    setMessage('');
    setIsError(false);

    const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
    if (error) {
      setIsError(true);
      setMessage(error.message || 'تعذر حذف التقييم');
      return;
    }

    setReviews((prev) => prev.filter((item) => item.id !== reviewId));
    setMessage('تم حذف التقييم بنجاح');
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setIsError(false);
      setMessage(`تم نسخ الكود: ${code}`);
    } catch {
      setIsError(true);
      setMessage('تعذر نسخ الكود تلقائياً');
    }
  };

  const totalSalesAmount = orders.reduce(
    (sum, o) => sum + getOrderTotalAmount(o),
    0
  );

  const deliveredSalesAmount = orders
    .filter((o) => o.status === 'تم الاستلام')
    .reduce((sum, o) => sum + getOrderTotalAmount(o), 0);

  const lowStockProducts = products.filter(
    (p) =>
      p.stock !== null &&
      p.stock !== undefined &&
      p.stock !== '' &&
      Number(p.stock) <= 3
  );

  const inventoryValuation = products.reduce((sum, p) => {
    const unitPrice = Number(p.price) || 0;
    const qty =
      p.stock !== null && p.stock !== undefined && p.stock !== ''
        ? Number(p.stock) || 0
        : 1;
    return sum + unitPrice * qty;
  }, 0);

  const categoryReport = Object.entries(
    products.reduce<
      Record<
        string,
        { label: string; count: number; totalStock: number; totalValue: number }
      >
    >((acc, prod) => {
      const key = prod.category || 'other';
      const label =
        prod.category_label ||
        PRODUCT_CATEGORIES.find((c) => c.value === prod.category)?.label ||
        key;
      const qty =
        prod.stock !== null && prod.stock !== undefined && prod.stock !== ''
          ? Number(prod.stock) || 0
          : 0;
      const value = (Number(prod.price) || 0) * (qty > 0 ? qty : 1);

      if (!acc[key]) {
        acc[key] = { label, count: 0, totalStock: 0, totalValue: 0 };
      }
      acc[key].count += 1;
      acc[key].totalStock += qty;
      acc[key].totalValue += value;
      return acc;
    }, {})
  ).sort((a, b) => b[1].count - a[1].count);

  const periodFilteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (!o.created_at) return true;
      const dayStr = String(o.created_at).slice(0, 10);
      if (reportFromDate && dayStr < reportFromDate) return false;
      if (reportToDate && dayStr > reportToDate) return false;
      return true;
    });
  }, [orders, reportFromDate, reportToDate]);

  const pdfReportRows = useMemo(() => {
    const stockLookup = new Map<string, number>();
    products.forEach((p) => {
      const nKey = String(p.name || '').trim().toLowerCase();
      stockLookup.set(nKey, Number(p.stock ?? 0));
      stockLookup.set(String(p.id), Number(p.stock ?? 0));
    });

    return periodFilteredOrders.map((o, idx) => {
      const parsed = parseOrderItems(o.items);
      const customerName = getCustomerName(o, 'عميل');
      const customerPhone = getCustomerPhone(o);
      const productsList =
        parsed.length > 0
          ? parsed
              .map((it) => it.name || it.product_name || 'منتج')
              .join('، ')
          : 'طلب مباشر';
      const orderedQty =
        parsed.length > 0
          ? parsed.reduce((acc, it) => acc + (Number(it.quantity) || 1), 0)
          : 1;
      const remainingStock =
        parsed.length > 0
          ? parsed.reduce((acc, it) => {
              const idMatch =
                it.product_id !== undefined
                  ? stockLookup.get(String(it.product_id))
                  : undefined;
              const nameMatch = stockLookup.get(
                String(it.name || it.product_name || '')
                  .trim()
                  .toLowerCase()
              );
              return acc + (idMatch ?? nameMatch ?? 0);
            }, 0)
          : 0;
      const rowTotal = getOrderTotalAmount(o);

      return {
        key: `${o.id}-${idx}`,
        customerName,
        customerPhone,
        productsList,
        orderedQty,
        remainingStock,
        rowTotal,
      };
    });
  }, [periodFilteredOrders, products]);

  const periodTotalSales = useMemo(
    () => pdfReportRows.reduce((acc, r) => acc + r.rowTotal, 0),
    [pdfReportRows]
  );

  const handlePrintPdfReport = () => {
    window.print();
  };

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    const matchesStatus =
      orderStatusFilter === 'all' ||
      (o.status || 'قيد المراجعة') === orderStatusFilter;
    if (!matchesStatus) return false;
    if (!q) return true;
    const itemsText = parseOrderItems(o.items)
      .map((it) => String(it.name || it.product_name || ''))
      .join(' ')
      .toLowerCase();
    return (
      String(o.tracking_code || '').toLowerCase().includes(q) ||
      String(o.customer_phone || '').toLowerCase().includes(q) ||
      String(o.customer_name || '').toLowerCase().includes(q) ||
      itemsText.includes(q)
    );
  });

  const filteredRepairs = repairs.filter((r) => {
    const q = repairSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(r.tracking_code || '').toLowerCase().includes(q) ||
      String(r.device_model || '').toLowerCase().includes(q) ||
      getRepairIssue(r).toLowerCase().includes(q) ||
      getCustomerPhone(r).toLowerCase().includes(q) ||
      getCustomerName(r).toLowerCase().includes(q)
    );
  });

  const filteredProducts = products.filter((p) => {
    const q = productSearch.trim().toLowerCase();
    const matchesCategory =
      productCategoryFilter === 'all' || p.category === productCategoryFilter;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      String(p.name || '').toLowerCase().includes(q) ||
      String(p.description || '').toLowerCase().includes(q) ||
      String(p.category_label || '').toLowerCase().includes(q)
    );
  });

  const handleExportOrdersCsv = () => {
    const headers = [
      'Tracking Code',
      'Customer Name',
      'Status',
      'Total Amount (EGP)',
      'Customer Phone',
      'Items',
      'Created At',
    ];
    const rows = orders.map((o) => {
      const itemsSummary = parseOrderItems(o.items)
        .map(
          (i) =>
            `${i.name || i.product_name || 'منتج'} x${Number(
              i.quantity || 1
            )} (${Number(i.price || 0)})`
        )
        .join(' | ');
      return [
        o.tracking_code || '',
        getCustomerName(o, 'عميل'),
        o.status || 'قيد المراجعة',
        getOrderTotalAmount(o),
        getCustomerPhone(o),
        itemsSummary,
        o.created_at || '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `elbatal-orders-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
          reviews.length
        ).toFixed(1)
      : '0.0';

  const activeOrder =
    selectedOrderId !== null
      ? orders.find((o) => String(o.id) === String(selectedOrderId)) || null
      : null;

  const activeRepair =
    selectedRepairId !== null
      ? repairs.find((r) => String(r.id) === String(selectedRepairId)) || null
      : null;

  const pageDir = lang === 'ar' ? 'rtl' : 'ltr';
  const brandDisplayName = lang === 'ar' ? BRAND_NAME_AR : BRAND_NAME_EN;

  if (loadingSession) {
    return (
      <div
        dir={pageDir}
        className={`min-h-screen flex items-center justify-center p-6 ${
          isDarkMode
            ? 'bg-slate-950 text-slate-100'
            : 'bg-[#f5f7fa] text-slate-900'
        }`}
      >
        <div
          className={`px-6 py-4 rounded-2xl border text-sm font-bold text-amber-500 ${
            isDarkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          {lang === 'ar'
            ? 'جاري التحقق من الجلسة...'
            : 'Checking admin session...'}
        </div>
      </div>
    );
  }

  if (!userEmail) {
    return (
      <div
        dir={pageDir}
        className={`min-h-screen flex items-center justify-center p-4 ${
          isDarkMode
            ? 'bg-slate-950 text-slate-100'
            : 'bg-[#f5f7fa] text-slate-900'
        }`}
      >
        <div
          className={`max-w-md w-full p-6 sm:p-8 border rounded-3xl shadow-2xl ${
            isDarkMode
              ? 'bg-slate-900 border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex justify-between items-center mb-6 gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-amber-500">
                {lang === 'ar' ? 'تسجيل دخول الإدارة' : 'Admin Login'}
              </h1>
              <p
                className={`text-xs mt-1 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {brandDisplayName} •{' '}
                {lang === 'ar' ? 'لوحة التحكم' : 'Control Panel'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleThemeMode}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-amber-300 text-xs font-bold cursor-pointer"
              >
                {isDarkMode ? '☀️' : '🌙'}
              </button>
              <button
                type="button"
                onClick={toggleLanguage}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-emerald-300 text-xs font-bold cursor-pointer"
              >
                {lang === 'ar' ? 'EN' : 'عربي'}
              </button>
              <Link
                href="/"
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  isDarkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                {lang === 'ar' ? 'العودة للمتجر' : 'Back to Store'}
              </Link>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {lang === 'ar' ? 'كلمة المرور' : 'Password'}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500'
                    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition cursor-pointer"
            >
              {lang === 'ar' ? 'دخول' : 'Sign In'}
            </button>

            {message && (
              <p
                className={`text-xs font-bold pt-1 ${
                  isError ? 'text-rose-500' : 'text-emerald-500'
                }`}
              >
                {message}
              </p>
            )}
          </form>
        </div>
      </div>
    );
  }

  const cardSurface = isDarkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const innerSurface = isDarkMode
    ? 'bg-slate-950 border-slate-800 text-slate-100'
    : 'bg-slate-50 border-slate-200 text-slate-900';
  const inputSurface = isDarkMode
    ? 'bg-slate-950 border-slate-700 text-white placeholder:text-slate-500'
    : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400';

  return (
    <div
      dir={pageDir}
      className={`min-h-screen transition-colors ${
        isDarkMode
          ? 'bg-slate-950 text-slate-100'
          : 'bg-[#f5f7fa] text-slate-900'
      }`}
    >
      <div className="max-w-7xl w-full mx-auto px-4 py-8 sm:py-10 space-y-8">
        {/* الشريط العلوي */}
        <div
          className={`border rounded-3xl p-5 sm:p-6 flex flex-wrap justify-between items-center gap-4 ${cardSurface}`}
        >
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-amber-500">
              {lang === 'ar'
                ? `لوحة إدارة ${BRAND_NAME_AR}`
                : `${BRAND_NAME_EN} Admin`}
            </h1>
            <p
              className={`text-xs mt-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar'
                ? 'إدارة المنتجات والأرصدة والتقارير والضمان والاسترجاع والإعلانات والتقييمات وطلبات الصيانة والطلبات'
                : 'Manage products, stock, reports, warranties, returns, ads, reviews, repairs, and orders'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleThemeMode}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black border transition cursor-pointer ${
                isDarkMode
                  ? 'bg-amber-400/15 border-amber-400/40 text-amber-300 hover:bg-amber-400/25'
                  : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isDarkMode
                ? lang === 'ar'
                  ? '☀️ الوضع النهاري'
                  : '☀️ Light Mode'
                : lang === 'ar'
                ? '🌙 الوضع الليلي'
                : '🌙 Dark Mode'}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black border transition cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-emerald-300'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-900'
              }`}
            >
              {lang === 'ar' ? '🌐 English' : '🌐 عربي'}
            </button>
            <Link
              href="/"
              className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-900'
              }`}
            >
              {lang === 'ar' ? 'عرض المتجر' : 'View Store'}
            </Link>
            <button
              type="button"
              onClick={() => {
                resetProductForm();
                setShowAddProductForm(true);
                document
                  .getElementById('add-product-section')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs sm:text-sm font-black text-slate-950 transition cursor-pointer"
            >
              {lang === 'ar' ? '+ إضافة منتج' : '+ Add Product'}
            </button>
            <button
              type="button"
              onClick={handleExportOrdersCsv}
              className="px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs sm:text-sm font-bold text-emerald-500 transition cursor-pointer"
            >
              {lang === 'ar' ? 'تصدير تقرير الطلبات (CSV)' : 'Export CSV'}
            </button>
            <button
              type="button"
              onClick={() => {
                pdfSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-xs sm:text-sm font-bold text-sky-500 transition cursor-pointer"
            >
              {lang === 'ar' ? 'تقرير PDF' : 'PDF Report'}
            </button>
            <button
              type="button"
              onClick={() => void loadAdminData()}
              className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold text-amber-500 transition cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200'
              }`}
            >
              {lang === 'ar' ? 'تحديث البيانات' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs sm:text-sm font-bold text-rose-500 transition cursor-pointer"
            >
              {lang === 'ar'
                ? `تسجيل خروج (${userEmail})`
                : `Sign Out (${userEmail})`}
            </button>
          </div>
        </div>

        {/* بطاقات التقارير والمؤشرات العامة */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className={`border rounded-2xl p-4 ${cardSurface}`}>
            <p
              className={`text-xs font-bold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? 'إجمالي الطلبات' : 'Total Orders Value'}
            </p>
            <p className="text-lg sm:text-xl font-black text-emerald-500 mt-1">
              {totalSalesAmount.toLocaleString()} ج.م
            </p>
            <p
              className={`text-[11px] mt-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? 'المُسلّم:' : 'Delivered:'}{' '}
              {deliveredSalesAmount.toLocaleString()} ج.م
            </p>
          </div>

          <div className={`border rounded-2xl p-4 ${cardSurface}`}>
            <p
              className={`text-xs font-bold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? 'طلبات الشراء' : 'Orders Count'}
            </p>
            <p className="text-lg sm:text-xl font-black mt-1">
              {orders.length}
            </p>
            <p className="text-[11px] text-amber-500 mt-1">
              {lang === 'ar' ? 'قيد المراجعة:' : 'Pending:'}{' '}
              {
                orders.filter((o) => !o.status || o.status === 'قيد المراجعة')
                  .length
              }
            </p>
          </div>

          <div className={`border rounded-2xl p-4 ${cardSurface}`}>
            <p
              className={`text-xs font-bold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? 'طلبات الصيانة' : 'Repair Requests'}
            </p>
            <p className="text-lg sm:text-xl font-black text-sky-500 mt-1">
              {repairs.length}
            </p>
            <p
              className={`text-[11px] mt-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? 'المصدر:' : 'Source:'} {repairsTableName}
            </p>
          </div>

          <div className={`border rounded-2xl p-4 ${cardSurface}`}>
            <p
              className={`text-xs font-bold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? 'المنتجات والأرصدة' : 'Products & Stock'}
            </p>
            <p className="text-lg sm:text-xl font-black text-amber-500 mt-1">
              {products.length} {lang === 'ar' ? 'منتج' : 'items'}
            </p>
            <p className="text-[11px] text-rose-500 mt-1">
              {lang === 'ar' ? 'رصيد منخفض (≤3):' : 'Low stock (≤3):'}{' '}
              {lowStockProducts.length}
            </p>
          </div>

          <div
            className={`border rounded-2xl p-4 col-span-2 lg:col-span-1 ${cardSurface}`}
          >
            <p
              className={`text-xs font-bold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar'
                ? 'القيمة التقديرية للمخزون'
                : 'Estimated Stock Value'}
            </p>
            <p className="text-lg sm:text-xl font-black mt-1">
              {inventoryValuation.toLocaleString()} ج.م
            </p>
            <p
              className={`text-[11px] mt-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? 'متوسط التقييم:' : 'Avg Rating:'}{' '}
              {averageRating} / 5
            </p>
          </div>
        </div>

        {/* رسالة حالة النظام */}
        {message && (
          <p
            className={`text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl border ${
              isError
                ? 'text-rose-500 bg-rose-500/10 border-rose-500/30'
                : 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30'
            }`}
          >
            {message}
          </p>
        )}

        {/* قسم إدارة صور وعروض الإعلانات المتحركة في المتجر */}
        <div className={`border rounded-3xl p-6 space-y-4 ${cardSurface}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-black">
                {lang === 'ar'
                  ? `إدارة صور وعروض الإعلانات المتحركة (${adminPromos.length})`
                  : `Promotional Banners & Ads (${adminPromos.length})`}
              </h2>
              <p
                className={`text-xs ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {lang === 'ar'
                  ? 'أضف أو ارفع صورة إعلان لتظهر مباشرة في الشاشة الرئيسية للمتجر'
                  : 'Add or upload an ad banner to show immediately on the store homepage'}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleAddAdminPromo}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <input
              type="text"
              required
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              placeholder={
                lang === 'ar' ? 'عنوان العرض أو الإعلان *' : 'Ad title *'
              }
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
            />
            <input
              type="text"
              value={promoBadge}
              onChange={(e) => setPromoBadge(e.target.value)}
              placeholder={lang === 'ar' ? 'شارة الإعلان' : 'Ad badge'}
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
            />
            <input
              type="text"
              value={promoImageUrl}
              onChange={(e) => setPromoImageUrl(e.target.value)}
              placeholder={
                lang === 'ar' ? 'رابط صورة الإعلان (URL)' : 'Ad image URL'
              }
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
            />
            <label className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-dashed border-amber-500 text-amber-500 text-xs font-black flex items-center justify-center cursor-pointer hover:bg-amber-500/25 transition truncate">
              <span>
                {promoFile
                  ? `✓ ${promoFile.name}`
                  : lang === 'ar'
                  ? '📁 رفع صورة إعلان من الجهاز'
                  : '📁 Upload Ad Image'}
              </span>
              <input
                key={promoFileKey}
                type="file"
                accept="image/*"
                onChange={handlePromoFileChange}
                className="hidden"
              />
            </label>
            <input
              type="text"
              value={promoDesc}
              onChange={(e) => setPromoDesc(e.target.value)}
              placeholder={
                lang === 'ar' ? 'وصف مختصر للإعلان...' : 'Short description...'
              }
              className={`sm:col-span-2 lg:col-span-3 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
            />
            <button
              type="submit"
              disabled={promoSaving}
              className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition cursor-pointer"
            >
              {promoSaving
                ? lang === 'ar'
                  ? 'جاري الحفظ...'
                  : 'Saving...'
                : lang === 'ar'
                ? '+ إضافة إعلان بالصورة'
                : '+ Add Banner Ad'}
            </button>
          </form>

          {adminPromos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {adminPromos.map((promo) => {
                const displayImg = promo.imageUrl || promo.image_url;
                return (
                  <div
                    key={promo.id}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${innerSurface}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {displayImg && (
                        <img
                          src={displayImg}
                          alt={promo.title}
                          className="w-14 h-14 rounded-xl object-contain bg-white border border-slate-200 p-1 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-black truncate">
                          {promo.title}
                        </p>
                        <p className="text-[11px] text-amber-500 font-bold truncate">
                          {promo.badge}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteAdminPromo(promo.id)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-500 cursor-pointer shrink-0"
                    >
                      {lang === 'ar' ? 'حذف' : 'Delete'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* نموذج إضافة / تعديل منتج + دعم حتى 4 صور */}
        {showAddProductForm && (
          <form
            id="add-product-section"
            onSubmit={(e) => void handleSaveProduct(e)}
            className={`border rounded-3xl p-6 sm:p-8 space-y-4 max-w-4xl ${cardSurface}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-black">
                {editingProductId !== null
                  ? lang === 'ar'
                    ? 'تعديل المنتج والصور'
                    : 'Edit Product & Images'
                  : lang === 'ar'
                  ? 'إضافة منتج جديد'
                  : 'Add New Product'}
              </h2>
              <div className="flex items-center gap-2">
                {editingProductId !== null && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="px-3 py-1 rounded-xl bg-amber-500/15 text-amber-500 text-xs font-bold cursor-pointer"
                  >
                    {lang === 'ar' ? 'إلغاء التعديل' : 'Cancel Edit'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddProductForm(false)}
                  className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                    isDarkMode
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {lang === 'ar' ? 'إخفاء النموذج' : 'Hide Form'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {lang === 'ar' ? 'اسم المنتج *' : 'Product Name *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: iPhone 16 Pro Max 256GB"
                className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  {lang === 'ar' ? 'السعر (ج.م) *' : 'Price (EGP) *'}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="السعر (ج.م)"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">
                  {lang === 'ar' ? 'الرصيد / الكمية' : 'Stock Quantity'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={stockInput}
                  onChange={(e) => setStockInput(e.target.value)}
                  placeholder="10"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">
                  {lang === 'ar' ? 'الفئة *' : 'Category *'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
                >
                  {Object.entries(GROUPED_CATEGORIES).map(
                    ([groupName, options]) => (
                      <optgroup
                        key={groupName}
                        label={groupName}
                        className="font-bold"
                      >
                        {options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    )
                  )}
                </select>
              </div>
            </div>

            {/* فترة الضمان وسياسة الاسترجاع */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5">
                  {lang === 'ar' ? 'فترة الضمان *' : 'Warranty Period *'}
                </label>
                <input
                  type="text"
                  required
                  list="warranty-presets"
                  value={warrantyPeriod}
                  onChange={(e) => setWarrantyPeriod(e.target.value)}
                  placeholder="مثال: ضمان 14 يوماً ضد عيوب الصناعة"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
                />
                <datalist id="warranty-presets">
                  {WARRANTY_PRESETS.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">
                  {lang === 'ar'
                    ? 'سياسة الاسترجاع والاستبدال *'
                    : 'Return & Exchange Policy *'}
                </label>
                <input
                  type="text"
                  required
                  list="return-presets"
                  value={returnPolicy}
                  onChange={(e) => setReturnPolicy(e.target.value)}
                  placeholder="مثال: الاستبدال أو الاسترجاع خلال 7 أيام"
                  className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
                />
                <datalist id="return-presets">
                  {RETURN_POLICY_PRESETS.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                {lang === 'ar' ? 'المواصفات *' : 'Specifications & Details *'}
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اكتب مواصفات المنتج والحالة والملحقات..."
                className={`w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
              />
            </div>

            {/* صور متعددة (حتى 4 صور للمنتج) */}
            <div className="space-y-3">
              <label className="block text-xs font-bold">
                {lang === 'ar'
                  ? 'صور المنتج (حتى 4 صور — رابط أو رفع من الجهاز)'
                  : 'Product Images (Up to 4 images — URL or file upload)'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[0, 1, 2, 3].map((slotIdx) => {
                  const activePreview = imageUrls[slotIdx] || '';
                  const isSlotUploading = uploadingSlotIndex === slotIdx;

                  return (
                    <div
                      key={`prod-img-slot-${slotIdx}`}
                      className={`p-3 rounded-2xl border space-y-2 ${innerSurface}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-amber-500">
                          {lang === 'ar'
                            ? `صورة ${slotIdx + 1}`
                            : `Image ${slotIdx + 1}`}
                          {isSlotUploading
                            ? lang === 'ar'
                              ? ' (جاري الرفع...)'
                              : ' (Uploading...)'
                            : ''}
                        </span>
                        {(activePreview || imageFiles[slotIdx]) && (
                          <button
                            type="button"
                            onClick={() => {
                              setImageUrls((prev) => {
                                const next = [...prev];
                                next[slotIdx] = '';
                                return next;
                              });
                              setImageFiles((prev) => {
                                const next = [...prev];
                                next[slotIdx] = null;
                                return next;
                              });
                            }}
                            className="text-[11px] text-rose-500 font-bold cursor-pointer"
                          >
                            {lang === 'ar' ? 'إزالة' : 'Clear'}
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        value={imageUrls[slotIdx] || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setImageUrls((prev) => {
                            const next = [...prev];
                            next[slotIdx] = val;
                            return next;
                          });
                        }}
                        placeholder={
                          lang === 'ar'
                            ? `رابط الصورة ${slotIdx + 1} (URL)`
                            : `Image ${slotIdx + 1} URL`
                        }
                        className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-amber-400 ${inputSurface}`}
                      />

                      <div className="flex items-center gap-2">
                        <input
                          key={`${fileInputKey}-${slotIdx}`}
                          type="file"
                          accept="image/*"
                          disabled={isSlotUploading}
                          onChange={(e) => void handleMultiFileChange(slotIdx, e)}
                          className={`flex-1 px-2.5 py-1.5 rounded-xl border file:ml-2 file:px-2.5 file:py-1 file:rounded-lg file:border-0 file:bg-amber-500 file:text-slate-950 file:font-extrabold file:text-[11px] file:cursor-pointer text-xs ${inputSurface}`}
                        />
                        {activePreview && (
                          <img
                            src={activePreview}
                            alt={`معاينة صورة ${slotIdx + 1}`}
                            className="w-12 h-12 object-cover rounded-xl border border-slate-700 shrink-0"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || uploadingSlotIndex !== null}
              className="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-sm transition cursor-pointer"
            >
              {submitting
                ? lang === 'ar'
                  ? 'جاري الرفع والحفظ...'
                  : 'Saving...'
                : editingProductId !== null
                ? lang === 'ar'
                  ? 'حفظ تعديلات المنتج'
                  : 'Save Product Changes'
                : lang === 'ar'
                ? 'حفظ المنتج'
                : 'Save Product'}
            </button>
          </form>
        )}

        {/* تقرير PDF لفترة زمنية محددة */}
        <div
          ref={pdfSectionRef}
          className={`border rounded-3xl p-6 space-y-4 ${cardSurface}`}
        >
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-lg font-black">
                {lang === 'ar'
                  ? 'تقرير الطلبات والمخزون المفصل (PDF)'
                  : 'Detailed Orders & Inventory Report (PDF)'}
              </h2>
              <p
                className={`text-xs ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {lang === 'ar'
                  ? 'اختر الفترة الزمنية (من تاريخ إلى تاريخ) واطبع أو احفظ التقرير كملف PDF'
                  : 'Select a date range (From / To) and print or export as PDF'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 font-bold">
                <span>{lang === 'ar' ? 'من:' : 'From:'}</span>
                <input
                  type="date"
                  value={reportFromDate}
                  onChange={(e) => setReportFromDate(e.target.value)}
                  className={`px-3 py-2 rounded-xl border ${inputSurface}`}
                />
              </label>
              <label className="flex items-center gap-1.5 font-bold">
                <span>{lang === 'ar' ? 'إلى:' : 'To:'}</span>
                <input
                  type="date"
                  value={reportToDate}
                  onChange={(e) => setReportToDate(e.target.value)}
                  className={`px-3 py-2 rounded-xl border ${inputSurface}`}
                />
              </label>
              <button
                type="button"
                onClick={handlePrintPdfReport}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black transition cursor-pointer"
              >
                {lang === 'ar' ? 'تصدير / طباعة PDF' : 'Export / Print PDF'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead>
                <tr
                  className={`border-b ${
                    isDarkMode
                      ? 'border-slate-800 text-slate-400'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <th className="py-3 px-2">
                    {lang === 'ar' ? 'اسم العميل' : 'Customer Name'}
                  </th>
                  <th className="py-3 px-2">
                    {lang === 'ar' ? 'رقم الهاتف' : 'Phone'}
                  </th>
                  <th className="py-3 px-2">
                    {lang === 'ar' ? 'أنواع المنتجات المطلوبة' : 'Products'}
                  </th>
                  <th className="py-3 px-2">
                    {lang === 'ar' ? 'الكمية المطلوبة' : 'Qty Ordered'}
                  </th>
                  <th className="py-3 px-2">
                    {lang === 'ar' ? 'الكمية المتبقية' : 'Remaining Stock'}
                  </th>
                  <th className="py-3 px-2">
                    {lang === 'ar' ? 'إجمالي الطلب' : 'Order Total'}
                  </th>
                </tr>
              </thead>
              <tbody
                className={`divide-y ${
                  isDarkMode ? 'divide-slate-800/70' : 'divide-slate-200/70'
                }`}
              >
                {pdfReportRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-4 text-center text-xs text-slate-500 font-bold"
                    >
                      {lang === 'ar'
                        ? 'لا توجد طلبات ضمن الفترة المحددة.'
                        : 'No orders found in the selected date range.'}
                    </td>
                  </tr>
                ) : (
                  pdfReportRows.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2.5 px-2 font-bold">
                        {row.customerName}
                      </td>
                      <td className="py-2.5 px-2" dir="ltr">
                        {row.customerPhone}
                      </td>
                      <td className="py-2.5 px-2">{row.productsList}</td>
                      <td className="py-2.5 px-2 font-black">
                        {row.orderedQty}
                      </td>
                      <td className="py-2.5 px-2 font-bold">
                        {row.remainingStock}
                      </td>
                      <td className="py-2.5 px-2 font-black text-emerald-500 whitespace-nowrap">
                        {row.rowTotal.toLocaleString()} ج.م
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div
            className={`flex flex-wrap justify-between items-center gap-2 pt-3 border-t text-sm font-black ${
              isDarkMode ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <span>
              {lang === 'ar'
                ? 'إجمالي قيمة الطلبات خلال الفترة المحددة:'
                : 'Total Sales During Selected Period:'}
            </span>
            <span className="text-lg text-emerald-500">
              {periodTotalSales.toLocaleString()} ج.م
            </span>
          </div>
        </div>

        {/* مراجعة كافة المنتجات وأرصدتها والتقارير */}
        <div className={`border rounded-3xl p-6 space-y-6 ${cardSurface}`}>
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div>
              <h2 className="text-lg font-black">
                مراجعة المنتجات والأرصدة والتقارير ({filteredProducts.length} من{' '}
                {products.length})
              </h2>
              <p
                className={`text-xs ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                تعديل الصنف والرصيد مباشرة أو فتح التعديل الكامل للمنتج والصور
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="بحث في المنتجات..."
                className={`px-3.5 py-2 rounded-xl border text-xs focus:outline-none focus:border-amber-400 ${inputSurface}`}
              />
              <select
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value)}
                className={`px-3.5 py-2 rounded-xl border text-xs focus:outline-none focus:border-amber-400 ${inputSurface}`}
              >
                <option value="all">كل الفئات</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* تقرير حسب الفئة */}
          {categoryReport.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {categoryReport.map(([catKey, info]) => (
                <div
                  key={catKey}
                  className={`p-3.5 rounded-2xl border text-xs space-y-1 ${innerSurface}`}
                >
                  <p className="font-black text-amber-500 truncate">
                    {info.label}
                  </p>
                  <p>
                    المنتجات: <strong>{info.count}</strong> • الرصيد:{' '}
                    <strong>{info.totalStock}</strong>
                  </p>
                  <p className="text-emerald-500 font-bold">
                    القيمة: {info.totalValue.toLocaleString()} ج.م
                  </p>
                </div>
              ))}
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <p
              className={`text-xs sm:text-sm ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              لا توجد منتجات مسجلة حالياً.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead>
                  <tr
                    className={`border-b ${
                      isDarkMode
                        ? 'border-slate-800 text-slate-400'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <th className="py-3 px-2">المنتج</th>
                    <th className="py-3 px-2">الفئة</th>
                    <th className="py-3 px-2">السعر</th>
                    <th className="py-3 px-2">الرصيد</th>
                    <th className="py-3 px-2">الضمان والاسترجاع</th>
                    <th className="py-3 px-2">إجراء</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y ${
                    isDarkMode ? 'divide-slate-800/70' : 'divide-slate-200/70'
                  }`}
                >
                  {filteredProducts.map((prod) => {
                    const key = String(prod.id);
                    const hasStock =
                      prod.stock !== null &&
                      prod.stock !== undefined &&
                      prod.stock !== '';
                    const stockNum = hasStock ? Number(prod.stock) : null;
                    const isLow = stockNum !== null && stockNum <= 3;

                    return (
                      <tr key={prod.id}>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-3">
                            {prod.image_url ? (
                              <img
                                src={prod.image_url}
                                alt={prod.name}
                                className="w-11 h-11 rounded-xl object-cover border border-slate-700 shrink-0"
                              />
                            ) : (
                              <div
                                className={`w-11 h-11 rounded-xl border flex items-center justify-center text-[10px] shrink-0 ${innerSurface}`}
                              >
                                بدون صورة
                              </div>
                            )}
                            <div>
                              <p className="font-bold">{prod.name}</p>
                              {prod.description && (
                                <p
                                  className={`text-[11px] line-clamp-1 max-w-xs ${
                                    isDarkMode
                                      ? 'text-slate-400'
                                      : 'text-slate-600'
                                  }`}
                                >
                                  {prod.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            value={
                              draftCategories[key] ??
                              prod.category ??
                              PRODUCT_CATEGORIES[0].value
                            }
                            onChange={(e) =>
                              setDraftCategories((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }))
                            }
                            className={`px-2.5 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-amber-400 max-w-[220px] ${inputSurface}`}
                          >
                            {Object.entries(GROUPED_CATEGORIES).map(
                              ([groupName, options]) => (
                                <optgroup
                                  key={groupName}
                                  label={groupName}
                                  className="font-bold"
                                >
                                  {options.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </optgroup>
                              )
                            )}
                            {prod.category &&
                              !PRODUCT_CATEGORIES.some(
                                (c) => c.value === prod.category
                              ) && (
                                <option value={prod.category}>
                                  {prod.category_label || prod.category}
                                </option>
                              )}
                          </select>
                        </td>
                        <td className="py-3 px-2 font-black text-amber-500 whitespace-nowrap">
                          {Number(prod.price || 0).toLocaleString()} ج.م
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={
                                draftStocks[key] ??
                                (stockNum !== null ? String(stockNum) : '0')
                              }
                              onChange={(e) =>
                                setDraftStocks((prev) => ({
                                  ...prev,
                                  [key]: e.target.value,
                                }))
                              }
                              className={`w-20 px-2.5 py-1.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-amber-400 ${inputSurface}`}
                            />
                            {stockNum !== null && (
                              <span
                                className={`px-2 py-0.5 rounded-lg text-[11px] font-bold whitespace-nowrap ${
                                  isLow
                                    ? 'bg-rose-500/15 text-rose-500'
                                    : 'bg-emerald-500/15 text-emerald-500'
                                }`}
                              >
                                {isLow ? 'منخفض' : 'متاح'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-2 text-[11px] max-w-xs">
                          <p>{prod.warranty_period || 'ضمان قياسي'}</p>
                          <p
                            className={`line-clamp-1 ${
                              isDarkMode ? 'text-slate-400' : 'text-slate-600'
                            }`}
                          >
                            {prod.return_policy || ''}
                          </p>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEditProduct(prod)}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-xs font-bold text-amber-500 transition cursor-pointer whitespace-nowrap"
                            >
                              تعديل المنتج
                            </button>
                            <button
                              type="button"
                              disabled={savingProductId === key}
                              onClick={() =>
                                void handleSaveProductStockAndCategory(prod)
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-500 transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
                            >
                              {savingProductId === key
                                ? 'جاري الحفظ...'
                                : 'حفظ الرصيد'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteProduct(prod.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-500 transition cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* تقييمات ومراجعات المنتجات */}
        <div className={`border rounded-3xl p-6 ${cardSurface}`}>
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <h2 className="text-lg font-black">
              تقييمات ومراجعات المنتجات ({reviews.length})
            </h2>
            <span
              className={`px-3 py-1 rounded-xl border text-xs font-extrabold text-amber-500 ${innerSurface}`}
            >
              متوسط التقييم: {averageRating} / 5
            </span>
          </div>

          {reviews.length === 0 ? (
            <p
              className={`text-xs sm:text-sm ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              لا توجد تقييمات أو مراجعات مسجلة حتى الآن.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-2 ${innerSurface}`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-bold">{rev.reviewer_name}</p>
                      <p className="text-xs text-amber-500">
                        {rev.products?.name || `منتج #${rev.product_id}`} •{' '}
                        {'★'.repeat(
                          Math.max(1, Math.min(5, Number(rev.rating) || 5))
                        )}{' '}
                        ({rev.rating}/5)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteReview(rev.id)}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-500 transition cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                  <p>{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* طلبات الصيانة والطلبات */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={`border rounded-3xl p-6 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="text-lg font-black">
                طلبات الصيانة ({filteredRepairs.length})
              </h2>
              <input
                type="text"
                value={repairSearch}
                onChange={(e) => setRepairSearch(e.target.value)}
                placeholder="بحث في الصيانة..."
                className={`px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-amber-400 ${inputSurface}`}
              />
            </div>

            {filteredRepairs.length === 0 ? (
              <p
                className={`text-xs sm:text-sm ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                لا توجد طلبات صيانة مسجلة حالياً.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredRepairs.map((r) => {
                  const rName = getCustomerName(r, 'غير محدد');
                  const rPhone = getCustomerPhone(r);
                  const rIssue = getRepairIssue(r);
                  return (
                    <div
                      key={r.id}
                      className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-2 ${innerSurface}`}
                    >
                      <div className="flex justify-between items-center gap-2 font-bold text-amber-500">
                        <span>{r.device_model}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(r.tracking_code)}
                          className="hover:underline cursor-pointer"
                        >
                          {r.tracking_code}
                        </button>
                      </div>
                      <p>
                        <strong>العميل:</strong> {rName}
                      </p>
                      <p>
                        <strong>وصف العطل:</strong> {rIssue}
                      </p>
                      <div
                        className={`flex flex-wrap justify-between items-center gap-2 text-xs pt-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span dir="ltr">{rPhone}</span>
                          <span>{formatDateArabic(r.created_at)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedRepairId(r.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-xs font-bold text-sky-500 transition cursor-pointer"
                          >
                            تفاصيل / إتمام
                          </button>
                          <select
                            disabled={updatingStatusId === `repair-${r.id}`}
                            value={r.status || ORDER_STAGES[0]}
                            onChange={(e) =>
                              void handleUpdateRepairStatus(r.id, e.target.value)
                            }
                            className={`px-2.5 py-1.5 rounded-lg border text-emerald-500 font-bold text-xs focus:outline-none focus:border-amber-400 ${inputSurface}`}
                          >
                            {ORDER_STAGES.map((stage) => (
                              <option key={stage} value={stage}>
                                {stage}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={`border rounded-3xl p-6 space-y-4 ${cardSurface}`}>
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="text-lg font-black">
                الطلبات ({filteredOrders.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="بحث بكود أو اسم أو هاتف..."
                  className={`px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-amber-400 ${inputSurface}`}
                />
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className={`px-3 py-1.5 rounded-xl border text-xs focus:outline-none focus:border-amber-400 ${inputSurface}`}
                >
                  <option value="all">كل الحالات</option>
                  {ORDER_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <p
                className={`text-xs sm:text-sm ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                لا توجد طلبات شراء مسجلة حالياً.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((o) => {
                  const orderItems = parseOrderItems(o.items);
                  const oCustomer = getCustomerName(o, 'عميل');
                  const oPhone = getCustomerPhone(o);
                  const oTotal = getOrderTotalAmount(o);
                  return (
                    <div
                      key={o.id}
                      className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-2 ${innerSurface}`}
                    >
                      <div className="flex justify-between items-center gap-2 font-bold">
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(o.tracking_code)}
                          className="text-emerald-500 hover:underline cursor-pointer"
                        >
                          {o.tracking_code}
                        </button>
                        <span className="text-amber-500">
                          {oTotal.toLocaleString()} ج.م
                        </span>
                      </div>

                      <p className="text-xs font-bold">
                        العميل: <span>{oCustomer}</span>
                      </p>

                      {orderItems.length > 0 && (
                        <div
                          className={`p-2.5 rounded-xl border space-y-1 text-xs ${cardSurface}`}
                        >
                          {orderItems.map((item, idx) => (
                            <div
                              key={`${o.id}-item-${idx}`}
                              className="flex justify-between items-center gap-2"
                            >
                              <span className="font-bold">
                                {item.name || item.product_name || 'منتج'}
                              </span>
                              <span
                                className={
                                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                                }
                              >
                                {Number(item.quantity || 1)} ×{' '}
                                {Number(item.price || 0).toLocaleString()} ج.م
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div
                        className={`flex flex-wrap justify-between items-center gap-2 text-xs pt-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span dir="ltr">{oPhone}</span>
                          <span>{formatDateArabic(o.created_at)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(o.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-xs font-bold text-amber-500 transition cursor-pointer"
                          >
                            تفاصيل / إتمام
                          </button>
                          <select
                            disabled={updatingStatusId === `order-${o.id}`}
                            value={o.status || ORDER_STAGES[0]}
                            onChange={(e) =>
                              void handleUpdateOrderStatus(o.id, e.target.value)
                            }
                            className={`px-2.5 py-1.5 rounded-lg border font-bold text-xs focus:outline-none focus:border-amber-400 ${inputSurface}`}
                          >
                            {ORDER_STAGES.map((stage) => (
                              <option key={stage} value={stage}>
                                {stage}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* نافذة تفاصيل طلب الشراء وإتمامه */}
      {activeOrder && (
        <div
          dir={pageDir}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            className={`max-w-lg w-full border rounded-3xl p-6 space-y-4 shadow-2xl ${cardSurface}`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/40 pb-3">
              <div>
                <h3 className="text-lg font-black text-amber-500">
                  تفاصيل الطلب: {activeOrder.tracking_code}
                </h3>
                <p className="text-xs opacity-70">
                  {formatDateArabic(activeOrder.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                إغلاق
              </button>
            </div>

            <div
              className={`space-y-2 text-xs sm:text-sm border rounded-2xl p-4 ${innerSurface}`}
            >
              <p>
                اسم العميل:{' '}
                <strong>{getCustomerName(activeOrder, 'غير مسجل')}</strong>
              </p>
              <p>
                رقم الهاتف:{' '}
                <strong dir="ltr">{getCustomerPhone(activeOrder)}</strong>
              </p>
              {activeOrder.customer_address && (
                <p>
                  العنوان: <strong>{activeOrder.customer_address}</strong>
                </p>
              )}
              {activeOrder.notes && (
                <p>
                  ملاحظات: <strong>{activeOrder.notes}</strong>
                </p>
              )}
              <p>
                الحالة الحالية:{' '}
                <strong className="text-emerald-500">
                  {activeOrder.status || 'قيد المراجعة'}
                </strong>
              </p>
              <p>
                الإجمالي:{' '}
                <strong className="text-amber-500">
                  {getOrderTotalAmount(activeOrder).toLocaleString()} ج.م
                </strong>
              </p>
            </div>

            <div
              className={`space-y-1.5 border rounded-2xl p-4 text-xs ${innerSurface}`}
            >
              <p className="font-bold text-amber-500 mb-1">عناصر الطلب:</p>
              {parseOrderItems(activeOrder.items).map((item, idx) => (
                <div
                  key={`modal-order-item-${idx}`}
                  className="flex justify-between items-center py-1 border-b border-slate-700/30 last:border-0"
                >
                  <span className="font-bold">
                    {item.name || item.product_name || 'منتج'}
                  </span>
                  <span>
                    {Number(item.quantity || 1)} ×{' '}
                    {Number(item.price || 0).toLocaleString()} ج.م
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap gap-2">
                {sanitizePhoneDigits(
                  activeOrder.customer_phone || activeOrder.phone
                ) && (
                  <>
                    <a
                      href={`tel:${sanitizePhoneDigits(
                        activeOrder.customer_phone || activeOrder.phone
                      )}`}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                    >
                      اتصال بالعميل
                    </a>
                    <a
                      href={`https://wa.me/${sanitizePhoneDigits(
                        activeOrder.customer_phone || activeOrder.phone
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                    >
                      واتساب العميل
                    </a>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={updatingStatusId === `order-${activeOrder.id}`}
                onClick={() =>
                  void handleUpdateOrderStatus(activeOrder.id, 'تم الاستلام')
                }
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-60"
              >
                إتمام الطلب (تم الاستلام)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* نافذة تفاصيل طلب الصيانة وإتمامه */}
      {activeRepair && (
        <div
          dir={pageDir}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            className={`max-w-lg w-full border rounded-3xl p-6 space-y-4 shadow-2xl ${cardSurface}`}
          >
            <div className="flex items-center justify-between border-b border-slate-700/40 pb-3">
              <div>
                <h3 className="text-lg font-black text-sky-500">
                  تفاصيل الصيانة: {activeRepair.tracking_code}
                </h3>
                <p className="text-xs opacity-70">
                  {formatDateArabic(activeRepair.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRepairId(null)}
                className="px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                إغلاق
              </button>
            </div>

            <div
              className={`space-y-2 text-xs sm:text-sm border rounded-2xl p-4 ${innerSurface}`}
            >
              <p>
                موديل الجهاز:{' '}
                <strong className="text-amber-500">
                  {activeRepair.device_model}
                </strong>
              </p>
              <p>
                اسم العميل:{' '}
                <strong>{getCustomerName(activeRepair, 'غير محدد')}</strong>
              </p>
              <p>
                رقم الهاتف:{' '}
                <strong dir="ltr">{getCustomerPhone(activeRepair)}</strong>
              </p>
              <p>
                وصف العطل: <strong>{getRepairIssue(activeRepair)}</strong>
              </p>
              <p>
                الحالة الحالية:{' '}
                <strong className="text-emerald-500">
                  {activeRepair.status || 'قيد المراجعة'}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap gap-2">
                {sanitizePhoneDigits(
                  activeRepair.customer_phone || activeRepair.phone
                ) && (
                  <>
                    <a
                      href={`tel:${sanitizePhoneDigits(
                        activeRepair.customer_phone || activeRepair.phone
                      )}`}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                    >
                      اتصال بالعميل
                    </a>
                    <a
                      href={`https://wa.me/${sanitizePhoneDigits(
                        activeRepair.customer_phone || activeRepair.phone
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white"
                    >
                      واتساب العميل
                    </a>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={updatingStatusId === `repair-${activeRepair.id}`}
                onClick={() =>
                  void handleUpdateRepairStatus(activeRepair.id, 'تم الاستلام')
                }
                className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-60"
              >
                إتمام الصيانة (تم الاستلام)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
