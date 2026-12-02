'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

const BUCKET_NAME = 'product-images';
const THEME_STORAGE_KEY = 'elbatal_phone_theme_mode_v1';
const CUSTOM_PROMOS_STORAGE_KEY = 'elbatal_phone_custom_promos_v1';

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
  'ضمان شهر كامل من البطل فون',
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
  price?: number | string;
  quantity?: number | string;
}

interface RepairRequest {
  id: number | string;
  tracking_code: string;
  device_model: string;
  issue_description: string;
  customer_phone?: string | null;
  customer_name?: string | null;
  status?: string;
  created_at?: string;
}

interface OrderRecord {
  id: number | string;
  tracking_code: string;
  total_amount: number | string;
  customer_phone?: string | null;
  customer_name?: string | null;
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
  tag?: string;
  isCustom?: boolean;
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
  const supabase = createClient();

  const [isDarkMode, setIsDarkMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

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
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showAddProductForm, setShowAddProductForm] = useState(true);

  // إدارة صور وعروض الإعلانات المتحركة من الأدمن
  const [adminPromos, setAdminPromos] = useState<AdminPromoSlide[]>([]);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoBadge, setPromoBadge] = useState('عرض حصري • البطل فون');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoImageUrl, setPromoImageUrl] = useState('');
  const [promoFile, setPromoFile] = useState<File | null>(null);
  const [promoFileKey, setPromoFileKey] = useState(0);
  const [promoSaving, setPromoSaving] = useState(false);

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
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'light') {
        setIsDarkMode(false);
      } else if (savedTheme === 'dark') {
        setIsDarkMode(true);
      }

      const savedPromos = localStorage.getItem(CUSTOM_PROMOS_STORAGE_KEY);
      if (savedPromos) {
        const parsed = JSON.parse(savedPromos);
        if (Array.isArray(parsed)) {
          setAdminPromos(parsed);
        }
      }
    } catch {
      // تجاهل
    }
  }, []);

  const toggleThemeMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // تجاهل
      }
      return next;
    });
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

  const loadAdminData = async () => {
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

      if (!altRes.error && Array.isArray(altRes.data) && altRes.data.length > 0) {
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
  };

  useEffect(() => {
    let active = true;

    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        if (data.user?.email) {
          setUserEmail(data.user.email);
          loadAdminData();
        }
      })
      .finally(() => {
        if (active) setLoadingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0] ?? null;
    if (!selectedFile) {
      setImageFile(null);
      return;
    }

    if (!selectedFile.type.startsWith('image/')) {
      setIsError(true);
      setMessage('يرجى اختيار ملف صورة صالح (JPG, PNG, WEBP...)');
      setImageFile(null);
      setFileInputKey((k) => k + 1);
      return;
    }

    setIsError(false);
    setMessage('');
    setImageFile(selectedFile);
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

  const uploadImageToBucket = async (file: File): Promise<string> => {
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
        badge: promoBadge.trim() || 'عرض حصري • البطل فون',
        title: promoTitle.trim(),
        desc:
          promoDesc.trim() ||
          'إعلان وعرض جديد من متجر البطل فون — متاح الآن.',
        cta: 'تصفح العروض',
        targetId: 'products-section',
        imageUrl: resolvedImage,
        tag: 'إعلان الأدمن',
        isCustom: true,
      };

      const updated = [newSlide, ...adminPromos];
      setAdminPromos(updated);
      try {
        localStorage.setItem(CUSTOM_PROMOS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        setIsError(true);
        setMessage(
          'تمت الإضافة مؤقتاً ولكن مساحة التخزين المحلية ممتلئة؛ يُنصح باستخدام رابط صورة مباشر.'
        );
        return;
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
        // تجاهل إذا لم يكن الجدول منشأً بعد
      }

      setPromoTitle('');
      setPromoDesc('');
      setPromoImageUrl('');
      setPromoFile(null);
      setPromoFileKey((k) => k + 1);
      setIsError(false);
      setMessage('تمت إضافة صورة العرض إلى الشريط المتحرك في الصفحة الرئيسية.');
    } finally {
      setPromoSaving(false);
    }
  };

  const handleDeleteAdminPromo = (id: string) => {
    const updated = adminPromos.filter((item) => item.id !== id);
    setAdminPromos(updated);
    try {
      localStorage.setItem(CUSTOM_PROMOS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // تجاهل
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsError(false);
    setSubmitting(true);

    try {
      let publicImageUrl: string | null = null;

      if (imageFile) {
        publicImageUrl = await uploadImageToBucket(imageFile);
      }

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
        image_url: publicImageUrl,
      };
      if (Number.isFinite(numericStock) && numericStock >= 0) {
        payload.stock = numericStock;
      }

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setIsError(true);
        setMessage(result.error || 'تعذر حفظ المنتج في قاعدة البيانات');
        return;
      }

      setName('');
      setPrice('');
      setStockInput('10');
      setCategory(PRODUCT_CATEGORIES[0].value);
      setWarrantyPeriod(WARRANTY_PRESETS[0]);
      setReturnPolicy(RETURN_POLICY_PRESETS[0]);
      setDescription('');
      setImageFile(null);
      setPreviewUrl(null);
      setFileInputKey((k) => k + 1);
      setIsError(false);
      setMessage('تم رفع الصورة وحفظ المنتج والضمان وسياسة الاسترجاع بنجاح');
      await loadAdminData();
    } catch (err: unknown) {
      setIsError(true);
      setMessage(
        err instanceof Error
          ? err.message
          : 'حدث خطأ أثناء رفع الصورة أو إضافة المنتج'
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
    (sum, o) => sum + (Number(o.total_amount) || 0),
    0
  );

  const deliveredSalesAmount = orders
    .filter((o) => o.status === 'تم الاستلام')
    .reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0);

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

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase();
    const matchesStatus =
      orderStatusFilter === 'all' ||
      (o.status || 'قيد المراجعة') === orderStatusFilter;
    if (!matchesStatus) return false;
    if (!q) return true;
    const itemsText = parseOrderItems(o.items)
      .map((it) => String(it.name || ''))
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
      String(r.issue_description || '').toLowerCase().includes(q) ||
      String(r.customer_phone || '').toLowerCase().includes(q) ||
      String(r.customer_name || '').toLowerCase().includes(q)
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
            `${i.name || 'منتج'} x${Number(i.quantity || 1)} (${Number(
              i.price || 0
            )})`
        )
        .join(' | ');
      return [
        o.tracking_code || '',
        o.status || 'قيد المراجعة',
        Number(o.total_amount || 0),
        o.customer_phone || '',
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

  if (loadingSession) {
    return (
      <div
        dir="rtl"
        className={`min-h-screen flex items-center justify-center p-6 ${
          isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#f5f7fa] text-slate-900'
        }`}
      >
        <div
          className={`px-6 py-4 rounded-2xl border text-sm font-bold text-amber-500 ${
            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          جاري التحقق من الجلسة...
        </div>
      </div>
    );
  }

  if (!userEmail) {
    return (
      <div
        dir="rtl"
        className={`min-h-screen flex items-center justify-center p-4 ${
          isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-[#f5f7fa] text-slate-900'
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
                تسجيل دخول الإدارة
              </h1>
              <p
                className={`text-xs mt-1 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                Elbatal Phone • لوحة التحكم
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
              <Link
                href="/"
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  isDarkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                }`}
              >
                العودة للمتجر
              </Link>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">
                البريد الإلكتروني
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
                كلمة المرور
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
              دخول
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
      dir="rtl"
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
              لوحة إدارة Elbatal Phone
            </h1>
            <p
              className={`text-xs mt-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              إدارة المنتجات والأرصدة والتقارير والضمان والاسترجاع والإعلانات والتقييمات وطلبات الصيانة والطلبات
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
              {isDarkMode ? '☀️ الوضع النهاري' : '🌙 الوضع الليلي'}
            </button>
            <Link
              href="/"
              className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-900'
              }`}
            >
              عرض المتجر
            </Link>
            <button
              type="button"
              onClick={() => {
                setShowAddProductForm(true);
                document
                  .getElementById('add-product-section')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs sm:text-sm font-black text-slate-950 transition cursor-pointer"
            >
              + إضافة منتج
            </button>
            <button
              type="button"
              onClick={handleExportOrdersCsv}
              className="px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs sm:text-sm font-bold text-emerald-500 transition cursor-pointer"
            >
              تصدير تقرير الطلبات (CSV)
            </button>
            <button
              type="button"
              onClick={loadAdminData}
              className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold text-amber-500 transition cursor-pointer ${
                isDarkMode
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200'
              }`}
            >
              تحديث البيانات
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs sm:text-sm font-bold text-rose-500 transition cursor-pointer"
            >
              تسجيل خروج ({userEmail})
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
              إجمالي الطلبات
            </p>
            <p className="text-lg sm:text-xl font-black text-emerald-500 mt-1">
              {totalSalesAmount.toLocaleString()} ج.م
            </p>
            <p
              className={`text-[11px] mt-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              المُسلّم: {deliveredSalesAmount.toLocaleString()} ج.م
            </p>
          </div>

          <div className={`border rounded-2xl p-4 ${cardSurface}`}>
            <p
              className={`text-xs font-bold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              طلبات الشراء
            </p>
            <p className="text-lg sm:text-xl font-black mt-1">
              {orders.length}
            </p>
            <p className="text-[11px] text-amber-500 mt-1">
              قيد المراجعة:{' '}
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
              طلبات الصيانة
            </p>
            <p className="text-lg sm:text-xl font-black text-sky-500 mt-1">
              {repairs.length}
            </p>
            <p
              className={`text-[11px] mt-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              المصدر: {repairsTableName}
            </p>
          </div>

          <div className={`border rounded-2xl p-4 ${cardSurface}`}>
            <p
              className={`text-xs font-bold ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              المنتجات والأرصدة
            </p>
            <p className="text-lg sm:text-xl font-black text-amber-500 mt-1">
              {products.length} منتج
            </p>
            <p className="text-[11px] text-rose-500 mt-1">
              رصيد منخفض (≤3): {lowStockProducts.length}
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
              القيمة التقديرية للمخزون
            </p>
            <p className="text-lg sm:text-xl font-black mt-1">
              {inventoryValuation.toLocaleString()} ج.م
            </p>
            <p
              className={`text-[11px] mt-1 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              متوسط التقييم: {averageRating} / 5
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
                إدارة صور وعروض الإعلانات المتحركة ({adminPromos.length})
              </h2>
              <p
                className={`text-xs ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                أضف أو ارفع صورة إعلان لتظهر مباشرة ضمن الشريط المتحرك في الصفحة الرئيسية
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
              placeholder="عنوان العرض أو الإعلان *"
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
            />
            <input
              type="text"
              value={promoBadge}
              onChange={(e) => setPromoBadge(e.target.value)}
              placeholder="شارة الإعلان"
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
            />
            <input
              type="text"
              value={promoImageUrl}
              onChange={(e) => setPromoImageUrl(e.target.value)}
              placeholder="رابط صورة الإعلان (URL)"
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
            />
            <label className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-dashed border-amber-500 text-amber-500 text-xs font-black flex items-center justify-center cursor-pointer hover:bg-amber-500/25 transition truncate">
              <span>
                {promoFile
                  ? `✓ ${promoFile.name}`
                  : '📁 رفع صورة إعلان من الجهاز'}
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
              placeholder="وصف مختصر للإعلان..."
              className={`sm:col-span-2 lg:col-span-3 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
            />
            <button
              type="submit"
              disabled={promoSaving}
              className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm transition cursor-pointer"
            >
              {promoSaving ? 'جاري الحفظ...' : '+ إضافة إعلان بالصورة'}
            </button>
          </form>

          {adminPromos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {adminPromos.map((promo) => (
                <div
                  key={promo.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 ${innerSurface}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {promo.imageUrl && (
                      <img
                        src={promo.imageUrl}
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
                    onClick={() => handleDeleteAdminPromo(promo.id)}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-500 cursor-pointer shrink-0"
                  >
                    حذف
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* نموذج إضافة منتج جديد */}
        {showAddProductForm && (
          <form
            id="add-product-section"
            onSubmit={handleCreateProduct}
            className={`border rounded-3xl p-6 sm:p-8 space-y-4 max-w-3xl ${cardSurface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-black">إضافة منتج جديد</h2>
              <button
                type="button"
                onClick={() => setShowAddProductForm(false)}
                className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                  isDarkMode
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                إخفاء النموذج
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">
                اسم المنتج *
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
                  السعر (ج.م) *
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
                  الرصيد / الكمية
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
                  الفئة *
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
                  فترة الضمان *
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
                  سياسة الاسترجاع والاستبدال *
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
                المواصفات *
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

            <div>
              <label className="block text-xs font-bold mb-1.5">
                صورة المنتج (اختياري)
              </label>
              <input
                key={fileInputKey}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className={`w-full px-4 py-2.5 rounded-xl border file:ml-4 file:px-3.5 file:py-1.5 file:rounded-lg file:border-0 file:bg-amber-500 file:text-slate-950 file:font-extrabold file:text-xs file:cursor-pointer text-sm focus:outline-none focus:border-amber-400 ${inputSurface}`}
              />

              {previewUrl && (
                <div
                  className={`mt-3 flex items-center gap-4 p-3 rounded-2xl border ${innerSurface}`}
                >
                  <img
                    src={previewUrl}
                    alt="معاينة صورة المنتج"
                    className="w-20 h-20 object-cover rounded-xl border border-slate-700"
                  />
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-amber-500 truncate max-w-xs">
                      {imageFile?.name}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setFileInputKey((k) => k + 1);
                      }}
                      className="text-rose-500 hover:underline font-bold cursor-pointer"
                    >
                      إزالة الصورة
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-black text-sm transition cursor-pointer"
            >
              {submitting ? 'جاري الرفع والحفظ...' : 'حفظ المنتج'}
            </button>
          </form>
        )}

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
                تعديل الصنف والرصيد مباشرة ومتابعة الأصناف والكميات وتقارير الفئات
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
                              disabled={savingProductId === key}
                              onClick={() =>
                                handleSaveProductStockAndCategory(prod)
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-xs font-bold text-emerald-500 transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
                            >
                              {savingProductId === key
                                ? 'جاري الحفظ...'
                                : 'حفظ التعديل'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(prod.id)}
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
                      onClick={() => handleDeleteReview(rev.id)}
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
          <div
            className={`border rounded-3xl p-6 space-y-4 ${cardSurface}`}
          >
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
                {filteredRepairs.map((r) => (
                  <div
                    key={r.id}
                    className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-2 ${innerSurface}`}
                  >
                    <div className="flex justify-between items-center gap-2 font-bold text-amber-500">
                      <span>{r.device_model}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(r.tracking_code)}
                        className="hover:underline cursor-pointer"
                      >
                        {r.tracking_code}
                      </button>
                    </div>
                    <p>{r.issue_description}</p>
                    <div
                      className={`flex flex-wrap justify-between items-center gap-2 text-xs pt-1 ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span dir="ltr">{r.customer_phone || '—'}</span>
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
                            handleUpdateRepairStatus(r.id, e.target.value)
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
                ))}
              </div>
            )}
          </div>

          <div
            className={`border rounded-3xl p-6 space-y-4 ${cardSurface}`}
          >
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="text-lg font-black">
                الطلبات ({filteredOrders.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="بحث بكود أو هاتف..."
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
                  return (
                    <div
                      key={o.id}
                      className={`p-4 rounded-2xl border text-xs sm:text-sm space-y-2 ${innerSurface}`}
                    >
                      <div className="flex justify-between items-center gap-2 font-bold">
                        <button
                          type="button"
                          onClick={() => handleCopyCode(o.tracking_code)}
                          className="text-emerald-500 hover:underline cursor-pointer"
                        >
                          {o.tracking_code}
                        </button>
                        <span className="text-amber-500">
                          {Number(o.total_amount || 0).toLocaleString()} ج.م
                        </span>
                      </div>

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
                                {item.name || 'منتج'}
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
                          <span>{o.customer_phone || 'بدون رقم هاتف'}</span>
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
                              handleUpdateOrderStatus(o.id, e.target.value)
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
          dir="rtl"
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
                <strong>{activeOrder.customer_name || 'غير مسجل'}</strong>
              </p>
              <p>
                رقم الهاتف:{' '}
                <strong dir="ltr">
                  {activeOrder.customer_phone || 'غير مسجل'}
                </strong>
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
                  {Number(activeOrder.total_amount || 0).toLocaleString()} ج.م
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
                  <span className="font-bold">{item.name || 'منتج'}</span>
                  <span>
                    {Number(item.quantity || 1)} ×{' '}
                    {Number(item.price || 0).toLocaleString()} ج.م
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap gap-2">
                {sanitizePhoneDigits(activeOrder.customer_phone) && (
                  <>
                    <a
                      href={`tel:${sanitizePhoneDigits(
                        activeOrder.customer_phone
                      )}`}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                    >
                      اتصال بالعميل
                    </a>
                    <a
                      href={`https://wa.me/${sanitizePhoneDigits(
                        activeOrder.customer_phone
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
                  handleUpdateOrderStatus(activeOrder.id, 'تم الاستلام')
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
          dir="rtl"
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
              {activeRepair.customer_name && (
                <p>
                  اسم العميل: <strong>{activeRepair.customer_name}</strong>
                </p>
              )}
              <p>
                رقم الهاتف:{' '}
                <strong dir="ltr">
                  {activeRepair.customer_phone || 'غير مسجل'}
                </strong>
              </p>
              <p>
                وصف العطل: <strong>{activeRepair.issue_description}</strong>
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
                {sanitizePhoneDigits(activeRepair.customer_phone) && (
                  <>
                    <a
                      href={`tel:${sanitizePhoneDigits(
                        activeRepair.customer_phone
                      )}`}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                    >
                      اتصال بالعميل
                    </a>
                    <a
                      href={`https://wa.me/${sanitizePhoneDigits(
                        activeRepair.customer_phone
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
                  handleUpdateRepairStatus(activeRepair.id, 'تم الاستلام')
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
