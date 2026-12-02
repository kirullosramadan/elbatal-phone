'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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

interface SubCategoryItem {
  value: string;
  label: string;
  matchCategories: string[];
}

interface MainCategoryGroup {
  id: string;
  label: string;
  icon: string;
  circleImage: string;
  primaryFilterValue: string;
  matchCategories: string[];
  subCategories: SubCategoryItem[];
}

const CART_STORAGE_KEY = 'elbatal_phone_cart_v1';
const CUSTOM_PROMOS_STORAGE_KEY = 'elbatal_phone_custom_promos_v1';
const THEME_STORAGE_KEY = 'elbatal_phone_theme_mode_v1';
const MAX_PROMO_IMAGE_BYTES = 1.5 * 1024 * 1024;
const STORE_PHONE_PRIMARY = '01070022015';
const STORE_WHATSAPP_URL = 'https://wa.me/201070022015';

const MAIN_CATEGORY_GROUPS: MainCategoryGroup[] = [
  {
    id: 'all',
    label: 'الكل',
    icon: '🏪',
    circleImage: '/images/ab-logo.png',
    primaryFilterValue: 'all',
    matchCategories: [],
    subCategories: [],
  },
  {
    id: 'phones_group',
    label: 'الهواتف',
    icon: '📱',
    circleImage:
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_phones',
    matchCategories: ['phones', 'phones_new', 'phones_used'],
    subCategories: [
      {
        value: 'group_phones',
        label: 'كل الهواتف',
        matchCategories: ['phones', 'phones_new', 'phones_used'],
      },
      {
        value: 'phones_new',
        label: 'موبايلات جديدة',
        matchCategories: ['phones_new'],
      },
      {
        value: 'phones_used',
        label: 'موبايلات مستعملة',
        matchCategories: ['phones_used'],
      },
    ],
  },
  {
    id: 'chargers_cables_group',
    label: 'الشواحن والكابلات',
    icon: '🔌',
    circleImage:
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_chargers_cables',
    matchCategories: [
      'chargers_cables_type_c',
      'chargers_cables_iphone',
      'chargers_cables_micro',
      'car_chargers',
      'cables',
    ],
    subCategories: [
      {
        value: 'group_chargers_cables',
        label: 'الكل (شواحن وكابلات)',
        matchCategories: [
          'chargers_cables_type_c',
          'chargers_cables_iphone',
          'chargers_cables_micro',
          'car_chargers',
          'cables',
        ],
      },
      {
        value: 'chargers_cables_type_c',
        label: 'تايب سي',
        matchCategories: ['chargers_cables_type_c'],
      },
      {
        value: 'chargers_cables_iphone',
        label: 'آيفون',
        matchCategories: ['chargers_cables_iphone'],
      },
      {
        value: 'chargers_cables_micro',
        label: 'ميكرو',
        matchCategories: ['chargers_cables_micro'],
      },
      {
        value: 'car_chargers',
        label: 'شواحن سيارات',
        matchCategories: ['car_chargers'],
      },
      {
        value: 'cables',
        label: 'كابلات',
        matchCategories: ['cables'],
      },
    ],
  },
  {
    id: 'mobile_accessories_group',
    label: 'الإكسسوارات',
    icon: '🛡️',
    circleImage:
      'https://images.unsplash.com/photo-1601593346740-925612772716?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_mobile_accessories',
    matchCategories: [
      'accessories',
      'accessories_cases',
      'accessories_screens',
      'power_banks',
      'smart_watches',
    ],
    subCategories: [
      {
        value: 'group_mobile_accessories',
        label: 'كل الإكسسوارات',
        matchCategories: [
          'accessories',
          'accessories_cases',
          'accessories_screens',
          'power_banks',
          'smart_watches',
        ],
      },
      {
        value: 'accessories_cases',
        label: 'جرابات',
        matchCategories: ['accessories_cases'],
      },
      {
        value: 'accessories_screens',
        label: 'إسكرينات',
        matchCategories: ['accessories_screens'],
      },
      {
        value: 'power_banks',
        label: 'باور بنك',
        matchCategories: ['power_banks'],
      },
      {
        value: 'smart_watches',
        label: 'ساعات ذكية',
        matchCategories: ['smart_watches'],
      },
    ],
  },
  {
    id: 'audio_group',
    label: 'الصوتيات',
    icon: '🎧',
    circleImage:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_audio',
    matchCategories: ['audio_handsfree', 'audio_airpods', 'audio_speakers'],
    subCategories: [
      {
        value: 'group_audio',
        label: 'كل الصوتيات',
        matchCategories: ['audio_handsfree', 'audio_airpods', 'audio_speakers'],
      },
      {
        value: 'audio_handsfree',
        label: 'هاند فري',
        matchCategories: ['audio_handsfree'],
      },
      {
        value: 'audio_airpods',
        label: 'إيربودز',
        matchCategories: ['audio_airpods'],
      },
      {
        value: 'audio_speakers',
        label: 'صب / سماعات',
        matchCategories: ['audio_speakers'],
      },
    ],
  },
  {
    id: 'home_appliances_group',
    label: 'الأجهزة المنزلية',
    icon: '🏠',
    circleImage:
      'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_home_appliances',
    matchCategories: [
      'home_appliances',
      'home_large',
      'home_small',
      'home_kitchen',
      'home_cooling',
    ],
    subCategories: [
      {
        value: 'group_home_appliances',
        label: 'كل الأجهزة المنزلية',
        matchCategories: [
          'home_appliances',
          'home_large',
          'home_small',
          'home_kitchen',
          'home_cooling',
        ],
      },
      {
        value: 'home_large',
        label: 'أجهزة منزلية كبيرة',
        matchCategories: ['home_large'],
      },
      {
        value: 'home_small',
        label: 'أجهزة منزلية صغيرة',
        matchCategories: ['home_small'],
      },
      {
        value: 'home_kitchen',
        label: 'أجهزة مطبخ',
        matchCategories: ['home_kitchen'],
      },
      {
        value: 'home_cooling',
        label: 'مراوح ومبردات',
        matchCategories: ['home_cooling'],
      },
    ],
  },
  {
    id: 'computer_laptop_group',
    label: 'الكمبيوتر واللاب توب',
    icon: '💻',
    circleImage:
      'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_computer_laptop',
    matchCategories: [
      'computer_laptop',
      'laptops',
      'mouse_keyboard',
      'laptop_bags',
      'external_hdd',
      'monitors',
      'routers',
      'printers',
      'cctv_cameras',
    ],
    subCategories: [
      {
        value: 'group_computer_laptop',
        label: 'كل قسم الكمبيوتر واللاب توب',
        matchCategories: [
          'computer_laptop',
          'laptops',
          'mouse_keyboard',
          'laptop_bags',
          'external_hdd',
          'monitors',
          'routers',
          'printers',
          'cctv_cameras',
        ],
      },
      {
        value: 'laptops',
        label: 'لاب توب',
        matchCategories: ['laptops'],
      },
      {
        value: 'mouse_keyboard',
        label: 'ماوس وكيبورد',
        matchCategories: ['mouse_keyboard'],
      },
      {
        value: 'laptop_bags',
        label: 'شنط',
        matchCategories: ['laptop_bags'],
      },
      {
        value: 'external_hdd',
        label: 'هارد خارجي',
        matchCategories: ['external_hdd'],
      },
      {
        value: 'monitors',
        label: 'شاشات',
        matchCategories: ['monitors'],
      },
      {
        value: 'routers',
        label: 'راوتر',
        matchCategories: ['routers'],
      },
      {
        value: 'printers',
        label: 'طابعات',
        matchCategories: ['printers'],
      },
      {
        value: 'cctv_cameras',
        label: 'كاميرات مراقبة',
        matchCategories: ['cctv_cameras'],
      },
    ],
  },
  {
    id: 'gaming_group',
    label: 'الألعاب والإكسسوارات',
    icon: '🎮',
    circleImage:
      'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_gaming',
    matchCategories: [
      'gaming',
      'playstation',
      'game_controllers',
      'game_discs',
      'gaming_accessories',
    ],
    subCategories: [
      {
        value: 'group_gaming',
        label: 'كل قسم الألعاب',
        matchCategories: [
          'gaming',
          'playstation',
          'game_controllers',
          'game_discs',
          'gaming_accessories',
        ],
      },
      {
        value: 'playstation',
        label: 'بلايستيشن',
        matchCategories: ['playstation'],
      },
      {
        value: 'game_controllers',
        label: 'أذرع التحكم',
        matchCategories: ['game_controllers'],
      },
      {
        value: 'game_discs',
        label: 'أسطوانات اللعب',
        matchCategories: ['game_discs'],
      },
      {
        value: 'gaming_accessories',
        label: 'إكسسوار الألعاب',
        matchCategories: ['gaming_accessories'],
      },
    ],
  },
];

const QUICK_SUB_TABS: { value: string; label: string; icon: string }[] = [
  { value: 'all', label: 'الكل', icon: '🏪' },
  { value: 'group_phones', label: 'الهواتف', icon: '📱' },
  { value: 'group_chargers_cables', label: 'شواحن وكابلات', icon: '🔌' },
  { value: 'group_mobile_accessories', label: 'الإكسسوارات', icon: '🛡️' },
  { value: 'group_audio', label: 'الصوتيات', icon: '🎧' },
  { value: 'group_home_appliances', label: 'الأجهزة المنزلية', icon: '🏠' },
  { value: 'group_computer_laptop', label: 'كمبيوتر ولاب توب', icon: '💻' },
  { value: 'group_gaming', label: 'ألعاب وإكسسوارات', icon: '🎮' },
];

const CATEGORY_LABELS_MAP: Record<string, string> = {
  phones: 'هواتف ذكية',
  phones_new: 'هواتف ذكية — جديدة',
  phones_used: 'هواتف ذكية — مستعملة',
  chargers_cables_type_c: 'شواحن وكابلات — تايب سي',
  chargers_cables_iphone: 'شواحن وكابلات — آيفون',
  chargers_cables_micro: 'شواحن وكابلات — ميكرو',
  car_chargers: 'شواحن سيارات',
  cables: 'كابلات',
  accessories: 'إكسسوارات',
  accessories_cases: 'إكسسوارات — جرابات',
  accessories_screens: 'إكسسوارات — إسكرينات',
  audio_handsfree: 'صوتيات — هاند فري',
  audio_airpods: 'صوتيات — إيربودز',
  audio_speakers: 'صوتيات — صب / سماعات',
  power_banks: 'باور بنك',
  smart_watches: 'الساعات الذكية',
  home_appliances: 'أجهزة منزلية',
  home_large: 'أجهزة منزلية — أجهزة كبيرة',
  home_small: 'أجهزة منزلية — أجهزة صغيرة',
  home_kitchen: 'أجهزة منزلية — مطبخ',
  home_cooling: 'أجهزة منزلية — مراوح ومبردات',
  computer_laptop: 'كمبيوتر ولاب توب',
  laptops: 'كمبيوتر ولاب توب — لاب توب',
  mouse_keyboard: 'كمبيوتر ولاب توب — ماوس وكيبورد',
  laptop_bags: 'كمبيوتر ولاب توب — شنط',
  external_hdd: 'كمبيوتر ولاب توب — هارد خارجي',
  monitors: 'كمبيوتر ولاب توب — شاشات',
  routers: 'كمبيوتر ولاب توب — راوتر',
  printers: 'كمبيوتر ولاب توب — طابعات',
  cctv_cameras: 'كمبيوتر ولاب توب — كاميرات مراقبة',
  gaming: 'ألعاب وإكسسوارات',
  playstation: 'ألعاب — بلايستيشن',
  game_controllers: 'ألعاب — أذرع التحكم',
  game_discs: 'ألعاب — أسطوانات اللعب',
  gaming_accessories: 'ألعاب — إكسسوار الألعاب',
};

const ANNOUNCEMENTS: PromoSlide[] = [
  {
    id: 'promo-1',
    badge: 'عرض خاص • البطل ستور • البطل فون',
    title: 'أحدث الهواتف الذكية الجديدة والمستعملة بضمان وفحص شامل',
    desc: 'تشكيلة مختارة من الهواتف والشواحن والكابلات والإكسسوارات والصوتيات والأجهزة المنزلية والكمبيوتر والألعاب مع توضيح الضمان والاسترجاع.',
    cta: 'تصفح المنتجات',
    targetId: 'products-section',
    imageUrl:
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=900&q=80',
    tag: 'هواتف وعروض',
  },
  {
    id: 'promo-2',
    badge: 'صيانة هاردوير متخصصة',
    title: 'تشخيص دقيق وفحص حراري وحقن فولتية ولحام دقيق للموبايل',
    desc: 'سجّل طلب الصيانة إلكترونياً واحصل على كود تتبع لمتابعة حالة جهازك خطوة بخطوة.',
    cta: 'اطلب صيانة الآن',
    targetId: 'repair-section',
    imageUrl:
      'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=900&q=80',
    tag: 'صيانة احترافية',
  },
  {
    id: 'promo-3',
    badge: 'البطل للتوصيل المنزلي',
    title: 'توصيل سريع داخل القنطرة غرب ومحافظة الإسماعيلية',
    desc: 'اطلب منتجاتك مباشرة من السلة وتابع حالة الطلب لحظة بلحظة عبر كود التتبع الخاص بك.',
    cta: 'تتبع طلبك',
    targetId: 'tracking-section',
    imageUrl:
      'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=900&q=80',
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
  'INFINIX',
  'ANKER',
  'JOYROOM',
  'HUAWEI',
  'LENOVO',
];

function getStageIndex(status?: string | null): number {
  const normalized = (status || '').trim();
  const exactIndex = TRACKING_STAGES.indexOf(normalized);
  if (exactIndex !== -1) return exactIndex;

  if (normalized.includes('تم الاستلام') || normalized.includes('مكتمل')) {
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

function matchesSelectedCategory(
  productCategory: string,
  selectedValue: string
): boolean {
  if (selectedValue === 'all') return true;

  for (const group of MAIN_CATEGORY_GROUPS) {
    if (group.primaryFilterValue === selectedValue) {
      return group.matchCategories.includes(productCategory);
    }
    for (const sub of group.subCategories) {
      if (sub.value === selectedValue) {
        return sub.matchCategories.includes(productCategory);
      }
    }
  }

  return productCategory === selectedValue;
}

export default function StoreHomePage() {
  const supabase = useMemo(() => createClient(), []);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [currentYear, setCurrentYear] = useState('2026');
  const [isDarkMode, setIsDarkMode] = useState(false);

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState('all');
  // القسم المثبّت بالضغط (يظل ثابتاً حتى اختيار قسم رئيسي آخر أو الضغط على "الكل")
  const [pinnedGroupId, setPinnedGroupId] = useState<string>('all');
  // القسم الذي يمر عليه الماوس مؤقتاً (Hover preview)
  const [hoveredGroupId, setHoveredGroupId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>(
    'default'
  );
  const [slideIndex, setSlideIndex] = useState(0);

  const [customPromos, setCustomPromos] = useState<PromoSlide[]>([]);
  const [showPromoUploader, setShowPromoUploader] = useState(false);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoBadge, setPromoBadge] = useState('عرض حصري • البطل فون');
  const [promoImageUrl, setPromoImageUrl] = useState('');
  const [promoTargetId] = useState('products-section');
  const [promoSaving, setPromoSaving] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState('');
  const [promoFeedbackIsError, setPromoFeedbackIsError] = useState(false);

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);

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
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark') {
        setIsDarkMode(true);
      }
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

  useEffect(() => {
    let active = true;

    const resolveAdminRole = async (userId?: string, metadataRole?: unknown) => {
      if (!active) return;
      if (metadataRole === 'admin') {
        setIsAdminUser(true);
        return;
      }
      if (!userId) {
        setIsAdminUser(false);
        return;
      }
      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', userId)
          .maybeSingle();

        if (active) {
          setIsAdminUser(profile?.role === 'admin');
        }
      } catch {
        if (active) setIsAdminUser(false);
      }
    };

    const checkAdminRole = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        const role =
          user?.user_metadata?.role || user?.app_metadata?.role || null;
        await resolveAdminRole(user?.id, role);
      } catch {
        if (active) setIsAdminUser(false);
      }
    };

    checkAdminRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const role =
        session?.user?.user_metadata?.role ||
        session?.user?.app_metadata?.role ||
        null;
      void resolveAdminRole(session?.user?.id, role);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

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
        badge: 'منتج مميز • البطل فون',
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

  useEffect(() => {
    let mounted = true;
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

        if (!mounted) return;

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
        if (mounted) setLoadingProducts(false);
      }
    };

    void loadStoreData();
    return () => {
      mounted = false;
    };
  }, [supabase]);

  useEffect(() => {
    const len = allAnnouncements.length || 1;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % len);
    }, 4800);
    return () => clearInterval(timer);
  }, [allAnnouncements.length]);

  const handlePromoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPromoFeedback('');
    setPromoFeedbackIsError(false);
    if (!file) return;

    if (file.size > MAX_PROMO_IMAGE_BYTES) {
      setPromoFeedbackIsError(true);
      setPromoFeedback(
        'حجم الصورة كبير جداً (الحد الأقصى 1.5 ميجابايت). استخدم صورة أصغر أو رابطاً مباشراً.'
      );
      e.target.value = '';
      return;
    }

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
    setPromoFeedbackIsError(false);

    if (!promoTitle.trim()) {
      setPromoFeedbackIsError(true);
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
        setPromoFeedbackIsError(true);
        setPromoFeedback(
          'تمت إضافة العرض مؤقتاً لكن تعذر حفظه في التخزين المحلي لصغر المساحة.'
        );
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
      // تجاهل أخطاء التخزين المحلي
    }
  };

  // القسم الظاهر في شريط الأقسام الفرعية:
  // أثناء المرور بالماوس (hoveredGroupId) يعرض قسم المعاينة؛
  // وبعد خروج الماوس يعود إلى القسم المثبّت بالضغط (pinnedGroupId).
  const displayedSubGroup = useMemo(() => {
    const targetId = hoveredGroupId ?? pinnedGroupId;
    return (
      MAIN_CATEGORY_GROUPS.find((g) => g.id === targetId) ||
      MAIN_CATEGORY_GROUPS[0]
    );
  }, [hoveredGroupId, pinnedGroupId]);

  const pinnedMainGroup = useMemo(
    () =>
      MAIN_CATEGORY_GROUPS.find((g) => g.id === pinnedGroupId) ||
      MAIN_CATEGORY_GROUPS[0],
    [pinnedGroupId]
  );

  const filteredProducts = useMemo(() => {
    const base = products.filter((item) => {
      if (!item) return false;
      const matchesCategory = matchesSelectedCategory(
        item.category,
        selectedCategory
      );
      const q = searchQuery.trim().toLowerCase();
      const itemName = String(item.name ?? '').toLowerCase();
      const itemDesc = String(item.description ?? '').toLowerCase();
      const itemCatLabel = String(item.category_label ?? '').toLowerCase();
      const mappedCatLabel = String(
        CATEGORY_LABELS_MAP[item.category] ?? ''
      ).toLowerCase();

      const matchesSearch =
        !q ||
        itemName.includes(q) ||
        itemDesc.includes(q) ||
        itemCatLabel.includes(q) ||
        mappedCatLabel.includes(q);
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
      const composedIssue = issueDescription.trim();

      let code = '';
      let status = 'قيد المراجعة';
      let savedViaApi = false;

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
          savedViaApi = true;
          code =
            data.tracking_code ||
            data.repair?.tracking_code ||
            generateRepairTrackingCode();
          status = data.status || data.repair?.status || 'قيد المراجعة';
        }
      } catch {
        savedViaApi = false;
      }

      if (!savedViaApi) {
        code = code || generateRepairTrackingCode();
        const { error: directRepairError } = await supabase
          .from('repairs')
          .insert([
            {
              tracking_code: code,
              device_model: trimmedModel,
              issue_description: composedIssue,
              customer_phone: trimmedPhone,
              customer_address: trimmedAddress,
              status,
            },
          ]);

        if (directRepairError) {
          const { error: fallbackError } = await supabase
            .from('repairs')
            .insert([
              {
                tracking_code: code,
                device_model: trimmedModel,
                issue_description: `${composedIssue} — العنوان: ${trimmedAddress} | هاتف: ${trimmedPhone}`,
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
        subtitle: `${composedIssue} • العنوان: ${trimmedAddress}`,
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
      const [repairApiRes, orderApiRes] = await Promise.all([
        fetch(`/api/repairs?code=${encodeURIComponent(code)}`, {
          cache: 'no-store',
        }),
        fetch(`/api/orders?code=${encodeURIComponent(code)}`, {
          cache: 'no-store',
        }),
      ]);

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
  const centerShowcaseProduct = useMemo(() => {
    const withImage = products.filter((p) => Boolean(p.image_url));
    if (withImage.length > 0) {
      return withImage[safeIndex % withImage.length];
    }
    return products[safeIndex % (products.length || 1)] || null;
  }, [products, safeIndex]);

  const hasCartItems = cart.length > 0;
  const showRepairSteps = Boolean(repairResult || trackedItem);

  const brandHighlightClass = isDarkMode
    ? 'text-black bg-white px-2.5 py-0.5 rounded-md font-black inline-block'
    : 'text-black font-black underline decoration-[#16a34a] decoration-2 underline-offset-4';

  const circleCategories = MAIN_CATEGORY_GROUPS.filter((g) => g.id !== 'all');

  return (
    <div
      dir="rtl"
      className={`min-h-screen antialiased transition-colors duration-200 ${
        isDarkMode
          ? 'bg-[#0b1120] text-slate-100'
          : 'bg-[#f5f7fa] text-[#111827]'
      }`}
    >
      {/* الهيدر الرئيسي */}
      <header
        className={`sticky top-0 z-30 border-b shadow-xs transition-colors ${
          isDarkMode
            ? 'bg-[#111827] border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-[#111827]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          {/* هوية المتجر على اليمين: اسم البطل ستور فقط */}
          <div className="shrink-0">
            <h1 className="text-xl sm:text-2xl font-black leading-tight text-black dark:text-white">
              <span className={brandHighlightClass}>البطل ستور</span>
            </h1>
          </div>

          {/* شريط البحث */}
          <div
            className={`flex-1 min-w-[230px] max-w-xl flex rounded-xl overflow-hidden border focus-within:border-[#16a34a] focus-within:ring-2 focus-within:ring-[#16a34a]/20 ${
              isDarkMode
                ? 'bg-[#1e293b] border-slate-700'
                : 'bg-[#f8fafc] border-slate-300'
            }`}
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن موبايل، شاحن، كابل، إكسسوارات، صوتيات، أجهزة منزلية، لاب توب، ألعاب..."
              className={`w-full px-4 py-2.5 text-xs sm:text-sm focus:outline-none ${
                isDarkMode
                  ? 'bg-[#1e293b] text-white placeholder:text-slate-400'
                  : 'bg-white text-slate-900 placeholder:text-slate-400'
              }`}
            />
            <span className="px-4 flex items-center justify-center bg-[#16a34a] text-white font-black text-xs sm:text-sm shrink-0">
              بحث
            </span>
          </div>

          {/* عناصر التنقل */}
          <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold">
            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label="تبديل الوضع النهاري والليلي"
              className={`px-3.5 py-2 rounded-xl text-xs font-black border transition cursor-pointer inline-flex items-center gap-1.5 ${
                isDarkMode
                  ? 'bg-amber-400/15 border-amber-400/40 text-amber-300 hover:bg-amber-400/25'
                  : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <span>{isDarkMode ? '☀️ نهاري' : '🌙 ليلي'}</span>
            </button>

            <a
              href="#repair-section"
              className={`px-3.5 py-2 rounded-xl border transition ${
                isDarkMode
                  ? 'bg-[#1e293b] hover:bg-slate-700 text-slate-100 border-slate-700'
                  : 'bg-[#f8fafc] hover:bg-slate-100 text-slate-900 border-slate-200'
              }`}
            >
              قسم الصيانة
            </a>

            <a
              href="#products-section"
              className={`px-3.5 py-2 rounded-xl border transition ${
                isDarkMode
                  ? 'bg-[#1e293b] hover:bg-slate-700 text-slate-100 border-slate-700'
                  : 'bg-[#f8fafc] hover:bg-slate-100 text-slate-900 border-slate-200'
              }`}
            >
              المنتجات
            </a>

            <a
              href="#tracking-section"
              className={`px-3.5 py-2 rounded-xl border transition ${
                isDarkMode
                  ? 'bg-[#1e293b] hover:bg-slate-700 text-slate-100 border-slate-700'
                  : 'bg-[#f8fafc] hover:bg-slate-100 text-slate-900 border-slate-200'
              }`}
            >
              تتبع طلبك
            </a>

            {isAdminUser && (
              <Link
                href="/admin"
                className="px-3 py-2 rounded-xl text-[#16a34a] hover:underline font-black"
              >
                لوحة الإدارة
              </Link>
            )}

            {hasCartItems && (
              <a
                href="#cart-section"
                className="px-3.5 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-black transition shadow-xs"
              >
                السلة ({cart.reduce((s, c) => s + c.quantity, 0)})
              </a>
            )}
          </nav>
        </div>

        {/* شريط الأقسام الرئيسي والفرعي مع المعاينة بالماوس والتثبيت بالضغط */}
        <div
          onMouseLeave={() => setHoveredGroupId(null)}
          className="bg-[#2b2f36] text-white border-t border-slate-700/60"
        >
          <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center gap-2 overflow-x-auto text-xs sm:text-sm">
            {MAIN_CATEGORY_GROUPS.map((group) => {
              const isPinned = pinnedGroupId === group.id;
              const isHovered = hoveredGroupId === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onMouseEnter={() => setHoveredGroupId(group.id)}
                  onClick={() => {
                    setPinnedGroupId(group.id);
                    setHoveredGroupId(null);
                    setSelectedCategory(group.primaryFilterValue);
                  }}
                  className={`shrink-0 px-3.5 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                    isPinned
                      ? 'bg-[#16a34a] text-white font-black'
                      : isHovered
                      ? 'bg-white/20 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {group.label}
                </button>
              );
            })}
          </div>

          {displayedSubGroup.subCategories.length > 0 && (
            <div className="bg-[#1f2329] border-t border-white/10">
              <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs">
                <span className="shrink-0 font-black text-[#4ade80] ml-1">
                  {displayedSubGroup.icon} أقسام {displayedSubGroup.label}:
                </span>
                {displayedSubGroup.subCategories.map((sub) => {
                  const isSubActive = selectedCategory === sub.value;
                  return (
                    <button
                      key={sub.value}
                      type="button"
                      onClick={() => {
                        setPinnedGroupId(displayedSubGroup.id);
                        setHoveredGroupId(null);
                        setSelectedCategory(sub.value);
                      }}
                      className={`shrink-0 px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                        isSubActive
                          ? 'bg-[#ea580c] text-white font-black'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {sub.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-8">
        {/* 1. بانر الإعلانات المتحرك */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-3 rounded-2xl bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#16a34a] text-white p-5 flex flex-col justify-between shadow-xs border border-slate-800">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-white text-black text-xs font-black">
                البطل فون
              </span>
              <h2 className="text-lg font-black leading-snug">
                عروض الكاش والفحص الفوري قبل الاستلام
              </h2>
              <p className="text-xs text-slate-200 leading-relaxed">
                أحدث الهواتف الذكية والإكسسوارات والصوتيات والأجهزة المنزلية
                واللابتوب والألعاب بأسعار تنافسية وضمان واضح.
              </p>
            </div>
            <a
              href="#products-section"
              className="mt-4 inline-block text-center py-2.5 px-4 rounded-xl bg-white text-slate-950 font-black text-xs hover:bg-slate-100 transition"
            >
              تصفح العروض الآن
            </a>
          </div>

          <div
            className={`lg:col-span-6 rounded-2xl border p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4 transition-colors ${
              isDarkMode
                ? 'bg-[#111827] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-extrabold">
                  <span className="text-black bg-white px-2 py-0.5 rounded font-black">
                    البطل فون
                  </span>
                  <span className="text-[#16a34a]">{activeSlide.badge}</span>
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {safeIndex + 1} / {allAnnouncements.length}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black leading-snug">
                <span className={brandHighlightClass}>البطل فون</span> —{' '}
                {centerShowcaseProduct
                  ? `${centerShowcaseProduct.name} — ${Number(
                      centerShowcaseProduct.price || 0
                    ).toLocaleString()} ج.م`
                  : activeSlide.title}
              </h2>

              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {centerShowcaseProduct?.description || activeSlide.desc}
              </p>
            </div>

            <div
              className={`w-full h-44 rounded-xl border overflow-hidden relative flex items-center justify-center ${
                isDarkMode
                  ? 'bg-[#0f172a] border-slate-700'
                  : 'bg-[#f8fafc] border-slate-200'
              }`}
            >
              {centerShowcaseProduct?.image_url || activeSlide.imageUrl ? (
                <img
                  src={
                    centerShowcaseProduct?.image_url ||
                    activeSlide.imageUrl ||
                    ''
                  }
                  alt={centerShowcaseProduct?.name || activeSlide.title}
                  className="w-full h-full object-contain p-2 transition-transform duration-300 hover:scale-105"
                />
              ) : (
                <div className="text-center space-y-1 p-4">
                  <p className="text-sm font-black text-black dark:text-white">
                    البطل فون
                  </p>
                  <p className="text-xs text-slate-500">{activeSlide.title}</p>
                </div>
              )}
              <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-md bg-white text-black border border-slate-200 text-xs font-black shadow-xs">
                البطل فون
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              {centerShowcaseProduct ? (
                <Link
                  href={`/products/${centerShowcaseProduct.id}`}
                  className="px-5 py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm shadow-xs transition"
                >
                  عرض المنتج
                </Link>
              ) : (
                <a
                  href={`#${activeSlide.targetId}`}
                  className="px-5 py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm shadow-xs transition"
                >
                  {activeSlide.cta}
                </a>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex(
                      (prev) =>
                        (prev - 1 + allAnnouncements.length) %
                        allAnnouncements.length
                    )
                  }
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white hover:bg-slate-700'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
                  }`}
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
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white hover:bg-slate-700'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  التالي
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 rounded-2xl bg-gradient-to-b from-[#0284c7] to-[#0369a1] text-white p-5 flex flex-col justify-between shadow-xs">
            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-black">
                صيانة وتوصيل سريع
              </span>
              <h3 className="text-lg font-black leading-snug">
                تشخيص هاردوير وتتبع فوري بكود متابعة
              </h3>
              <p className="text-xs text-sky-100 leading-relaxed">
                سجّل طلب الصيانة أو تتبع شحنتك داخل القنطرة غرب ومحافظة
                الإسماعيلية خطوة بخطوة.
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a
                href="#repair-section"
                className="text-center py-2.5 px-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs transition"
              >
                اطلب صيانة
              </a>
              <a
                href="#tracking-section"
                className="text-center py-2.5 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-black text-xs transition"
              >
                تتبع طلبك
              </a>
            </div>
          </div>
        </section>

        {/* 2. شريط الأقسام الدائري التفاعلي بالصور الحقيقية أسفل البانر مباشرة */}
        <section
          aria-label="أقسام المتجر الدائرية"
          className={`rounded-2xl border p-4 sm:p-5 shadow-xs transition-colors ${
            isDarkMode
              ? 'bg-[#111827] border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 items-center justify-items-center">
            {circleCategories.map((group) => {
              const isSelected = pinnedGroupId === group.id;
              return (
                <button
                  key={`circle-cat-${group.id}`}
                  type="button"
                  onClick={() => {
                    setPinnedGroupId(group.id);
                    setHoveredGroupId(null);
                    setSelectedCategory(group.primaryFilterValue);
                    document
                      .getElementById('products-section')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="group w-full flex flex-col items-center gap-2.5 text-center cursor-pointer focus:outline-none"
                >
                  <div
                    className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 p-0.5 transition-all duration-200 shadow-xs ${
                      isSelected
                        ? 'border-[#16a34a] ring-4 ring-[#16a34a]/20 scale-105'
                        : isDarkMode
                        ? 'border-slate-700 group-hover:border-[#16a34a] bg-[#1e293b]'
                        : 'border-slate-200 group-hover:border-[#16a34a] bg-slate-50'
                    }`}
                  >
                    <img
                      src={group.circleImage}
                      alt={group.label}
                      className="w-full h-full object-cover rounded-full group-hover:scale-105 transition duration-300"
                    />
                  </div>
                  <span
                    className={`text-xs sm:text-sm font-black leading-tight ${
                      isSelected ? 'text-[#16a34a]' : ''
                    }`}
                  >
                    {group.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          className={`rounded-2xl border p-5 sm:p-7 shadow-xs space-y-5 transition-colors ${
            isDarkMode
              ? 'bg-[#111827] border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#16a34a] animate-ping" />
              <span className="text-xs sm:text-sm font-black">
                عروض المنتجات والإعلانات المتحركة بالصور —{' '}
                <span className={brandHighlightClass}>البطل فون</span>
              </span>
            </div>

            {isAdminUser && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPromoUploader((prev) => !prev)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-black transition cursor-pointer"
                >
                  {showPromoUploader
                    ? 'إغلاق رفع صورة الإعلان'
                    : '+ رفع / إضافة صورة إعلان (أدمن)'}
                </button>
              </div>
            )}
          </div>

          {isAdminUser && showPromoUploader && (
            <form
              onSubmit={handleAddPromoSlide}
              className={`rounded-xl border p-4 space-y-3 ${
                isDarkMode
                  ? 'bg-[#1e293b] border-slate-700'
                  : 'bg-[#f8fafc] border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-black">
                  إضافة أو رفع صورة إعلان جديدة إلى الشريط المتحرك
                </p>
                {customPromos.length > 0 && (
                  <span
                    className={`text-xs font-medium ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    الإعلانات المضافة: {customPromos.length}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={promoTitle}
                  onChange={(e) => setPromoTitle(e.target.value)}
                  placeholder="عنوان العرض أو الإعلان *"
                  className={`px-3 py-2 rounded-lg border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#0f172a] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                <input
                  type="text"
                  value={promoBadge}
                  onChange={(e) => setPromoBadge(e.target.value)}
                  placeholder="شارة العرض (مثال: خصم خاص)"
                  className={`px-3 py-2 rounded-lg border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#0f172a] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                <input
                  type="text"
                  value={promoImageUrl}
                  onChange={(e) => setPromoImageUrl(e.target.value)}
                  placeholder="رابط صورة الإعلان (URL)"
                  className={`px-3 py-2 rounded-lg border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#0f172a] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                <label className="px-3 py-2 rounded-lg bg-[#16a34a]/10 border border-dashed border-[#16a34a] text-[#16a34a] text-xs font-black flex items-center justify-center cursor-pointer hover:bg-[#16a34a]/20 transition">
                  <span>📁 رفع صورة من الجهاز</span>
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
                  placeholder="وصف مختصر للإعلان أو السعر..."
                  className={`sm:col-span-2 px-3 py-2 rounded-lg border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#0f172a] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
                <button
                  type="submit"
                  disabled={promoSaving}
                  className="py-2 px-4 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm transition cursor-pointer"
                >
                  {promoSaving ? 'جاري النشر...' : 'نشر صورة الإعلان'}
                </button>
              </div>

              {promoImageUrl && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={promoImageUrl}
                    alt="معاينة الإعلان"
                    className="w-20 h-20 rounded-xl object-contain border border-slate-300 bg-white p-1"
                  />
                  <span className="text-xs text-[#16a34a] font-bold">
                    معاينة صورة الإعلان جاهزة للنشر
                  </span>
                </div>
              )}

              {promoFeedback && (
                <p
                  className={`text-xs sm:text-sm font-bold ${
                    promoFeedbackIsError ? 'text-rose-500' : 'text-[#16a34a]'
                  }`}
                >
                  {promoFeedback}
                </p>
              )}

              {customPromos.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/40">
                  {customPromos.map((item) => (
                    <span
                      key={item.id}
                      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-bold ${
                        isDarkMode
                          ? 'bg-[#0f172a] border-slate-700 text-slate-200'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      <span>{item.title}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCustomPromo(item.id)}
                        className="text-rose-500 hover:text-rose-700 font-black cursor-pointer"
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

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 transition-all duration-500">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[#16a34a] text-xs font-extrabold">
                {activeSlide.badge}
              </span>
              <h2 className="text-xl sm:text-3xl font-black leading-snug">
                {activeSlide.title}
              </h2>
              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {activeSlide.desc}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <a
                  href={`#${activeSlide.targetId}`}
                  className="px-5 py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm shadow-xs transition"
                >
                  {activeSlide.cta}
                </a>
                <span
                  className={`text-xs font-medium ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  القنطرة غرب • الإسماعيلية • {STORE_PHONE_PRIMARY} /{' '}
                  01226223349
                </span>
              </div>
            </div>

            {activeSlide.imageUrl && (
              <div
                className={`w-full lg:w-72 h-44 rounded-2xl border overflow-hidden shrink-0 flex items-center justify-center ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700'
                    : 'bg-[#f8fafc] border-slate-200'
                }`}
              >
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
                        : 'w-2.5 h-2.5 bg-slate-400 hover:bg-slate-500'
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
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white hover:bg-slate-700'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
                  }`}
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
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white hover:bg-slate-700'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  التالي
                </button>
              </div>
            </div>
          </div>

          <div
            className={`flex gap-3 overflow-x-auto pb-2 pt-3 border-t ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            {allAnnouncements.map((item, idx) => {
              const isCurrent = idx === safeIndex;
              return (
                <button
                  key={`strip-${item.id}`}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  className={`shrink-0 w-48 rounded-xl p-2.5 text-right border transition cursor-pointer flex items-center gap-2.5 ${
                    isCurrent
                      ? 'bg-emerald-500/15 border-[#16a34a] shadow-xs'
                      : isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 hover:border-slate-500'
                      : 'bg-[#f8fafc] border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 text-[11px] font-black text-slate-900">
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
                    <p className="text-xs font-black truncate">{item.title}</p>
                    <p className="text-[11px] text-[#16a34a] font-bold truncate">
                      {item.badge}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section
          id="products-section"
          className={`rounded-2xl border p-5 sm:p-6 space-y-5 shadow-xs transition-colors ${
            isDarkMode
              ? 'bg-[#111827] border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <div
            className={`flex flex-col md:flex-row md:items-center justify-between gap-3 border-b pb-4 ${
              isDarkMode ? 'border-slate-800' : 'border-slate-200'
            }`}
          >
            <div>
              <h2 className="text-xl sm:text-2xl font-black flex flex-wrap items-center gap-2">
                <span>
                  {pinnedMainGroup.icon} {pinnedMainGroup.label} —
                </span>
                <span className={brandHighlightClass}>البطل فون</span>
              </h2>
              <p
                className={`text-xs sm:text-sm mt-0.5 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? 'bg-[#16a34a] text-white font-black'
                        : isDarkMode
                        ? 'bg-[#1e293b] text-slate-200 border border-slate-700 hover:bg-slate-700'
                        : 'bg-[#f8fafc] text-slate-800 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.label}</span>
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
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:border-[#16a34a] ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700 text-white'
                    : 'bg-[#f8fafc] border-slate-300 text-slate-900'
                }`}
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
                  className={`h-80 rounded-xl border animate-pulse p-6 ${
                    isDarkMode
                      ? 'bg-slate-800/60 border-slate-700'
                      : 'bg-slate-100 border-slate-200'
                  }`}
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div
              className={`rounded-xl border p-10 text-center space-y-2 ${
                isDarkMode
                  ? 'bg-[#1e293b] border-slate-700'
                  : 'bg-[#f8fafc] border-slate-200'
              }`}
            >
              <p className="text-base font-bold">
                لا توجد منتجات مطابقة للقسم أو البحث الحالي.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPinnedGroupId('all');
                  setHoveredGroupId(null);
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
                      className={`rounded-xl border hover:border-[#16a34a] overflow-hidden flex flex-col justify-between transition shadow-xs ${
                        isDarkMode
                          ? 'bg-[#1e293b] border-slate-700'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div>
                        <Link
                          href={`/products/${product.id}`}
                          className={`h-52 border-b relative flex items-center justify-center overflow-hidden group ${
                            isDarkMode
                              ? 'bg-[#0f172a] border-slate-700'
                              : 'bg-[#f8fafc] border-slate-200'
                          }`}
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
                            className="block text-sm sm:text-base font-extrabold hover:text-[#16a34a] transition line-clamp-2"
                          >
                            {product.name}
                          </Link>

                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="text-amber-500 font-bold">
                              {avgRating
                                ? `★ ${avgRating} (${productReviews.length})`
                                : '★ 4.8 (تقييمات العملاء)'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setReviewFeedback('');
                                setReviewIsError(false);
                                setReviewerName('');
                                setRating(5);
                                setComment('');
                                setActiveReviewProductId(
                                  isReviewOpen ? null : product.id
                                );
                              }}
                              className="text-[#16a34a] hover:underline font-bold cursor-pointer"
                            >
                              {isReviewOpen
                                ? 'إغلاق المراجعات'
                                : 'المراجعات وإضافة تقييم'}
                            </button>
                          </div>

                          <div className="flex items-baseline gap-2">
                            <span className="text-lg sm:text-xl font-black">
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
                            <p className="text-xs text-[#0284c7] font-bold">
                              تقسيط يبدأ من {monthlyInstallment.toLocaleString()}{' '}
                              ج.م / شهر
                            </p>
                          )}

                          <p
                            className={`text-xs sm:text-[13px] leading-relaxed line-clamp-2 ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            {product.description}
                          </p>

                          <div
                            className={`rounded-lg border p-2.5 space-y-1 text-xs ${
                              isDarkMode
                                ? 'bg-[#0f172a] border-slate-700'
                                : 'bg-[#f8fafc] border-slate-200'
                            }`}
                          >
                            <p className="text-[#16a34a] font-bold">
                              الضمان:{' '}
                              <span
                                className={`font-medium ${
                                  isDarkMode
                                    ? 'text-slate-200'
                                    : 'text-slate-800'
                                }`}
                              >
                                {warrantyText}
                              </span>
                            </p>
                            <p className="font-bold">
                              الاسترجاع:{' '}
                              <span
                                className={`font-medium ${
                                  isDarkMode
                                    ? 'text-slate-300'
                                    : 'text-slate-700'
                                }`}
                              >
                                {returnText}
                              </span>
                            </p>
                          </div>

                          {isReviewOpen && (
                            <div
                              className={`mt-3 p-3.5 rounded-xl border space-y-3 ${
                                isDarkMode
                                  ? 'bg-[#0f172a] border-slate-700'
                                  : 'bg-[#f8fafc] border-slate-200'
                              }`}
                            >
                              <div className="space-y-2 max-h-40 overflow-y-auto">
                                {productReviews.length === 0 ? (
                                  <p className="text-xs text-slate-500">
                                    كن أول من يقيّم هذا المنتج.
                                  </p>
                                ) : (
                                  productReviews.map((rev) => (
                                    <div
                                      key={rev.id}
                                      className={`p-2 rounded-lg border text-xs space-y-1 ${
                                        isDarkMode
                                          ? 'bg-[#1e293b] border-slate-700'
                                          : 'bg-white border-slate-200'
                                      }`}
                                    >
                                      <div className="flex justify-between font-bold">
                                        <span>{rev.reviewer_name}</span>
                                        <span className="text-amber-500">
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
                                      <p>{rev.comment}</p>
                                    </div>
                                  ))
                                )}
                              </div>

                              <form
                                onSubmit={(e) =>
                                  handleReviewSubmit(e, product.id)
                                }
                                className="space-y-2 pt-2 border-t border-slate-200/40"
                              >
                                <input
                                  type="text"
                                  required
                                  value={reviewerName}
                                  onChange={(e) =>
                                    setReviewerName(e.target.value)
                                  }
                                  placeholder="اسمك"
                                  className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#16a34a] ${
                                    isDarkMode
                                      ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                                  }`}
                                />
                                <select
                                  value={rating}
                                  onChange={(e) =>
                                    setRating(Number(e.target.value))
                                  }
                                  className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#16a34a] ${
                                    isDarkMode
                                      ? 'bg-[#1e293b] border-slate-700 text-white'
                                      : 'bg-white border-slate-300 text-slate-900'
                                  }`}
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
                                  className={`w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#16a34a] ${
                                    isDarkMode
                                      ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                                      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                                  }`}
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
                                        ? 'text-rose-500'
                                        : 'text-[#16a34a]'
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

              <aside className="lg:col-span-3 rounded-2xl bg-gradient-to-b from-[#0284c7] to-[#0369a1] text-white p-5 space-y-4 shadow-xs">
                <span className="inline-block px-3 py-1 rounded-full bg-white text-black text-xs font-black">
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

        {hasCartItems && (
          <section
            id="cart-section"
            className={`rounded-2xl border p-6 space-y-5 shadow-xs transition-colors ${
              isDarkMode
                ? 'bg-[#111827] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div
              className={`flex flex-wrap justify-between items-center gap-2 border-b pb-3 ${
                isDarkMode ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <div>
                <h2 className="text-xl sm:text-2xl font-black">
                  سلة المشتريات وإتمام الطلب
                </h2>
                <p
                  className={`text-xs sm:text-sm mt-0.5 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  الحقول المعلّمة بـ * مطلوبة للتواصل الصحيح وتوصيل طلبك
                </p>
              </div>
              <span className="text-base sm:text-lg font-black text-[#16a34a]">
                الإجمالي الفرعي: {cartTotal.toLocaleString()} ج.م
              </span>
            </div>

            <div className="space-y-2.5">
              {cart.map((entry) => (
                <div
                  key={entry.product.id}
                  className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border text-xs sm:text-sm ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700'
                      : 'bg-[#f8fafc] border-slate-200'
                  }`}
                >
                  <div>
                    <p className="font-bold">{entry.product.name}</p>
                    <p className="text-[#16a34a] font-bold">
                      {Number(entry.product.price).toLocaleString()} ج.م للقطعة
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(entry.product.id, -1)}
                      className={`w-8 h-8 rounded-lg border font-black cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#0f172a] border-slate-700 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    >
                      -
                    </button>
                    <span className="px-2 font-bold">{entry.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(entry.product.id, 1)}
                      className={`w-8 h-8 rounded-lg border font-black cursor-pointer ${
                        isDarkMode
                          ? 'bg-[#0f172a] border-slate-700 text-white'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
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
                className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                    : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                }`}
              />
              <input
                type="tel"
                required
                value={orderPhone}
                onChange={(e) => setOrderPhone(e.target.value)}
                placeholder="رقم الهاتف للتواصل والتوصيل *"
                className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                    : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                }`}
              />
              <input
                type="text"
                required
                value={orderAddress}
                onChange={(e) => setOrderAddress(e.target.value)}
                placeholder="العنوان بالتفصيل *"
                className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                    : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                }`}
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
                className={`sm:col-span-2 lg:col-span-4 px-3.5 py-2 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                    : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                }`}
              />
            </form>

            {orderError && (
              <p className="text-xs sm:text-sm font-bold text-rose-500">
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section
            id="repair-section"
            className={`rounded-2xl border p-6 space-y-5 shadow-xs transition-colors ${
              isDarkMode
                ? 'bg-[#111827] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div
              className={`border-b pb-3 ${
                isDarkMode ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <h2 className="text-xl font-black">
                قسم الصيانة وطلب إصلاح الجهاز
              </h2>
              <p
                className={`text-xs sm:text-sm mt-0.5 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                صيانة الهاردوير وتشخيص الأعطال بدقة مع وصول الطلب مباشرة لطلبات
                الصيانة.
              </p>
            </div>

            <form onSubmit={handleRepairSubmit} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs sm:text-sm font-bold mb-1">
                  موديل الجهاز *
                </label>
                <input
                  type="text"
                  required
                  value={deviceModel}
                  onChange={(e) => setDeviceModel(e.target.value)}
                  placeholder="مثال: Samsung S23 Ultra أو iPhone 14 Pro"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold mb-1">
                  وصف العطل *
                </label>
                <textarea
                  rows={3}
                  required
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="اشرح المشكلة بدقة (فاصل باور، شاشة، شحن، شبكة، حرارة...)"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold mb-1">
                  رقم هاتف العميل *
                </label>
                <input
                  type="tel"
                  required
                  value={repairPhone}
                  onChange={(e) => setRepairPhone(e.target.value)}
                  placeholder="01xxxxxxxxx"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold mb-1">
                  العنوان بالتفصيل *
                </label>
                <input
                  type="text"
                  required
                  value={repairAddress}
                  onChange={(e) => setRepairAddress(e.target.value)}
                  placeholder="المحافظة / المدينة / الشارع / علامة مميزة"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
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
                <p className="text-xs sm:text-sm font-bold text-rose-500">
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

            {showRepairSteps && (
              <div className="space-y-2.5 pt-2 border-t border-slate-200/40">
                <p className="text-xs sm:text-sm font-black">
                  خطوات تتبع العطل والصيانة:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {REPAIR_STEPS.map((item) => (
                    <div
                      key={item.step}
                      className={`p-3 rounded-xl border space-y-1 ${
                        isDarkMode
                          ? 'bg-[#1e293b] border-slate-700'
                          : 'bg-[#f8fafc] border-slate-200'
                      }`}
                    >
                      <span className="text-xs font-black text-[#16a34a]">
                        الخطوة {item.step}
                      </span>
                      <h3 className="text-xs sm:text-sm font-black">
                        {item.title}
                      </h3>
                      <p
                        className={`text-xs leading-relaxed ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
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
            className={`rounded-2xl border p-6 space-y-5 shadow-xs transition-colors ${
              isDarkMode
                ? 'bg-[#111827] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div
              className={`border-b pb-3 ${
                isDarkMode ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <h2 className="text-xl font-black">تتبع حالة الطلب</h2>
              <p
                className={`text-xs sm:text-sm mt-0.5 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                أدخل كود التتبع لمتابعة طلب صيانة أو طلب شراء منتجات عبر
                المراحل المعتمدة.
              </p>
            </div>

            <form onSubmit={handleTrackSubmit} className="space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-bold mb-1">
                  كود التتبع
                </label>
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="مثال: REP-123456 أو ORD-123456"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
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
              <p className="text-xs sm:text-sm font-bold text-rose-500">
                {trackError}
              </p>
            )}

            {trackedItem && (
              <div
                className={`p-4 rounded-xl border space-y-3.5 ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700'
                    : 'bg-[#f8fafc] border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#16a34a]">
                      {trackedItem.tracking_code}
                    </span>
                    <h3 className="text-base font-black">{trackedItem.title}</h3>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-amber-100 border border-amber-300 text-xs font-black text-amber-950">
                    {trackedItem.status}
                  </span>
                </div>

                {trackedItem.subtitle && (
                  <p className="text-xs">{trackedItem.subtitle}</p>
                )}

                {typeof trackedItem.amount === 'number' && (
                  <p className="text-xs font-bold text-[#16a34a]">
                    قيمة الطلب: {trackedItem.amount.toLocaleString()} ج.م
                  </p>
                )}

                <div className="space-y-2 pt-1">
                  <p className="text-xs font-bold">مراحل حالة الطلب:</p>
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

        <section className="rounded-2xl bg-gradient-to-l from-[#0284c7] to-[#0369a1] text-white p-6 space-y-4 shadow-xs">
          <div>
            <h2 className="text-lg sm:text-xl font-black">
              توصيل سريع لحد باب البيت
            </h2>
            <p className="text-xs sm:text-sm text-sky-100 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>خيارات دفع آمنة ودعم عملاء مخصص لمتجر</span>
              <span className="text-black bg-white px-2 py-0.5 rounded font-black">
                البطل فون
              </span>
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

        <section
          className={`rounded-2xl border p-5 space-y-4 shadow-xs transition-colors ${
            isDarkMode
              ? 'bg-[#111827] border-slate-800'
              : 'bg-white border-slate-200'
          }`}
        >
          <h2 className="text-center text-base sm:text-lg font-black">
            أفضل الماركات
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-7 text-xs sm:text-sm font-black tracking-wide">
            {FEATURED_BRANDS.map((brand) => (
              <span
                key={brand}
                className={`px-3.5 py-1.5 rounded-lg border transition ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700 text-slate-200'
                    : 'bg-[#f8fafc] border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {brand}
              </span>
            ))}
          </div>
        </section>
      </main>

      {/* أزرار تواصل سريعة */}
      <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2">
        <a
          href={STORE_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          title="واتساب البطل فون"
          aria-label="واتساب البطل فون"
          className="w-11 h-11 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs shadow-md transition flex items-center justify-center"
        >
          WA
        </a>
        <a
          href={`tel:${STORE_PHONE_PRIMARY}`}
          title={`اتصال: ${STORE_PHONE_PRIMARY}`}
          aria-label={`اتصال: ${STORE_PHONE_PRIMARY}`}
          className="w-11 h-11 rounded-full bg-[#2b2f36] hover:bg-slate-800 text-white font-black text-xs shadow-md transition flex items-center justify-center border border-white/15"
        >
          📞
        </a>
      </div>

      <footer className="mt-10 bg-[#2b2f36] text-slate-200 rounded-t-3xl">
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs sm:text-[13px]">
          <div className="space-y-2">
            <p className="text-base font-black text-white flex flex-wrap items-center gap-1.5">
              <span className="text-black bg-white px-2 py-0.5 rounded font-black">
                البطل فون
              </span>
              <span>•</span>
              <span className="text-[#4ade80]">ELBATAL PHONE</span>
            </p>
            <p className="text-slate-300 leading-relaxed">
              القنطرة غرب — الإسماعيلية، مصر
              <br />
              الهاتف: {STORE_PHONE_PRIMARY} / 01226223349
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-black text-white">المنتجات</p>
            <ul className="space-y-1.5 text-slate-300">
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  موبايلات جديدة ومستعملة وشواحن وكابلات
                </a>
              </li>
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  إكسسوارات وصوتيات وأجهزة منزلية ولاب توب
                </a>
              </li>
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  ألعاب وإكسسوارات وبلايستيشن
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
            <span>
              © {currentYear}{' '}
              <strong className="text-white font-black">البطل فون</strong> — جميع
              الحقوق محفوظة
            </span>
            <span>ELBATAL PHONE</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
