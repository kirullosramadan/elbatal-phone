'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
  specs?: string | Record<string, string> | null;
  image_url?: string | null;
  image1?: string | null;
  image2?: string | null;
  image3?: string | null;
  image4?: string | null;
  images?: unknown;
  image_urls?: unknown;
  gallery_urls?: unknown;
  additional_images?: unknown;
  product_images?: unknown;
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
  slot?: 'carousel' | 'top-offer' | 'ai-card';
}

interface SubCategoryItem {
  value: string;
  label: string;
  labelEn: string;
  matchCategories: string[];
}

interface MainCategoryGroup {
  id: string;
  label: string;
  labelEn: string;
  icon: string;
  circleImage: string;
  primaryFilterValue: string;
  matchCategories: string[];
  subCategories: SubCategoryItem[];
}

type UiLang = 'ar' | 'en';
type AiPhoneCondition = 'excellent' | 'good' | 'fair' | 'needs_repair';

const CART_STORAGE_KEY = 'elbatal_store_cart_v1';
const CUSTOM_PROMOS_STORAGE_KEY = 'elbatal_store_custom_promos_v1';
const ADS_SYNC_STORAGE_KEY = 'elbatal_store_ads_v1';
const LEGACY_ADMIN_PROMOS_KEY = 'elbatal_phone_custom_promos_v1';
const THEME_STORAGE_KEY = 'elbatal_store_theme_mode_v1';
const LANG_STORAGE_KEY = 'elbatal_store_lang_v1';
const MAX_PROMO_IMAGE_BYTES = 1.5 * 1024 * 1024;
const STORE_PHONE_PRIMARY = '01070022015';
const STORE_PHONE_SECONDARY = '01226223349';
const STORE_WHATSAPP_NUMBER = '201070022015';
const STORE_WHATSAPP_URL = `https://wa.me/${STORE_WHATSAPP_NUMBER}`;

function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    message
  )}`;
}

function openWhatsAppSafely(url: string): void {
  if (typeof window === 'undefined') return;
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  if (!opened) {
    try {
      window.location.href = url;
    } catch {
      // تجاهل إذا تم حظر التوجيه
    }
  }
}

function parseImageArray(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((entry) => {
        if (typeof entry === 'string') return entry.trim();
        if (entry && typeof entry === 'object') {
          const obj = entry as Record<string, unknown>;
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
        return parseImageArray(JSON.parse(trimmed));
      } catch {
        return [];
      }
    }
    return trimmed
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function getProductImages(prod: ProductRecord): string[] {
  const rawList: unknown[] = [
    ...(Array.isArray(prod.images) ? prod.images : []),
    ...parseImageArray(prod.images),
    prod.image_url,
    prod.image1,
    prod.image2,
    prod.image3,
    prod.image4,
    ...parseImageArray(prod.image_urls),
    ...parseImageArray(prod.gallery_urls),
    ...parseImageArray(prod.additional_images),
    ...parseImageArray(prod.product_images),
  ];

  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of rawList) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        result.push(trimmed);
      }
    }
  }
  return result.slice(0, 4);
}

const MAIN_CATEGORY_GROUPS: MainCategoryGroup[] = [
  {
    id: 'all',
    label: 'الكل',
    labelEn: 'All',
    icon: '🏪',
    circleImage:
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'all',
    matchCategories: [],
    subCategories: [],
  },
  {
    id: 'phones_group',
    label: 'الهواتف',
    labelEn: 'Phones',
    icon: '📱',
    circleImage:
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_phones',
    matchCategories: [
      'phones',
      'phones_new',
      'phones_used',
      'الهواتف',
      'هواتف وأجهزة',
      'اجهزه',
    ],
    subCategories: [
      {
        value: 'group_phones',
        label: 'كل الهواتف',
        labelEn: 'All Phones',
        matchCategories: [
          'phones',
          'phones_new',
          'phones_used',
          'الهواتف',
          'هواتف وأجهزة',
          'اجهزه',
        ],
      },
      {
        value: 'phones_new',
        label: 'موبايلات جديدة',
        labelEn: 'New Phones',
        matchCategories: ['phones_new'],
      },
      {
        value: 'phones_used',
        label: 'موبايلات مستعملة',
        labelEn: 'Used Phones',
        matchCategories: ['phones_used'],
      },
    ],
  },
  {
    id: 'chargers_cables_group',
    label: 'الشواحن والكابلات',
    labelEn: 'Chargers & Cables',
    icon: '🔌',
    circleImage:
      'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_chargers_cables',
    matchCategories: [
      'chargers_cables_type_c',
      'chargers_cables_iphone',
      'chargers_cables_micro',
      'chargers_cables_plug',
      'car_chargers',
      'cables',
      'الشواحن والكابلات',
      'شواحن السيارات',
      'رأس شاحن (Plug)',
    ],
    subCategories: [
      {
        value: 'group_chargers_cables',
        label: 'الكل (شواحن وكابلات)',
        labelEn: 'All Chargers & Cables',
        matchCategories: [
          'chargers_cables_type_c',
          'chargers_cables_iphone',
          'chargers_cables_micro',
          'chargers_cables_plug',
          'car_chargers',
          'cables',
          'الشواحن والكابلات',
          'شواحن السيارات',
          'رأس شاحن (Plug)',
        ],
      },
      {
        value: 'chargers_cables_plug',
        label: 'رأس شاحن (Plug)',
        labelEn: 'Plug / Charger Head',
        matchCategories: ['chargers_cables_plug', 'رأس شاحن (Plug)'],
      },
      {
        value: 'chargers_cables_type_c',
        label: 'تايب سي',
        labelEn: 'Type-C',
        matchCategories: ['chargers_cables_type_c'],
      },
      {
        value: 'chargers_cables_iphone',
        label: 'آيفون',
        labelEn: 'iPhone',
        matchCategories: ['chargers_cables_iphone'],
      },
      {
        value: 'chargers_cables_micro',
        label: 'ميكرو',
        labelEn: 'Micro USB',
        matchCategories: ['chargers_cables_micro'],
      },
      {
        value: 'car_chargers',
        label: 'شواحن سيارات',
        labelEn: 'Car Chargers',
        matchCategories: ['car_chargers', 'شواحن السيارات'],
      },
      {
        value: 'cables',
        label: 'كابلات',
        labelEn: 'Cables',
        matchCategories: ['cables'],
      },
    ],
  },
  {
    id: 'mobile_accessories_group',
    label: 'الإكسسوارات',
    labelEn: 'Accessories',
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
      'الإكسسوارات',
      'إكسسوارات',
      'جرابات',
      'بطاريات',
      'باور بنك',
      'ساعات ذكية',
      'فلاشات وميموري',
    ],
    subCategories: [
      {
        value: 'group_mobile_accessories',
        label: 'كل الإكسسوارات',
        labelEn: 'All Accessories',
        matchCategories: [
          'accessories',
          'accessories_cases',
          'accessories_screens',
          'power_banks',
          'smart_watches',
          'الإكسسوارات',
          'إكسسوارات',
          'جرابات',
          'بطاريات',
          'باور بنك',
          'ساعات ذكية',
          'فلاشات وميموري',
        ],
      },
      {
        value: 'accessories_cases',
        label: 'جرابات',
        labelEn: 'Cases',
        matchCategories: ['accessories_cases', 'جرابات'],
      },
      {
        value: 'accessories_screens',
        label: 'إسكرينات',
        labelEn: 'Screen Protectors',
        matchCategories: ['accessories_screens'],
      },
      {
        value: 'power_banks',
        label: 'باور بنك',
        labelEn: 'Power Banks',
        matchCategories: ['power_banks', 'باور بنك'],
      },
      {
        value: 'smart_watches',
        label: 'ساعات ذكية',
        labelEn: 'Smart Watches',
        matchCategories: ['smart_watches', 'ساعات ذكية'],
      },
    ],
  },
  {
    id: 'audio_group',
    label: 'الصوتيات',
    labelEn: 'Audio',
    icon: '🎧',
    circleImage:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=240&q=80',
    primaryFilterValue: 'group_audio',
    matchCategories: [
      'audio_handsfree',
      'audio_airpods',
      'audio_speakers',
      'الصوتيات',
    ],
    subCategories: [
      {
        value: 'group_audio',
        label: 'كل الصوتيات',
        labelEn: 'All Audio',
        matchCategories: [
          'audio_handsfree',
          'audio_airpods',
          'audio_speakers',
          'الصوتيات',
        ],
      },
      {
        value: 'audio_handsfree',
        label: 'هاند فري',
        labelEn: 'Handsfree',
        matchCategories: ['audio_handsfree'],
      },
      {
        value: 'audio_airpods',
        label: 'إيربودز',
        labelEn: 'AirPods',
        matchCategories: ['audio_airpods'],
      },
      {
        value: 'audio_speakers',
        label: 'صب / سماعات',
        labelEn: 'Speakers',
        matchCategories: ['audio_speakers'],
      },
    ],
  },
  {
    id: 'home_appliances_group',
    label: 'الأجهزة المنزلية',
    labelEn: 'Home Appliances',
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
        labelEn: 'All Home Appliances',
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
        label: 'أجهزة كبيرة',
        labelEn: 'Large Appliances',
        matchCategories: ['home_large'],
      },
      {
        value: 'home_small',
        label: 'أجهزة صغيرة',
        labelEn: 'Small Appliances',
        matchCategories: ['home_small'],
      },
      {
        value: 'home_kitchen',
        label: 'أجهزة مطبخ',
        labelEn: 'Kitchen Appliances',
        matchCategories: ['home_kitchen'],
      },
      {
        value: 'home_cooling',
        label: 'مراوح ومبردات',
        labelEn: 'Fans & Coolers',
        matchCategories: ['home_cooling'],
      },
    ],
  },
  {
    id: 'computer_laptop_group',
    label: 'الكمبيوتر واللاب توب',
    labelEn: 'Computer & Laptop',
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
        labelEn: 'All Computer & Laptop',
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
        labelEn: 'Laptops',
        matchCategories: ['laptops'],
      },
      {
        value: 'mouse_keyboard',
        label: 'ماوس وكيبورد',
        labelEn: 'Mouse & Keyboard',
        matchCategories: ['mouse_keyboard'],
      },
      {
        value: 'laptop_bags',
        label: 'شنط',
        labelEn: 'Bags',
        matchCategories: ['laptop_bags'],
      },
      {
        value: 'external_hdd',
        label: 'هارد خارجي',
        labelEn: 'External HDD',
        matchCategories: ['external_hdd'],
      },
      {
        value: 'monitors',
        label: 'شاشات',
        labelEn: 'Monitors',
        matchCategories: ['monitors'],
      },
      {
        value: 'routers',
        label: 'راوتر',
        labelEn: 'Routers',
        matchCategories: ['routers'],
      },
      {
        value: 'printers',
        label: 'طابعات',
        labelEn: 'Printers',
        matchCategories: ['printers'],
      },
      {
        value: 'cctv_cameras',
        label: 'كاميرات مراقبة',
        labelEn: 'CCTV Cameras',
        matchCategories: ['cctv_cameras'],
      },
    ],
  },
  {
    id: 'gaming_group',
    label: 'الألعاب والإكسسوارات',
    labelEn: 'Gaming & Accessories',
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
        labelEn: 'All Gaming',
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
        labelEn: 'PlayStation',
        matchCategories: ['playstation'],
      },
      {
        value: 'game_controllers',
        label: 'أذرع التحكم',
        labelEn: 'Controllers',
        matchCategories: ['game_controllers'],
      },
      {
        value: 'game_discs',
        label: 'أسطوانات اللعب',
        labelEn: 'Game Discs',
        matchCategories: ['game_discs'],
      },
      {
        value: 'gaming_accessories',
        label: 'إكسسوار الألعاب',
        labelEn: 'Gaming Gear',
        matchCategories: ['gaming_accessories'],
      },
    ],
  },
];

const CATEGORY_LABELS_MAP: Record<string, string> = {
  phones: 'هواتف ذكية',
  phones_new: 'هواتف ذكية — جديدة',
  phones_used: 'هواتف ذكية — مستعملة',
  chargers_cables_type_c: 'شواحن وكابلات — تايب سي',
  chargers_cables_iphone: 'شواحن وكابلات — آيفون',
  chargers_cables_micro: 'شواحن وكابلات — ميكرو',
  chargers_cables_plug: 'شواحن وكابلات — رأس شاحن (Plug)',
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
    badge: 'هواتف',
    title: 'هواتف ذكية وشواحن وإكسسوارات أصلية',
    desc: 'تشكيلة متنوعة بفحص وضمان واضح.',
    cta: 'تصفح العروض',
    targetId: 'products-section',
    imageUrl:
      'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=1000&q=85',
    tag: 'هواتف',
    slot: 'carousel',
  },
  {
    id: 'promo-2',
    badge: 'صيانة هاردوير',
    title: 'فحص حراري وتشخيص أعطال الهواتف',
    desc: 'متابعة حالة جهازك بكود تتبع مباشر.',
    cta: 'اطلب صيانة',
    targetId: 'repair-section',
    imageUrl:
      'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=1000&q=85',
    tag: 'صيانة',
    slot: 'carousel',
  },
  {
    id: 'promo-3',
    badge: 'توصيل سريع',
    title: 'توصيل داخل القنطرة غرب والإسماعيلية',
    desc: 'اطلب الآن واستلم حتى باب المنزل.',
    cta: 'تصفح المنتجات',
    targetId: 'products-section',
    imageUrl:
      'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=1000&q=85',
    tag: 'توصيل',
    slot: 'carousel',
  },
  {
    id: 'promo-4',
    badge: 'صوتيات وألعاب',
    title: 'إيربودز وسماعات وأجهزة ألعاب',
    desc: 'خيارات متعددة للاستخدام اليومي والألعاب.',
    cta: 'اكتشف المزيد',
    targetId: 'products-section',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=85',
    tag: 'صوتيات',
    slot: 'carousel',
  },
];

const REPAIR_STEPS = [
  {
    step: '01',
    title: 'استلام وتسجيل الجهاز',
    titleEn: 'Device Intake & Registration',
    detail: 'تسجيل موديل الجهاز وتفاصيل العطل واستلام كود تتبع فوري.',
    detailEn: 'Log device model and fault details with an instant tracking code.',
  },
  {
    step: '02',
    title: 'الفحص والتشخيص الهندسي',
    titleEn: 'Engineering Diagnostics',
    detail: 'فحص الدوائر ومسارات الفولتية والتيار لتحديد سبب العطل بدقة.',
    detailEn: 'Inspect circuits, voltage rails, and current draw accurately.',
  },
  {
    step: '03',
    title: 'الصيانة والاختبار النهائي',
    titleEn: 'Repair & Quality Test',
    detail: 'إجراء الصيانة المطلوبة واختبار كافة الوظائف قبل التسليم.',
    detailEn: 'Complete the repair and verify all functions prior to handover.',
  },
  {
    step: '04',
    title: 'التسليم أو التوصيل',
    titleEn: 'Pickup or Home Delivery',
    detail: 'استلام الجهاز من الفرع أو توصيله عبر خدمة التوصيل المنزلي.',
    detailEn: 'Collect from the shop or receive via home delivery.',
  },
];

const TRACKING_STAGES: { ar: string; en: string }[] = [
  { ar: 'قيد المراجعة', en: 'Under Review' },
  { ar: 'قيد التنفيذ / الصيانة', en: 'In Progress / Repair' },
  { ar: 'في مرحلة التوصيل', en: 'Out for Delivery' },
  { ar: 'تم الاستلام', en: 'Delivered / Completed' },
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

const KNOWN_BRAND_TOKENS = [
  'SAMSUNG',
  'APPLE',
  'IPHONE',
  'XIAOMI',
  'REDMI',
  'POCO',
  'REALME',
  'OPPO',
  'HONOR',
  'INFINIX',
  'ANKER',
  'JOYROOM',
  'HUAWEI',
  'LENOVO',
  'DELL',
  'HP',
  'ASUS',
  'ACER',
  'SONY',
  'PLAYSTATION',
  'JBL',
  'ORAIMO',
  'BOYA',
  'TECHNO',
  'TECNO',
  'VIVO',
  'ITEL',
  'BASEUS',
  'UGREEN',
  'TORNADO',
  'FRESH',
  'TOSHIBA',
  'LG',
];

function getProductTextSummary(product: ProductRecord): string {
  if (typeof product.description === 'string' && product.description.trim()) {
    return product.description.trim();
  }
  if (typeof product.specs === 'string' && product.specs.trim()) {
    return product.specs.trim();
  }
  return '';
}

function extractBrandFromProductName(name: string): string | null {
  const clean = String(name || '').trim();
  if (!clean) return null;
  const upper = clean.toUpperCase();

  for (const token of KNOWN_BRAND_TOKENS) {
    const regex = new RegExp(`(^|[^A-Z0-9])${token.toUpperCase()}([^A-Z0-9]|$)`);
    if (regex.test(upper)) {
      if (token.toUpperCase() === 'IPHONE') return 'APPLE';
      if (token.toUpperCase() === 'REDMI' || token.toUpperCase() === 'POCO')
        return 'XIAOMI';
      if (token.toUpperCase() === 'PLAYSTATION') return 'SONY';
      if (token.toUpperCase() === 'TECHNO') return 'TECNO';
      return token.toUpperCase();
    }
  }

  const words = clean.split(/\s+/).filter(Boolean);
  for (const word of words) {
    const asciiWord = word.replace(/[^A-Za-z0-9+&-]/g, '');
    if (asciiWord.length >= 2) {
      return asciiWord.toUpperCase();
    }
  }

  return words[0] || null;
}

function normalizeAdminAds(rawList: unknown[]): PromoSlide[] {
  return rawList
    .filter((entry): entry is Record<string, unknown> =>
      Boolean(
        entry &&
          typeof entry === 'object' &&
          (entry as { active?: unknown }).active !== false
      )
    )
    .map((entry, idx) => {
      const img =
        (typeof entry.imageUrl === 'string' && entry.imageUrl.trim()) ||
        (typeof entry.image_url === 'string' && entry.image_url.trim()) ||
        null;
      const titleText =
        (typeof entry.title === 'string' && entry.title.trim()) || 'إعلان';
      const descText =
        (typeof entry.desc === 'string' && entry.desc.trim()) ||
        (typeof entry.description === 'string' && entry.description.trim()) ||
        'عرض وإعلان حصري';
      const badgeText =
        (typeof entry.badge === 'string' && entry.badge.trim()) || 'عرض حصري';
      const rawSlot =
        typeof entry.slot === 'string' ? entry.slot.trim() : undefined;
      const normalizedSlot: PromoSlide['slot'] =
        rawSlot === 'top-offer' || rawSlot === 'ai-card' || rawSlot === 'carousel'
          ? rawSlot
          : undefined;

      return {
        id: String(entry.id ?? `admin-sync-${idx}`),
        badge: badgeText,
        title: titleText,
        desc: descText,
        cta:
          (typeof entry.cta === 'string' && entry.cta.trim()) || 'تصفح العروض',
        targetId:
          (typeof entry.targetId === 'string' && entry.targetId.trim()) ||
          'products-section',
        imageUrl: img,
        tag: (typeof entry.tag === 'string' && entry.tag.trim()) || 'إعلان',
        isCustom: true,
        slot: normalizedSlot,
      };
    })
    .filter((s) => Boolean(s.title || s.imageUrl));
}

function getStageIndex(status?: string | null): number {
  const normalized = (status || '').trim();
  const exactIndex = TRACKING_STAGES.findIndex(
    (s) =>
      s.ar === normalized || s.en.toLowerCase() === normalized.toLowerCase()
  );
  if (exactIndex !== -1) return exactIndex;

  if (
    normalized.includes('تم الاستلام') ||
    normalized.includes('مكتمل') ||
    normalized.toLowerCase().includes('deliver') ||
    normalized.toLowerCase().includes('complet')
  ) {
    return 3;
  }
  if (
    normalized.includes('توصيل') ||
    normalized.includes('شحن') ||
    normalized.toLowerCase().includes('ship') ||
    normalized.toLowerCase().includes('delivery')
  ) {
    return 2;
  }
  if (
    normalized.includes('تنفيذ') ||
    normalized.includes('صيانة') ||
    normalized.includes('تجهيز') ||
    normalized.includes('فحص') ||
    normalized.toLowerCase().includes('repair') ||
    normalized.toLowerCase().includes('progress')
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
  const cleanCat = String(productCategory ?? '').trim();

  for (const group of MAIN_CATEGORY_GROUPS) {
    if (group.primaryFilterValue === selectedValue) {
      return group.matchCategories.includes(cleanCat);
    }
    for (const sub of group.subCategories) {
      if (sub.value === selectedValue) {
        return sub.matchCategories.includes(cleanCat);
      }
    }
  }

  return cleanCat === selectedValue;
}

function getAiConditionRange(condition: AiPhoneCondition): {
  minFactor: number;
  maxFactor: number;
  labelAr: string;
  labelEn: string;
  noteAr: string;
  noteEn: string;
} {
  switch (condition) {
    case 'excellent':
      return {
        minFactor: 0.72,
        maxFactor: 0.75,
        labelAr: 'ممتازة بدون خدوش',
        labelEn: 'Excellent, No Scratches',
        noteAr: 'حالة نظيفة جداً وجميع الوظائف تعمل بكفاءة.',
        noteEn: 'Very clean condition with all functions working smoothly.',
      };
    case 'good':
      return {
        minFactor: 0.7,
        maxFactor: 0.72,
        labelAr: 'نظيفة جداً / استخدام خفيف',
        labelEn: 'Very Good / Light Use',
        noteAr: 'آثار استخدام بسيطة جداً وشاشة سليمة.',
        noteEn: 'Minimal wear signs with an intact screen.',
      };
    case 'fair':
      return {
        minFactor: 0.53,
        maxFactor: 0.55,
        labelAr: 'متوسطة / استهلاك ظاهر',
        labelEn: 'Fair / Noticeable Wear',
        noteAr:
          'آثار استخدام واضحة أو ضعف بطارية نسبي مع عمل الوظائف الأساسية.',
        noteEn:
          'Noticeable wear or moderate battery wear with core features working.',
      };
    case 'needs_repair':
    default:
      return {
        minFactor: 0.5,
        maxFactor: 0.53,
        labelAr: 'تحتاج صيانة أو فحص',
        labelEn: 'Needs Repair or Inspection',
        noteAr: 'يتم تحديد السعر النهائي بدقة بعد الفحص الفني المباشر.',
        noteEn: 'Final estimate is confirmed after hands-on technical inspection.',
      };
  }
}

function StoreTitleBadge({
  lang,
  isDarkMode = false,
}: {
  lang: UiLang;
  isDarkMode?: boolean;
}) {
  return (
    <ElbatalStoreLogo
      lang={lang}
      isDarkMode={isDarkMode}
      size="md"
      showSubtitle={false}
    />
  );
}

export default function StoreHomePage() {
  const supabase = useMemo(() => createClient(), []);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [currentYear, setCurrentYear] = useState('2026');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [lang, setLang] = useState<UiLang>('ar');

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [cardImageIndexes, setCardImageIndexes] = useState<
    Record<string, number>
  >({});

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCompany, setSelectedCompany] = useState<string>('all');
  const [pinnedGroupId, setPinnedGroupId] = useState<string>('all');
  const [hoveredGroupId, setHoveredGroupId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc'>(
    'default'
  );
  const [slideIndex, setSlideIndex] = useState(0);
  const [bannerHovered, setBannerHovered] = useState(false);

  // لوحة تقييم الهواتف بالذكاء الاصطناعي (تفتح عند الضغط على زر "قيّم الآن")
  const [aiBarOpen, setAiBarOpen] = useState(false);
  const [aiSelectedProductId, setAiSelectedProductId] = useState<string>('');
  const [aiCustomModelName, setAiCustomModelName] = useState<string>('');
  const [aiCustomNewPrice, setAiCustomNewPrice] = useState<string>('');
  const [aiCondition, setAiCondition] =
    useState<AiPhoneCondition>('excellent');
  const [aiSpecsSummary, setAiSpecsSummary] = useState<string>('');
  const [aiHasBoxAndCharger, setAiHasBoxAndCharger] = useState<boolean>(true);
  const [aiHasReceipt, setAiHasReceipt] = useState<boolean>(true);
  const [aiEvaluated, setAiEvaluated] = useState<boolean>(false);

  const [customPromos, setCustomPromos] = useState<PromoSlide[]>([]);
  const [showPromoUploader, setShowPromoUploader] = useState(false);
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoBadge, setPromoBadge] = useState('عرض حصري');
  const [promoSlot, setPromoSlot] = useState<
    'carousel' | 'top-offer' | 'ai-card'
  >('carousel');
  const [promoImageUrl, setPromoImageUrl] = useState('');
  const [promoTargetId] = useState('products-section');
  const [promoSaving, setPromoSaving] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState('');
  const [promoFeedbackIsError, setPromoFeedbackIsError] = useState(false);

  const [cart, setCart] = useState<CartEntry[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [soloCartOpen, setSoloCartOpen] = useState(false);
  const [cartAnimating, setCartAnimating] = useState(false);

  const [activeTrackingCode, setActiveTrackingCode] = useState('');
  const [trackingSectionVisible, setTrackingSectionVisible] = useState(false);

  const [repairSectionOpen, setRepairSectionOpen] = useState(false);

  const [orderName, setOrderName] = useState('');
  const [orderPhone, setOrderPhone] = useState('');
  const [orderAddress, setOrderAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderResult, setOrderResult] = useState<{
    tracking_code: string;
    total_amount: number;
    whatsapp_url: string;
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
    whatsapp_url: string;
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

  const triggerCartAnimation = () => {
    setCartAnimating(true);
    setTimeout(() => {
      setCartAnimating(false);
    }, 650);
  };

  const openEvaluatorPanel = () => {
    setAiBarOpen(true);
    setTimeout(() => {
      document
        .getElementById('ai-evaluator-panel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  useEffect(() => {
    setCurrentYear(String(new Date().getFullYear()));
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark') {
        setIsDarkMode(true);
      }
      const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === 'en' || savedLang === 'ar') {
        setLang(savedLang);
      }
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }, []);

  useEffect(() => {
    const syncHashAndQuery = () => {
      if (typeof window === 'undefined') return;
      if (window.location.hash === '#repair-section') {
        setRepairSectionOpen(true);
        setSoloCartOpen(false);
      } else if (window.location.hash === '#cart-section') {
        setSoloCartOpen(true);
      }
      const params = new URLSearchParams(window.location.search);
      const q = params.get('q');
      const cat = params.get('cat');
      const trackParam = params.get('track')?.trim();
      if (q) setSearchQuery(q);
      if (cat) setSelectedCategory(cat);
      if (trackParam) {
        setActiveTrackingCode(trackParam);
        setTrackCode(trackParam);
        setTrackingSectionVisible(true);
      }
    };

    syncHashAndQuery();
    window.addEventListener('hashchange', syncHashAndQuery);
    return () => window.removeEventListener('hashchange', syncHashAndQuery);
  }, []);

  const openRepairSection = () => {
    setRepairSectionOpen(true);
    setSoloCartOpen(false);
    setTimeout(() => {
      document
        .getElementById('repair-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const openSoloCart = () => {
    setSoloCartOpen(true);
    setRepairSectionOpen(false);
    setTimeout(() => {
      document
        .getElementById('cart-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const openTrackingWithCode = (code?: string) => {
    const targetCode = (code ?? activeTrackingCode ?? trackCode).trim();
    if (!targetCode) return;
    setSoloCartOpen(false);
    setTrackCode(targetCode);
    setTrackingSectionVisible(true);
    setTimeout(() => {
      document
        .getElementById('tracking-section')
        ?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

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
    let active = true;

    const readLocalPromos = (): PromoSlide[] => {
      try {
        const syncedRaw = localStorage.getItem(ADS_SYNC_STORAGE_KEY);
        if (syncedRaw) {
          const parsedSynced = JSON.parse(syncedRaw);
          if (Array.isArray(parsedSynced) && parsedSynced.length > 0) {
            return normalizeAdminAds(parsedSynced);
          }
        }
        const legacyAdminRaw = localStorage.getItem(LEGACY_ADMIN_PROMOS_KEY);
        if (legacyAdminRaw) {
          const parsedLegacyAdmin = JSON.parse(legacyAdminRaw);
          if (Array.isArray(parsedLegacyAdmin) && parsedLegacyAdmin.length > 0) {
            return normalizeAdminAds(parsedLegacyAdmin);
          }
        }
        const customRaw = localStorage.getItem(CUSTOM_PROMOS_STORAGE_KEY);
        if (customRaw) {
          const parsedCustom = JSON.parse(customRaw);
          if (Array.isArray(parsedCustom)) {
            return normalizeAdminAds(parsedCustom);
          }
        }
      } catch {
        // تجاهل أخطاء التخزين المحلي
      }
      return [];
    };

    const localSlides = readLocalPromos();
    if (localSlides.length > 0) {
      setCustomPromos(localSlides);
      setSlideIndex(0);
    }

    fetch('/api/ads', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        const rawAds = Array.isArray(json)
          ? json
          : Array.isArray(json?.ads)
          ? json.ads
          : Array.isArray(json?.data)
          ? json.data
          : [];
        if (rawAds.length > 0) {
          const normalized = normalizeAdminAds(rawAds);
          setCustomPromos(normalized);
          setSlideIndex(0);
          try {
            localStorage.setItem(
              ADS_SYNC_STORAGE_KEY,
              JSON.stringify(normalized)
            );
          } catch {
            // تجاهل
          }
        }
      })
      .catch(() => null);

    const onStorageChange = (ev: StorageEvent) => {
      if (
        !active ||
        (ev.key &&
          ev.key !== ADS_SYNC_STORAGE_KEY &&
          ev.key !== LEGACY_ADMIN_PROMOS_KEY &&
          ev.key !== CUSTOM_PROMOS_STORAGE_KEY)
      ) {
        return;
      }
      const nextSlides = readLocalPromos();
      setCustomPromos(nextSlides);
      setSlideIndex(0);
    };

    window.addEventListener('storage', onStorageChange);
    return () => {
      active = false;
      window.removeEventListener('storage', onStorageChange);
    };
  }, []);

  // 3 بطاقات طولية متحركة (من الأدمن أو الافتراضية)
  const carouselSlides = useMemo<PromoSlide[]>(() => {
    const dedicatedCarousel = customPromos.filter(
      (s) => s.slot === 'carousel' && Boolean(s.imageUrl)
    );
    const generalCustom = customPromos.filter(
      (s) => !s.slot && Boolean(s.imageUrl)
    );
    if (dedicatedCarousel.length > 0) {
      return [...dedicatedCarousel, ...generalCustom];
    }
    if (generalCustom.length > 0) {
      return [...generalCustom, ...ANNOUNCEMENTS];
    }
    return ANNOUNCEMENTS;
  }, [customPromos]);

  // الصورة المستطيلة العلوية الثابتة (عروض / تقسيط من الأدمن)
  const topOfferBanner = useMemo<PromoSlide>(() => {
    const matched = customPromos.find((s) => s.slot === 'top-offer');
    if (matched) return matched;
    return {
      id: 'top-offer-default',
      badge: 'عروض وتقسيط',
      title: 'عروض التقسيط والخصومات اليومية',
      desc: 'أحدث العروض المتاحة من لوحة الإدارة',
      cta: 'تصفح العروض',
      targetId: 'products-section',
      imageUrl: null,
      slot: 'top-offer',
    };
  }, [customPromos]);

  // المربع السفلي الثابت لخدمة التقييم (صورة + زر أبيض بسيط "قيّم الآن")
  const aiCardBanner = useMemo<PromoSlide>(() => {
    const matched = customPromos.find((s) => s.slot === 'ai-card');
    if (matched) return matched;
    return {
      id: 'ai-card-default',
      badge: 'تقييم فوري',
      title: 'اعرف سعر هاتفك المستعمل فوراً بالذكاء الاصطناعي',
      desc: 'احسب السعر التقديري لهاتفك المستعمل',
      cta: 'قيّم الآن',
      targetId: 'ai-evaluator-panel',
      imageUrl:
        'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=85',
      slot: 'ai-card',
    };
  }, [customPromos]);

  const visibleThreeCarouselCards = useMemo<PromoSlide[]>(() => {
    const count = carouselSlides.length;
    if (count === 0) return [];
    const cardsToShow = Math.min(3, count);
    return Array.from({ length: cardsToShow }, (_, offset) => {
      const idx = (slideIndex + offset) % count;
      return carouselSlides[idx];
    });
  }, [carouselSlides, slideIndex]);

  const handleNextSlide = () => {
    if (carouselSlides.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % carouselSlides.length);
  };

  const handlePrevSlide = () => {
    if (carouselSlides.length <= 1) return;
    setSlideIndex(
      (prev) => (prev - 1 + carouselSlides.length) % carouselSlides.length
    );
  };

  const evaluablePhones = useMemo(() => {
    const phoneCats = [
      'phones',
      'phones_new',
      'phones_used',
      'الهواتف',
      'هواتف وأجهزة',
      'اجهزه',
    ];
    const filtered = products.filter(
      (p) =>
        p &&
        Number(p.price || 0) > 0 &&
        (phoneCats.includes(String(p.category || '').trim()) ||
          String(p.category || '').includes('phone'))
    );
    return filtered.length > 0
      ? filtered
      : products.filter((p) => p && Number(p.price || 0) > 0);
  }, [products]);

  useEffect(() => {
    if (!aiSelectedProductId && evaluablePhones.length > 0) {
      setAiSelectedProductId(String(evaluablePhones[0].id));
    }
  }, [evaluablePhones, aiSelectedProductId]);

  const aiValuationResult = useMemo(() => {
    const matchedProduct = evaluablePhones.find(
      (p) => String(p.id) === aiSelectedProductId
    );
    const parsedCustomPrice = Number(aiCustomNewPrice);
    const baseNewPrice =
      matchedProduct && Number(matchedProduct.price) > 0
        ? Number(matchedProduct.price)
        : parsedCustomPrice > 0
        ? parsedCustomPrice
        : 0;

    const modelLabel =
      matchedProduct?.name ||
      aiCustomModelName.trim() ||
      (lang === 'ar' ? 'هاتف ذكي' : 'Smartphone');

    const condConfig = getAiConditionRange(aiCondition);
    let minFactor = condConfig.minFactor;
    let maxFactor = condConfig.maxFactor;

    if (aiHasBoxAndCharger) {
      minFactor += 0.01;
      maxFactor += 0.01;
    }
    if (aiHasReceipt) {
      minFactor += 0.01;
      maxFactor += 0.01;
    }

    const estimatedMin =
      baseNewPrice > 0 ? Math.round((baseNewPrice * minFactor) / 10) * 10 : 0;
    const estimatedMax =
      baseNewPrice > 0
        ? Math.max(
            estimatedMin,
            Math.round((baseNewPrice * maxFactor) / 10) * 10
          )
        : 0;

    return {
      modelLabel,
      baseNewPrice,
      estimatedMin,
      estimatedMax,
      condConfig,
    };
  }, [
    evaluablePhones,
    aiSelectedProductId,
    aiCustomNewPrice,
    aiCustomModelName,
    aiCondition,
    aiHasBoxAndCharger,
    aiHasReceipt,
    lang,
  ]);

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

  // انتقال سلس ومستمر للصور المتحركة، ويتوقف مؤقتاً فقط عند مرور الماوس فوق اليافطة
  useEffect(() => {
    const len = carouselSlides.length;
    if (len <= 1 || bannerHovered) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % len);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [carouselSlides.length, bannerHovered]);

  const handlePromoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPromoFeedback('');
    setPromoFeedbackIsError(false);
    if (!file) return;

    if (file.size > MAX_PROMO_IMAGE_BYTES) {
      setPromoFeedbackIsError(true);
      setPromoFeedback(
        lang === 'ar'
          ? 'حجم الصورة كبير جداً (الحد الأقصى 1.5 ميجابايت). اختر صورة أصغر من الجهاز.'
          : 'Image size exceeds 1.5MB. Please choose a smaller image file.'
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

  const resetPromoForm = () => {
    setEditingPromoId(null);
    setPromoTitle('');
    setPromoDesc('');
    setPromoBadge('عرض حصري');
    setPromoSlot('carousel');
    setPromoImageUrl('');
  };

  const handleStartEditPromo = (slide: PromoSlide) => {
    setShowPromoUploader(true);
    setEditingPromoId(slide.id);
    setPromoTitle(slide.title);
    setPromoBadge(slide.badge);
    setPromoDesc(slide.desc);
    setPromoSlot(slide.slot || 'carousel');
    setPromoImageUrl(slide.imageUrl || '');
    setPromoFeedback('');
    setPromoFeedbackIsError(false);
  };

  const handleMoveCustomPromo = (id: string, direction: 'up' | 'down') => {
    const idx = customPromos.findIndex((item) => item.id === id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= customPromos.length) return;

    const updated = [...customPromos];
    const [moved] = updated.splice(idx, 1);
    updated.splice(targetIdx, 0, moved);
    setCustomPromos(updated);

    try {
      localStorage.setItem(CUSTOM_PROMOS_STORAGE_KEY, JSON.stringify(updated));
      localStorage.setItem(ADS_SYNC_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  };

  const handleAddPromoSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoFeedback('');
    setPromoFeedbackIsError(false);

    if (!promoImageUrl.trim() && promoSlot !== 'top-offer') {
      setPromoFeedbackIsError(true);
      setPromoFeedback(
        lang === 'ar'
          ? 'يرجى اختيار ملف صورة من الجهاز أولاً.'
          : 'Please choose an image file from your device first.'
      );
      return;
    }

    setPromoSaving(true);
    try {
      const resolvedTitle =
        promoTitle.trim() ||
        (promoSlot === 'top-offer'
          ? lang === 'ar'
            ? 'عروض التقسيط والخصومات'
            : 'Installment Deals & Offers'
          : lang === 'ar'
          ? 'إعلان جديد'
          : 'New Ad');

      if (editingPromoId) {
        const updated = customPromos.map((item) =>
          item.id === editingPromoId
            ? {
                ...item,
                badge:
                  promoBadge.trim() ||
                  (lang === 'ar' ? 'عرض حصري' : 'Exclusive Offer'),
                title: resolvedTitle,
                desc:
                  promoDesc.trim() ||
                  (lang === 'ar' ? 'إعلان ترويجي' : 'Promotional banner'),
                imageUrl: promoImageUrl.trim() || null,
                slot: promoSlot,
                isCustom: true,
              }
            : item
        );
        setCustomPromos(updated);
        try {
          localStorage.setItem(
            CUSTOM_PROMOS_STORAGE_KEY,
            JSON.stringify(updated)
          );
          localStorage.setItem(ADS_SYNC_STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // تجاهل
        }
        resetPromoForm();
        setPromoFeedback(
          lang === 'ar'
            ? 'تم تعديل العنصر الإعلاني بنجاح.'
            : 'Ad banner updated successfully.'
        );
        return;
      }

      const newSlide: PromoSlide = {
        id: `custom-${Date.now()}`,
        badge:
          promoBadge.trim() || (lang === 'ar' ? 'عرض جديد' : 'New Offer'),
        title: resolvedTitle,
        desc:
          promoDesc.trim() ||
          (lang === 'ar' ? 'إعلان ترويجي' : 'Promotional banner'),
        cta: lang === 'ar' ? 'اكتشف العرض' : 'Explore Offer',
        targetId: promoTargetId || 'products-section',
        imageUrl: promoImageUrl.trim() || null,
        tag: lang === 'ar' ? 'إعلان' : 'Ad',
        isCustom: true,
        slot: promoSlot,
      };

      const updated = [newSlide, ...customPromos];
      setCustomPromos(updated);

      try {
        localStorage.setItem(
          CUSTOM_PROMOS_STORAGE_KEY,
          JSON.stringify(updated)
        );
        localStorage.setItem(ADS_SYNC_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        setPromoFeedbackIsError(true);
        setPromoFeedback(
          lang === 'ar'
            ? 'تمت الإضافة مؤقتاً لكن مساحة التخزين المحلي ممتلئة.'
            : 'Added temporarily; local storage quota reached.'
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
      resetPromoForm();
      setPromoFeedback(
        lang === 'ar'
          ? 'تمت إضافة العنصر الإعلاني بنجاح.'
          : 'Ad banner item added successfully.'
      );
    } finally {
      setPromoSaving(false);
    }
  };

  const handleDeleteCustomPromo = (id: string) => {
    const updated = customPromos.filter((item) => item.id !== id);
    setCustomPromos(updated);
    if (editingPromoId === id) {
      resetPromoForm();
    }
    setSlideIndex(0);
    try {
      localStorage.setItem(CUSTOM_PROMOS_STORAGE_KEY, JSON.stringify(updated));
      localStorage.setItem(ADS_SYNC_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  };

  const displayedSubGroup = useMemo(() => {
    const targetId = hoveredGroupId ?? pinnedGroupId;
    return (
      MAIN_CATEGORY_GROUPS.find((g) => g.id === targetId) ||
      MAIN_CATEGORY_GROUPS[0]
    );
  }, [hoveredGroupId, pinnedGroupId]);

  const categoryMatchedProducts = useMemo(() => {
    return products.filter((item) => {
      if (!item) return false;
      const matchesCategory = matchesSelectedCategory(
        item.category,
        selectedCategory
      );
      const q = searchQuery.trim().toLowerCase();
      const itemName = String(item.name ?? '').toLowerCase();
      const itemDesc = String(getProductTextSummary(item)).toLowerCase();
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
  }, [products, selectedCategory, searchQuery]);

  const sectionCompanies = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of categoryMatchedProducts) {
      const brand = extractBrandFromProductName(item.name);
      if (brand && !seen.has(brand)) {
        seen.add(brand);
        list.push(brand);
      }
    }
    return list;
  }, [categoryMatchedProducts]);

  useEffect(() => {
    if (
      selectedCompany !== 'all' &&
      !sectionCompanies.includes(selectedCompany)
    ) {
      setSelectedCompany('all');
    }
  }, [selectedCompany, sectionCompanies]);

  const filteredProducts = useMemo(() => {
    const base = categoryMatchedProducts.filter((item) => {
      if (selectedCompany === 'all') return true;
      const itemBrand = extractBrandFromProductName(item.name);
      return itemBrand === selectedCompany;
    });

    if (sortBy === 'price_asc') {
      return [...base].sort(
        (a, b) => Number(a.price || 0) - Number(b.price || 0)
      );
    }
    if (sortBy === 'price_desc') {
      return [...base].sort(
        (a, b) => Number(b.price || 0) - Number(a.price || 0)
      );
    }
    return base;
  }, [categoryMatchedProducts, selectedCompany, sortBy]);

  const addToCart = (product: ProductRecord, openSolo = false) => {
    setOrderResult(null);
    setOrderError('');
    triggerCartAnimation();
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
    if (openSolo) {
      setSoloCartOpen(true);
      setRepairSectionOpen(false);
      setTimeout(() => {
        document
          .getElementById('cart-section')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  const updateCartQuantity = (productId: number | string, delta: number) => {
    if (delta > 0) {
      triggerCartAnimation();
    }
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
      setOrderError(
        lang === 'ar'
          ? 'السلة فارغة؛ أضف منتجاً واحداً على الأقل لإتمام الطلب.'
          : 'Your cart is empty. Add at least one item to checkout.'
      );
      return;
    }

    if (!isValidPhoneNumber(orderPhone)) {
      setOrderError(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف صحيح * للتواصل والتوصيل.'
          : 'Please enter a valid phone number * for contact and delivery.'
      );
      return;
    }

    if (orderAddress.trim().length < 5) {
      setOrderError(
        lang === 'ar'
          ? 'يرجى كتابة العنوان بالتفصيل * لإتمام الطلب.'
          : 'Please enter a detailed delivery address *.'
      );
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
        setOrderError(
          data.error ||
            (lang === 'ar'
              ? 'تعذر إرسال الطلب، حاول مرة أخرى.'
              : 'Could not submit order, please try again.')
        );
        return;
      }

      const code = String(
        data.tracking_code || data.order?.tracking_code || ''
      ).trim();
      if (code) {
        setActiveTrackingCode(code);
        setTrackCode(code);
        setTrackingSectionVisible(true);
      }

      const itemsLines = itemsPayload
        .map(
          (item) =>
            `• ${item.name} × ${item.quantity} (${(
              item.price * item.quantity
            ).toLocaleString()} ج.م)`
        )
        .join('\n');

      const waMessage = [
        '🛒 *طلب جديد من البطل ستور*',
        code ? `🔖 كود التتبع: *${code}*` : null,
        trimmedName ? `👤 الاسم: ${trimmedName}` : null,
        `📞 الهاتف: ${trimmedPhone}`,
        `📍 العنوان: ${trimmedAddress}`,
        '📦 المنتجات:',
        itemsLines,
        `💰 الإجمالي: *${cartTotal.toLocaleString()} ج.م*`,
        trimmedNotes ? `📝 ملاحظات: ${trimmedNotes}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      const waUrl = buildWhatsAppUrl(waMessage);

      setOrderResult({
        tracking_code: code,
        total_amount: cartTotal,
        whatsapp_url: waUrl,
      });
      setCart([]);
      setOrderName('');
      setOrderPhone('');
      setOrderAddress('');
      setOrderNotes('');

      openWhatsAppSafely(waUrl);
    } catch {
      setOrderError(
        lang === 'ar'
          ? 'حدث خطأ في الاتصال أثناء إرسال الطلب.'
          : 'Network error while submitting order.'
      );
    } finally {
      setOrderSubmitting(false);
    }
  };

  const handleRepairSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRepairError('');
    setRepairResult(null);

    if (!isValidPhoneNumber(repairPhone)) {
      setRepairError(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف صحيح * للعميل.'
          : 'Please enter a valid customer phone number *.'
      );
      return;
    }

    if (repairAddress.trim().length < 5) {
      setRepairError(
        lang === 'ar'
          ? 'يرجى كتابة العنوان بالتفصيل * لطلب الصيانة.'
          : 'Please enter a detailed address * for the repair request.'
      );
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
          code = String(
            data.tracking_code ||
              data.repair?.tracking_code ||
              generateRepairTrackingCode()
          ).trim();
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
              fallbackError.message ||
                (lang === 'ar'
                  ? 'تعذر تسجيل طلب الصيانة في قاعدة البيانات.'
                  : 'Could not save repair request to database.')
            );
            return;
          }
        }
      }

      const waRepairMessage = [
        '🛠️ *طلب صيانة جديد — البطل ستور*',
        `🔖 كود المتابعة: *${code}*`,
        `📱 موديل الجهاز: *${trimmedModel}*`,
        `⚠️ وصف العطل: ${composedIssue}`,
        `📞 رقم العميل: ${trimmedPhone}`,
        `📍 العنوان: ${trimmedAddress}`,
        `📌 الحالة: ${status}`,
      ].join('\n');

      const waRepairUrl = buildWhatsAppUrl(waRepairMessage);

      setRepairResult({
        tracking_code: code,
        status,
        whatsapp_url: waRepairUrl,
      });
      setActiveTrackingCode(code);
      setTrackCode(code);
      setTrackingSectionVisible(true);
      setTrackedItem({
        kind: 'repair',
        tracking_code: code,
        status,
        title:
          lang === 'ar'
            ? `طلب صيانة: ${trimmedModel}`
            : `Repair Request: ${trimmedModel}`,
        subtitle:
          lang === 'ar'
            ? `${composedIssue} • العنوان: ${trimmedAddress}`
            : `${composedIssue} • Address: ${trimmedAddress}`,
      });
      setDeviceModel('');
      setIssueDescription('');
      setRepairPhone('');
      setRepairAddress('');

      openWhatsAppSafely(waRepairUrl);
    } catch {
      setRepairError(
        lang === 'ar'
          ? 'حدث خطأ في الاتصال أثناء تسجيل طلب الصيانة.'
          : 'Network error while submitting repair request.'
      );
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
      setTrackError(
        lang === 'ar'
          ? 'يرجى إدخال كود التتبع أولاً.'
          : 'Please enter a tracking code first.'
      );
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
          setActiveTrackingCode(String(orderRow.tracking_code));
          setTrackedItem({
            kind: 'order',
            tracking_code: orderRow.tracking_code,
            status: orderRow.status || 'قيد المراجعة',
            title: lang === 'ar' ? 'طلب شراء منتجات' : 'Product Order',
            subtitle:
              [
                orderRow.customer_phone
                  ? `${lang === 'ar' ? 'هاتف العميل' : 'Phone'}: ${
                      orderRow.customer_phone
                    }`
                  : null,
                orderRow.customer_address
                  ? `${lang === 'ar' ? 'العنوان' : 'Address'}: ${
                      orderRow.customer_address
                    }`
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
          setActiveTrackingCode(String(repairRow.tracking_code));
          setTrackedItem({
            kind: 'repair',
            tracking_code: repairRow.tracking_code,
            status: repairRow.status || 'قيد المراجعة',
            title:
              lang === 'ar'
                ? `طلب صيانة: ${repairRow.device_model || 'جهاز'}`
                : `Repair Request: ${repairRow.device_model || 'Device'}`,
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
        setActiveTrackingCode(String(orderRes.data.tracking_code));
        setTrackedItem({
          kind: 'order',
          tracking_code: orderRes.data.tracking_code,
          status: orderRes.data.status || 'قيد المراجعة',
          title: lang === 'ar' ? 'طلب شراء منتجات' : 'Product Order',
          subtitle:
            [
              orderRes.data.customer_phone
                ? `${lang === 'ar' ? 'هاتف العميل' : 'Phone'}: ${
                    orderRes.data.customer_phone
                  }`
                : null,
              orderRes.data.customer_address
                ? `${lang === 'ar' ? 'العنوان' : 'Address'}: ${
                    orderRes.data.customer_address
                  }`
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
        setActiveTrackingCode(String(legacyRepairRes.data.tracking_code));
        setTrackedItem({
          kind: 'repair',
          tracking_code: legacyRepairRes.data.tracking_code,
          status: legacyRepairRes.data.status || 'قيد المراجعة',
          title:
            lang === 'ar'
              ? `طلب صيانة: ${legacyRepairRes.data.device_model}`
              : `Repair Request: ${legacyRepairRes.data.device_model}`,
          subtitle: legacyRepairRes.data.issue_description,
          created_at: legacyRepairRes.data.created_at,
        });
        return;
      }

      setTrackError(
        lang === 'ar'
          ? 'لم يتم العثور على طلب بهذا الكود. تأكد من كتابة كود التتبع بشكل صحيح.'
          : 'No order or repair found with this tracking code.'
      );
    } catch {
      setTrackError(
        lang === 'ar'
          ? 'تعذر جلب حالة الطلب حالياً.'
          : 'Could not fetch tracking status right now.'
      );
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
        setReviewFeedback(
          data.error ||
            (lang === 'ar' ? 'تعذر حفظ التقييم.' : 'Could not save review.')
        );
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

  const isViewingAllCatalog =
    selectedCategory === 'all' &&
    pinnedGroupId === 'all' &&
    searchQuery.trim() === '';

  const showRepairSteps = Boolean(repairResult || trackedItem);
  const hasTrackingCode = Boolean(activeTrackingCode.trim());

  const circleCategories = MAIN_CATEGORY_GROUPS.filter((g) => g.id !== 'all');

  const currencyLabel = lang === 'ar' ? 'ج.م' : 'EGP';
  const brandShortName = lang === 'ar' ? 'البطل ستور' : 'ELBATAL STORE';
  const totalCartQuantity = cart.reduce((s, c) => s + c.quantity, 0);

  const aiWhatsAppMessage = [
    '🤖 *تقييم هاتف بالذكاء الاصطناعي — البطل ستور*',
    `📱 الموديل: *${aiValuationResult.modelLabel}*`,
    `📊 الحالة: ${
      lang === 'ar'
        ? aiValuationResult.condConfig.labelAr
        : aiValuationResult.condConfig.labelEn
    }`,
    aiSpecsSummary.trim() ? `⚙️ المواصفات: ${aiSpecsSummary.trim()}` : null,
    `📦 الكرتونة والشاحن: ${
      aiHasBoxAndCharger
        ? lang === 'ar'
          ? 'متوفر'
          : 'Included'
        : lang === 'ar'
        ? 'غير متوفر'
        : 'Not included'
    }`,
    `🧾 الفاتورة: ${
      aiHasReceipt
        ? lang === 'ar'
          ? 'متوفرة'
          : 'Available'
        : lang === 'ar'
        ? 'غير متوفرة'
        : 'Not available'
    }`,
    aiValuationResult.estimatedMax > 0
      ? `💰 التقدير الفوري بالـ AI: *${aiValuationResult.estimatedMin.toLocaleString()} – ${aiValuationResult.estimatedMax.toLocaleString()} ${currencyLabel}*`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className={`min-h-screen w-full antialiased transition-colors duration-200 ${
        isDarkMode
          ? 'bg-[#0b1120] text-slate-100'
          : 'bg-[#f5f7fa] text-[#111827]'
      }`}
    >
      <header
        className={`sticky top-0 z-30 w-full border-b shadow-xs transition-colors ${
          isDarkMode
            ? 'bg-[#111827] border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-[#111827]'
        }`}
      >
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <StoreTitleBadge lang={lang} isDarkMode={isDarkMode} />

          <div
            className={`flex-1 min-w-[230px] max-w-2xl flex rounded-xl overflow-hidden border focus-within:border-[#16a34a] focus-within:ring-2 focus-within:ring-[#16a34a]/20 ${
              isDarkMode
                ? 'bg-[#1e293b] border-slate-700'
                : 'bg-[#f8fafc] border-slate-300'
            }`}
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSoloCartOpen(false);
                setSearchQuery(e.target.value);
              }}
              placeholder={
                lang === 'ar'
                  ? 'ابحث عن موبايل، شاحن، كابل، إكسسوارات، صوتيات، أجهزة منزلية، لاب توب، ألعاب...'
                  : 'Search phones, chargers, cables, accessories, audio, home appliances, laptops, gaming...'
              }
              className={`w-full px-4 py-2.5 text-xs sm:text-sm focus:outline-none ${
                isDarkMode
                  ? 'bg-[#1e293b] text-white placeholder:text-slate-400'
                  : 'bg-white text-slate-900 placeholder:text-slate-400'
              }`}
            />
            <span className="px-4 flex items-center justify-center bg-[#16a34a] text-white font-black text-xs sm:text-sm shrink-0">
              {lang === 'ar' ? 'بحث' : 'Search'}
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold">
            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label={
                lang === 'ar'
                  ? 'تبديل الوضع النهاري والليلي'
                  : 'Toggle light and dark theme'
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-black border transition cursor-pointer inline-flex items-center gap-1.5 ${
                isDarkMode
                  ? 'bg-amber-400/15 border-amber-400/40 text-amber-300 hover:bg-amber-400/25'
                  : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <span>
                {isDarkMode
                  ? lang === 'ar'
                    ? '☀️ نهاري'
                    : '☀️ Light'
                  : lang === 'ar'
                  ? '🌙 ليلي'
                  : '🌙 Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={
                lang === 'ar'
                  ? 'التبديل إلى اللغة الإنجليزية'
                  : 'Switch to Arabic'
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-black border transition cursor-pointer inline-flex items-center gap-1.5 ${
                isDarkMode
                  ? 'bg-[#1e293b] border-slate-700 text-emerald-300 hover:bg-slate-700'
                  : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
              }`}
            >
              <span>{lang === 'ar' ? '🌐 English' : '🌐 عربي'}</span>
            </button>

            {isAdminUser && (
              <Link
                href="/admin"
                className="px-3 py-2 rounded-xl text-[#16a34a] hover:underline font-black"
              >
                {lang === 'ar' ? 'لوحة الإدارة' : 'Admin'}
              </Link>
            )}

            <div className="inline-flex items-center gap-2">
              {hasTrackingCode && (
                <button
                  type="button"
                  onClick={() => openTrackingWithCode(activeTrackingCode)}
                  className={`px-3 py-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                    isDarkMode
                      ? 'bg-sky-500/15 border-sky-400/40 text-sky-300 hover:bg-sky-500/25'
                      : 'bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100'
                  }`}
                >
                  {lang === 'ar'
                    ? `تتبع الطلبات (${activeTrackingCode})`
                    : `Track Orders (${activeTrackingCode})`}
                </button>
              )}

              <button
                type="button"
                onClick={openSoloCart}
                className={`px-3.5 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-black transition shadow-xs cursor-pointer inline-flex items-center gap-1.5 ${
                  cartAnimating ? 'scale-110 ring-4 ring-[#ea580c]/40' : ''
                }`}
              >
                <span className={cartAnimating ? 'animate-bounce' : ''}>🛒</span>
                <span>
                  {lang === 'ar'
                    ? `السلة (${totalCartQuantity})`
                    : `Cart (${totalCartQuantity})`}
                </span>
              </button>
            </div>
          </nav>
        </div>

        <div
          onMouseLeave={() => setHoveredGroupId(null)}
          className="bg-[#2b2f36] text-white border-t border-slate-700/60"
        >
          <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto text-xs sm:text-sm">
            {MAIN_CATEGORY_GROUPS.map((group) => {
              const isPinned = pinnedGroupId === group.id;
              const isHovered = hoveredGroupId === group.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  onMouseEnter={() => setHoveredGroupId(group.id)}
                  onClick={() => {
                    setSoloCartOpen(false);
                    setPinnedGroupId(group.id);
                    setHoveredGroupId(null);
                    setSelectedCategory(group.primaryFilterValue);
                    setSelectedCompany('all');
                  }}
                  className={`shrink-0 px-3.5 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                    isPinned
                      ? 'bg-[#16a34a] text-white font-black'
                      : isHovered
                      ? 'bg-white/20 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {lang === 'ar' ? group.label : group.labelEn}
                </button>
              );
            })}

            <button
              type="button"
              onClick={openRepairSection}
              className="shrink-0 px-3.5 py-1.5 rounded-lg font-bold text-emerald-300 hover:bg-white/10 transition cursor-pointer"
            >
              {lang === 'ar' ? 'قسم الصيانة' : 'Maintenance'}
            </button>

            {hasTrackingCode && (
              <button
                type="button"
                onClick={() => openTrackingWithCode(activeTrackingCode)}
                className="shrink-0 px-3.5 py-1.5 rounded-lg font-bold text-sky-300 hover:bg-white/10 transition cursor-pointer"
              >
                {lang === 'ar' ? 'تتبع طلبك' : 'Track Order'}
              </button>
            )}
          </div>

          {displayedSubGroup.subCategories.length > 0 && (
            <div className="bg-[#1f2329] border-t border-white/10">
              <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto text-xs">
                <span className="shrink-0 font-black text-[#4ade80] mx-1">
                  {displayedSubGroup.icon}{' '}
                  {lang === 'ar'
                    ? `أقسام ${displayedSubGroup.label}:`
                    : `${displayedSubGroup.labelEn}:`}
                </span>
                {displayedSubGroup.subCategories.map((sub) => {
                  const isSubActive = selectedCategory === sub.value;
                  return (
                    <button
                      key={sub.value}
                      type="button"
                      onClick={() => {
                        setSoloCartOpen(false);
                        setPinnedGroupId(displayedSubGroup.id);
                        setHoveredGroupId(null);
                        setSelectedCategory(sub.value);
                        setSelectedCompany('all');
                      }}
                      className={`shrink-0 px-3 py-1 rounded-lg font-bold transition cursor-pointer ${
                        isSubActive
                          ? 'bg-[#ea580c] text-white font-black'
                          : 'bg-white/10 text-slate-200 hover:bg-white/20'
                      }`}
                    >
                      {lang === 'ar' ? sub.label : sub.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-4 space-y-6">
        {soloCartOpen ? (
          <section
            id="cart-section"
            className={`rounded-2xl border p-5 sm:p-8 space-y-6 shadow-xs transition-colors ${
              isDarkMode
                ? 'bg-[#111827] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div
              className={`flex flex-wrap justify-between items-center gap-3 border-b pb-4 ${
                isDarkMode ? 'border-slate-800' : 'border-slate-200'
              }`}
            >
              <div>
                <h1 className="text-xl sm:text-2xl font-black">
                  {lang === 'ar'
                    ? 'سلة المشتريات وإتمام الطلب'
                    : 'Shopping Cart & Checkout'}
                </h1>
                <p
                  className={`text-xs sm:text-sm mt-0.5 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {lang === 'ar'
                    ? 'الحقول المعلّمة بـ * مطلوبة للتواصل الصحيح وتوصيل طلبك وإرساله للواتساب'
                    : 'Fields marked with * are required for order delivery and WhatsApp forwarding'}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-base sm:text-lg font-black text-[#16a34a]">
                  {lang === 'ar'
                    ? `الإجمالي الفرعي: ${cartTotal.toLocaleString()} ج.م`
                    : `Subtotal: ${cartTotal.toLocaleString()} EGP`}
                </span>
                <button
                  type="button"
                  onClick={() => setSoloCartOpen(false)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-black transition cursor-pointer ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-slate-200 hover:bg-slate-700'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'ar' ? 'العودة إلى المتجر' : 'Back to Store'}
                </button>
              </div>
            </div>

            {cart.length === 0 ? (
              <div
                className={`rounded-xl border p-10 text-center space-y-3 ${
                  isDarkMode
                    ? 'bg-[#1e293b] border-slate-700'
                    : 'bg-[#f8fafc] border-slate-200'
                }`}
              >
                <p className="text-base font-bold">
                  {lang === 'ar'
                    ? 'سلة المشتريات فارغة حالياً.'
                    : 'Your shopping cart is currently empty.'}
                </p>
                <button
                  type="button"
                  onClick={() => setSoloCartOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm transition cursor-pointer"
                >
                  {lang === 'ar' ? 'تصفح المنتجات' : 'Browse Products'}
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2.5">
                  {cart.map((entry) => {
                    const entryImages = getProductImages(entry.product);
                    return (
                      <div
                        key={entry.product.id}
                        className={`flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border text-xs sm:text-sm ${
                          isDarkMode
                            ? 'bg-[#1e293b] border-slate-700'
                            : 'bg-[#f8fafc] border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {entryImages[0] && (
                            <img
                              src={entryImages[0]}
                              alt={entry.product.name}
                              className="w-12 h-12 rounded-lg object-contain bg-white border border-slate-200 p-1 shrink-0"
                            />
                          )}
                          <div>
                            <p className="font-bold">{entry.product.name}</p>
                            <p className="text-[#16a34a] font-bold">
                              {Number(entry.product.price).toLocaleString()}{' '}
                              {lang === 'ar' ? 'ج.م للقطعة' : 'EGP each'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(entry.product.id, -1)
                            }
                            className={`w-8 h-8 rounded-lg border font-black cursor-pointer ${
                              isDarkMode
                                ? 'bg-[#0f172a] border-slate-700 text-white'
                                : 'bg-white border-slate-300 text-slate-900'
                            }`}
                          >
                            -
                          </button>
                          <span className="px-2 font-bold">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(entry.product.id, 1)
                            }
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
                    );
                  })}
                </div>

                <form
                  onSubmit={handleCheckout}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2"
                >
                  <input
                    type="text"
                    value={orderName}
                    onChange={(e) => setOrderName(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'اسم العميل (اختياري)'
                        : 'Customer name (optional)'
                    }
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
                    placeholder={
                      lang === 'ar'
                        ? 'رقم الهاتف للتواصل والتوصيل *'
                        : 'Phone number *'
                    }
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
                    placeholder={
                      lang === 'ar'
                        ? 'العنوان بالتفصيل *'
                        : 'Detailed address *'
                    }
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
                    {orderSubmitting
                      ? lang === 'ar'
                        ? 'جاري تأكيد الطلب...'
                        : 'Submitting...'
                      : lang === 'ar'
                      ? 'تأكيد الطلب وإرسال للواتساب'
                      : 'Place Order & Send WhatsApp'}
                  </button>
                  <input
                    type="text"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'ملاحظات إضافية للتوصيل (اختياري)'
                        : 'Delivery notes (optional)'
                    }
                    className={`sm:col-span-2 lg:col-span-4 px-3.5 py-2 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                      isDarkMode
                        ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                        : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                </form>
              </>
            )}

            {orderError && (
              <p className="text-xs sm:text-sm font-bold text-rose-500">
                {orderError}
              </p>
            )}
            {orderResult && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs sm:text-sm text-emerald-950 space-y-2">
                <p className="font-black">
                  {lang === 'ar'
                    ? 'تم تسجيل طلبك بنجاح!'
                    : 'Order placed successfully!'}
                </p>
                <p className="text-slate-800">
                  {orderResult.tracking_code ? (
                    <>
                      {lang === 'ar'
                        ? 'كود التتبع الخاص بك:'
                        : 'Tracking code:'}{' '}
                      <strong>{orderResult.tracking_code}</strong> —{' '}
                    </>
                  ) : null}
                  {lang === 'ar' ? 'الإجمالي:' : 'Total:'}{' '}
                  {orderResult.total_amount.toLocaleString()} {currencyLabel}
                </p>
                <a
                  href={orderResult.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs transition"
                >
                  <span>
                    {lang === 'ar'
                      ? 'إرسال تفاصيل الطلب عبر واتساب'
                      : 'Send Order Details on WhatsApp'}
                  </span>
                </a>
              </div>
            )}
          </section>
        ) : (
          <>
            {isViewingAllCatalog && (
              <>
                {/* اليافطة الإعلانية بنظام نون: 3 بطاقات طولية متحركة في اليمين + عمود جانبي من صورتين ثابتتين في اليسار */}
                <section
                  aria-label={
                    lang === 'ar'
                      ? 'اليافطة الإعلانية'
                      : 'Promotional Hero Banner'
                  }
                  className={`rounded-2xl border p-3.5 sm:p-5 shadow-xs space-y-4 transition-colors ${
                    isDarkMode
                      ? 'bg-[#111827] border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  {isAdminUser && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (showPromoUploader) {
                            resetPromoForm();
                            setShowPromoUploader(false);
                          } else {
                            resetPromoForm();
                            setShowPromoUploader(true);
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-black transition cursor-pointer"
                      >
                        {showPromoUploader
                          ? lang === 'ar'
                            ? 'إغلاق إدارة الصور الإعلانية'
                            : 'Close Ad Manager'
                          : lang === 'ar'
                          ? '+ إضافة / إدارة الصور الإعلانية'
                          : '+ Add / Manage Ad Images'}
                      </button>
                    </div>
                  )}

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
                          {editingPromoId
                            ? lang === 'ar'
                              ? 'تعديل عنصر إعلاني'
                              : 'Edit Ad Banner Item'
                            : lang === 'ar'
                            ? 'إضافة / تحديث عنصر إعلاني من لوحة الإدارة'
                            : 'Add / Update Ad Banner Item'}
                        </p>
                        {customPromos.length > 0 && (
                          <span
                            className={`text-xs font-medium ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-600'
                            }`}
                          >
                            {lang === 'ar'
                              ? `العناصر المضافة: ${customPromos.length}`
                              : `Custom items: ${customPromos.length}`}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <select
                          value={promoSlot}
                          onChange={(e) =>
                            setPromoSlot(
                              e.target.value as
                                | 'carousel'
                                | 'top-offer'
                                | 'ai-card'
                            )
                          }
                          className={`px-3 py-2 rounded-lg border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                            isDarkMode
                              ? 'bg-[#0f172a] border-slate-700 text-white'
                              : 'bg-white border-slate-300 text-slate-900'
                          }`}
                        >
                          <option value="carousel">
                            {lang === 'ar'
                              ? 'البطاقات المتحركة (3 بطاقات)'
                              : 'Animated 3-Card Carousel'}
                          </option>
                          <option value="top-offer">
                            {lang === 'ar'
                              ? 'المستطيل العلوي (عروض / تقسيط)'
                              : 'Top Rectangle (Offers / Installments)'}
                          </option>
                          <option value="ai-card">
                            {lang === 'ar'
                              ? 'المربع السفلي (خدمة التقييم)'
                              : 'Bottom Square (AI Evaluation)'}
                          </option>
                        </select>

                        <label className="px-3 py-2.5 rounded-lg bg-[#16a34a]/10 border border-dashed border-[#16a34a] text-[#16a34a] text-xs font-black flex items-center justify-center cursor-pointer hover:bg-[#16a34a]/20 transition">
                          <span>
                            {lang === 'ar'
                              ? '📁 اختر ملف صورة من الجهاز'
                              : '📁 Choose Image File'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handlePromoFileChange}
                            className="hidden"
                          />
                        </label>

                        <input
                          type="text"
                          value={promoTitle}
                          onChange={(e) => setPromoTitle(e.target.value)}
                          placeholder={
                            lang === 'ar'
                              ? 'عنوان / نص العرض (اختياري)'
                              : 'Offer / ad text (optional)'
                          }
                          className={`px-3 py-2 rounded-lg border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                            isDarkMode
                              ? 'bg-[#0f172a] border-slate-700 text-white placeholder:text-slate-400'
                              : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                          }`}
                        />

                        <input
                          type="text"
                          value={promoDesc}
                          onChange={(e) => setPromoDesc(e.target.value)}
                          placeholder={
                            lang === 'ar'
                              ? 'تفاصيل مختصرة للعرض (اختياري)'
                              : 'Short offer subtitle (optional)'
                          }
                          className={`px-3 py-2 rounded-lg border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                            isDarkMode
                              ? 'bg-[#0f172a] border-slate-700 text-white placeholder:text-slate-400'
                              : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
                          }`}
                        />

                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            disabled={promoSaving}
                            className="flex-1 py-2.5 px-4 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm transition cursor-pointer"
                          >
                            {promoSaving
                              ? lang === 'ar'
                                ? 'جاري الحفظ...'
                                : 'Saving...'
                              : editingPromoId
                              ? lang === 'ar'
                                ? 'حفظ التعديل'
                                : 'Save Changes'
                              : lang === 'ar'
                              ? 'إضافة'
                              : 'Add'}
                          </button>
                          {editingPromoId && (
                            <button
                              type="button"
                              onClick={resetPromoForm}
                              className="py-2.5 px-3 rounded-lg bg-slate-600 text-white font-bold text-xs cursor-pointer"
                            >
                              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                            </button>
                          )}
                        </div>
                      </div>

                      {promoImageUrl && (
                        <div className="flex items-center gap-3 pt-1">
                          <img
                            src={promoImageUrl}
                            alt={
                              lang === 'ar'
                                ? 'معاينة الصورة الإعلانية'
                                : 'Ad image preview'
                            }
                            className="w-24 h-16 rounded-xl object-cover border border-slate-300 bg-white"
                          />
                          <span className="text-xs text-[#16a34a] font-bold">
                            {lang === 'ar'
                              ? 'تم تحميل صورة الإعلان من الجهاز بنجاح.'
                              : 'Ad image loaded from device.'}
                          </span>
                        </div>
                      )}

                      {promoFeedback && (
                        <p
                          className={`text-xs sm:text-sm font-bold ${
                            promoFeedbackIsError
                              ? 'text-rose-500'
                              : 'text-[#16a34a]'
                          }`}
                        >
                          {promoFeedback}
                        </p>
                      )}

                      {customPromos.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-slate-200/40">
                          <p className="text-xs font-black">
                            {lang === 'ar'
                              ? 'ترتيب وتعديل وحذف العناصر الإعلانية المضافة:'
                              : 'Reorder, edit, or remove custom ad items:'}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            {customPromos.map((item, idx) => (
                              <div
                                key={item.id}
                                className={`flex items-center justify-between gap-2 p-2 rounded-xl border text-xs ${
                                  isDarkMode
                                    ? 'bg-[#0f172a] border-slate-700 text-slate-200'
                                    : 'bg-white border-slate-200 text-slate-800'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {item.imageUrl && (
                                    <img
                                      src={item.imageUrl}
                                      alt={item.title}
                                      className="w-12 h-9 rounded-md object-cover shrink-0 border border-slate-200"
                                    />
                                  )}
                                  <span className="font-bold truncate">
                                    #{idx + 1} {item.title}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() =>
                                      handleMoveCustomPromo(item.id, 'up')
                                    }
                                    className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-900 disabled:opacity-35 font-black cursor-pointer"
                                    title={lang === 'ar' ? 'للأعلى' : 'Move up'}
                                  >
                                    ↑
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === customPromos.length - 1}
                                    onClick={() =>
                                      handleMoveCustomPromo(item.id, 'down')
                                    }
                                    className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-900 disabled:opacity-35 font-black cursor-pointer"
                                    title={
                                      lang === 'ar' ? 'للأسفل' : 'Move down'
                                    }
                                  >
                                    ↓
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditPromo(item)}
                                    className="px-2 py-0.5 rounded bg-sky-600 text-white font-bold cursor-pointer"
                                  >
                                    {lang === 'ar' ? 'تعديل' : 'Edit'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteCustomPromo(item.id)
                                    }
                                    className="px-2 py-0.5 rounded bg-rose-600 text-white font-black cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </form>
                  )}

                  {/* الشبكة الرئيسية لليافطة: 3 بطاقات طولية متحركة في اليمين + عمود جانبي ثابت في اليسار */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
                    {/* الجزء المتحرك: 3 بطاقات طولية متجاورة في اليمين + سهمان يظهران عند مرور الماوس فقط */}
                    <div
                      onMouseEnter={() => setBannerHovered(true)}
                      onMouseLeave={() => setBannerHovered(false)}
                      className="lg:col-span-8 relative order-1 rounded-2xl overflow-hidden"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 h-full">
                        {visibleThreeCarouselCards.map((banner, idx) => {
                          const cardBody = (
                            <div
                              key={`noon-tall-card-${banner.id}-${slideIndex}-${idx}`}
                              className={`group w-full aspect-[3/4] sm:aspect-auto sm:h-[442px] rounded-2xl border overflow-hidden relative transition-all duration-500 ${
                                isDarkMode
                                  ? 'bg-[#0f172a] border-slate-700'
                                  : 'bg-[#f8fafc] border-slate-200'
                              }`}
                            >
                              {banner.imageUrl ? (
                                <img
                                  src={banner.imageUrl}
                                  alt={banner.title}
                                  className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-700 ease-out"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center p-4 text-center">
                                  <span className="text-sm font-bold">
                                    {banner.title}
                                  </span>
                                </div>
                              )}
                            </div>
                          );

                          return banner.targetId ? (
                            <a
                              key={`noon-tall-link-${banner.id}-${slideIndex}-${idx}`}
                              href={`#${banner.targetId}`}
                              className="block h-full"
                            >
                              {cardBody}
                            </a>
                          ) : (
                            cardBody
                          );
                        })}
                      </div>

                      {/* سهم اليسار: يظهر فقط عند مرور الماوس ويختفي عند إبعاده */}
                      {carouselSlides.length > 1 && (
                        <button
                          type="button"
                          onClick={handlePrevSlide}
                          aria-label={lang === 'ar' ? 'السابق' : 'Previous'}
                          className={`hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white/95 text-slate-900 shadow-lg border border-slate-200/80 absolute start-3 top-1/2 -translate-y-1/2 z-20 transition-opacity duration-200 cursor-pointer ${
                            bannerHovered
                              ? 'opacity-100 pointer-events-auto'
                              : 'opacity-0 pointer-events-none'
                          }`}
                        >
                          <span className="text-xl font-black leading-none">
                            ‹
                          </span>
                        </button>
                      )}

                      {/* سهم اليمين: يظهر فقط عند مرور الماوس ويختفي عند إبعاده */}
                      {carouselSlides.length > 1 && (
                        <button
                          type="button"
                          onClick={handleNextSlide}
                          aria-label={lang === 'ar' ? 'التالي' : 'Next'}
                          className={`hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white/95 text-slate-900 shadow-lg border border-slate-200/80 absolute end-3 top-1/2 -translate-y-1/2 z-20 transition-opacity duration-200 cursor-pointer ${
                            bannerHovered
                              ? 'opacity-100 pointer-events-auto'
                              : 'opacity-0 pointer-events-none'
                          }`}
                        >
                          <span className="text-xl font-black leading-none">
                            ›
                          </span>
                        </button>
                      )}
                    </div>

                    {/* العمود الجانبي الثابت في اليسار: مستطيل علوي للعروض + مربع سفلي ثابت لخدمة التقييم */}
                    <div className="lg:col-span-4 flex flex-col gap-3.5 order-2">
                      {/* 1) الصورة المستطيلة العلوية الثابتة (عروض / تقسيط من الأدمن) */}
                      <a
                        href={`#${topOfferBanner.targetId || 'products-section'}`}
                        className="group relative block w-full h-32 sm:h-36 lg:h-[166px] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-700 bg-gradient-to-l from-amber-500 via-orange-500 to-yellow-400 shadow-xs transition"
                      >
                        {topOfferBanner.imageUrl ? (
                          <img
                            src={topOfferBanner.imageUrl}
                            alt={topOfferBanner.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500"
                          />
                        ) : (
                          <div className="w-full h-full p-4 flex flex-col justify-between text-slate-950">
                            <span className="inline-flex w-fit items-center rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-black">
                              {topOfferBanner.badge ||
                                (lang === 'ar'
                                  ? 'عروض وتقسيط'
                                  : 'Offers & Installments')}
                            </span>
                            <div>
                              <p className="text-base sm:text-lg font-black leading-snug line-clamp-1">
                                {topOfferBanner.title}
                              </p>
                              {topOfferBanner.desc && (
                                <p className="text-xs font-bold text-slate-900/85 line-clamp-1 mt-0.5">
                                  {topOfferBanner.desc}
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </a>

                      {/* 2) المربع السفلي الثابت لخدمة التقييم: صورة + زر أبيض بسيط "قيّم الآن" فقط */}
                      <div className="relative w-full h-56 sm:h-64 lg:h-[262px] rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-700 bg-slate-900 shadow-xs">
                        {aiCardBanner.imageUrl ? (
                          <img
                            src={aiCardBanner.imageUrl}
                            alt={aiCardBanner.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950" />
                        )}

                        <button
                          type="button"
                          onClick={openEvaluatorPanel}
                          className="absolute bottom-3.5 start-3.5 z-10 rounded-lg bg-white hover:bg-slate-100 text-slate-900 px-4 py-2 text-xs sm:text-sm font-black shadow-md transition active:scale-[0.98] cursor-pointer"
                        >
                          {lang === 'ar' ? 'قيّم الآن' : 'Evaluate Now'}
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* لوحة تقييم الهواتف بالذكاء الاصطناعي (تفتح عند الضغط على زر "قيّم الآن") */}
                {aiBarOpen && (
                  <section
                    id="ai-evaluator-panel"
                    className="rounded-2xl bg-gradient-to-l from-emerald-950 via-[#0d241c] to-[#091526] text-white border border-emerald-400/40 p-4 sm:p-6 shadow-sm space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-emerald-500/25 pb-3">
                      <h2 className="text-base sm:text-xl font-black text-white">
                        {lang === 'ar'
                          ? 'اعرف سعر هاتفك المستعمل فوراً بالذكاء الاصطناعي'
                          : 'Know Your Used Phone Price Instantly with AI'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setAiBarOpen(false)}
                        className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black transition cursor-pointer"
                      >
                        {lang === 'ar' ? 'إغلاق ▲' : 'Close ▲'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                      <div className="lg:col-span-2 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                              {lang === 'ar'
                                ? 'موديل الجهاز'
                                : 'Device Model'}
                            </label>
                            <select
                              value={aiSelectedProductId}
                              onChange={(e) => {
                                setAiSelectedProductId(e.target.value);
                                setAiEvaluated(false);
                              }}
                              className="w-full px-3 py-2 rounded-xl bg-[#1e293b] border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                            >
                              <option value="">
                                {lang === 'ar'
                                  ? 'إدخال موديل وسعر جديد يدوياً'
                                  : 'Enter model & new price manually'}
                              </option>
                              {evaluablePhones.map((phone) => (
                                <option
                                  key={`ai-bar-phone-${phone.id}`}
                                  value={String(phone.id)}
                                >
                                  {phone.name} (
                                  {Number(phone.price).toLocaleString()}{' '}
                                  {currencyLabel})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                              {lang === 'ar'
                                ? 'حالة الجهاز'
                                : 'Device Condition'}
                            </label>
                            <select
                              value={aiCondition}
                              onChange={(e) => {
                                setAiCondition(
                                  e.target.value as AiPhoneCondition
                                );
                                setAiEvaluated(false);
                              }}
                              className="w-full px-3 py-2 rounded-xl bg-[#1e293b] border border-slate-700 text-white text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                            >
                              <option value="excellent">
                                {lang === 'ar'
                                  ? 'ممتازة بدون خدوش'
                                  : 'Excellent, No Scratches'}
                              </option>
                              <option value="good">
                                {lang === 'ar'
                                  ? 'نظيفة جداً / استخدام خفيف'
                                  : 'Very Good / Light Use'}
                              </option>
                              <option value="fair">
                                {lang === 'ar'
                                  ? 'متوسطة / استهلاك ظاهر'
                                  : 'Fair / Noticeable Wear'}
                              </option>
                              <option value="needs_repair">
                                {lang === 'ar'
                                  ? 'تحتاج صيانة أو فحص'
                                  : 'Needs Repair or Inspection'}
                              </option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-slate-300 mb-1">
                              {lang === 'ar'
                                ? 'المواصفات الأساسية'
                                : 'Key Specs'}
                            </label>
                            <input
                              type="text"
                              value={aiSpecsSummary}
                              onChange={(e) => {
                                setAiSpecsSummary(e.target.value);
                                setAiEvaluated(false);
                              }}
                              placeholder={
                                lang === 'ar'
                                  ? 'مثال: 256 جيجا، رام 8، بطارية 95%'
                                  : 'e.g. 256GB, 8GB RAM, 95% battery'
                              }
                              className="w-full px-3 py-2 rounded-xl bg-[#1e293b] border border-slate-700 text-white placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                            />
                          </div>
                        </div>

                        {!aiSelectedProductId && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input
                              type="text"
                              value={aiCustomModelName}
                              onChange={(e) => {
                                setAiCustomModelName(e.target.value);
                                setAiEvaluated(false);
                              }}
                              placeholder={
                                lang === 'ar'
                                  ? 'اكتب اسم وموديل الهاتف'
                                  : 'Enter phone brand & model'
                              }
                              className="px-3 py-2 rounded-xl bg-[#1e293b] border border-slate-700 text-white placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                            />
                            <input
                              type="number"
                              min={0}
                              value={aiCustomNewPrice}
                              onChange={(e) => {
                                setAiCustomNewPrice(e.target.value);
                                setAiEvaluated(false);
                              }}
                              placeholder={
                                lang === 'ar'
                                  ? `سعر الجهاز الجديد (${currencyLabel})`
                                  : `New price (${currencyLabel})`
                              }
                              className="px-3 py-2 rounded-xl bg-[#1e293b] border border-slate-700 text-white placeholder:text-slate-400 text-xs sm:text-sm focus:outline-none focus:border-[#16a34a]"
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-200">
                            <label className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={aiHasBoxAndCharger}
                                onChange={(e) => {
                                  setAiHasBoxAndCharger(e.target.checked);
                                  setAiEvaluated(false);
                                }}
                                className="accent-[#16a34a] w-4 h-4"
                              />
                              <span>
                                {lang === 'ar'
                                  ? 'الكرتونة والشاحن متوفران'
                                  : 'Box & charger included'}
                              </span>
                            </label>

                            <label className="inline-flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={aiHasReceipt}
                                onChange={(e) => {
                                  setAiHasReceipt(e.target.checked);
                                  setAiEvaluated(false);
                                }}
                                className="accent-[#16a34a] w-4 h-4"
                              />
                              <span>
                                {lang === 'ar'
                                  ? 'فاتورة الشراء متوفرة'
                                  : 'Receipt available'}
                              </span>
                            </label>
                          </div>

                          <button
                            type="button"
                            onClick={() => setAiEvaluated(true)}
                            className="px-5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm transition cursor-pointer"
                          >
                            {lang === 'ar'
                              ? 'تقييم هاتفك الآن'
                              : 'Evaluate Your Phone Now'}
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#1e293b] border border-slate-700 p-4 flex flex-col justify-between gap-3">
                        <div className="space-y-1">
                          <p className="text-xs font-black text-[#4ade80]">
                            {lang === 'ar'
                              ? 'نتيجة التقييم'
                              : 'Valuation Result'}
                          </p>
                          <p className="text-sm font-black text-white">
                            {aiValuationResult.modelLabel}
                          </p>
                          {aiEvaluated && aiValuationResult.estimatedMax > 0 ? (
                            <p className="text-lg sm:text-xl font-black text-[#4ade80]">
                              {aiValuationResult.estimatedMin.toLocaleString()}{' '}
                              –{' '}
                              {aiValuationResult.estimatedMax.toLocaleString()}{' '}
                              {currencyLabel}
                            </p>
                          ) : (
                            <p className="text-xs text-slate-300">
                              {lang === 'ar'
                                ? 'اختر الهاتف والحالة ثم اضغط "تقييم هاتفك الآن" لإظهار النتيجة.'
                                : 'Select phone & condition, then click "Evaluate Your Phone Now".'}
                            </p>
                          )}
                          <p className="text-[11px] text-slate-300">
                            {lang === 'ar'
                              ? aiValuationResult.condConfig.noteAr
                              : aiValuationResult.condConfig.noteEn}
                          </p>
                        </div>

                        <a
                          href={buildWhatsAppUrl(aiWhatsAppMessage)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-2.5 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs text-center transition"
                        >
                          {lang === 'ar'
                            ? 'إرسال التقييم عبر واتساب'
                            : 'Send Valuation via WhatsApp'}
                        </a>
                      </div>
                    </div>
                  </section>
                )}

                <section
                  aria-label={
                    lang === 'ar' ? 'أقسام المتجر الدائرية' : 'Store Categories'
                  }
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
                            setSelectedCompany('all');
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
                              alt={lang === 'ar' ? group.label : group.labelEn}
                              className="w-full h-full object-cover rounded-full group-hover:scale-105 transition duration-300"
                            />
                          </div>
                          <span
                            className={`text-xs sm:text-sm font-black leading-tight ${
                              isSelected ? 'text-[#16a34a]' : ''
                            }`}
                          >
                            {lang === 'ar' ? group.label : group.labelEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            <section
              id="products-section"
              className={`rounded-2xl border p-4 sm:p-6 space-y-5 shadow-xs transition-colors ${
                isDarkMode
                  ? 'bg-[#111827] border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${
                  isDarkMode ? 'border-slate-800' : 'border-slate-200'
                }`}
              >
                {!isViewingAllCatalog ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    {sectionCompanies.length > 0 ? (
                      sectionCompanies.map((company) => {
                        const isCompanyActive = selectedCompany === company;
                        return (
                          <button
                            key={company}
                            type="button"
                            onClick={() =>
                              setSelectedCompany((prev) =>
                                prev === company ? 'all' : company
                              )
                            }
                            className={`px-4 py-2 rounded-lg border text-xs sm:text-sm font-black tracking-wide transition cursor-pointer ${
                              isCompanyActive
                                ? 'bg-[#16a34a] border-[#16a34a] text-white shadow-xs'
                                : isDarkMode
                                ? 'bg-[#1e293b] border-slate-700 text-slate-100 hover:border-[#16a34a]'
                                : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:border-[#16a34a]'
                            }`}
                          >
                            {company}
                          </button>
                        );
                      })
                    ) : (
                      <span
                        className={`text-xs font-bold ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {lang === 'ar'
                          ? 'الشركات المتوفرة في القسم'
                          : 'Brands in this category'}
                      </span>
                    )}

                    {selectedCompany !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setSelectedCompany('all')}
                        className="px-3 py-2 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-black transition cursor-pointer"
                      >
                        {lang === 'ar' ? 'الكل' : 'All'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div />
                )}

                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'default' | 'price_asc' | 'price_desc'
                    )
                  }
                  className={`px-3 py-2 rounded-lg border text-xs font-bold focus:outline-none focus:border-[#16a34a] shrink-0 ${
                    isDarkMode
                      ? 'bg-[#1e293b] border-slate-700 text-white'
                      : 'bg-[#f8fafc] border-slate-300 text-slate-900'
                  }`}
                >
                  <option value="default">
                    {lang === 'ar' ? 'الأكثر صلة' : 'Featured'}
                  </option>
                  <option value="price_asc">
                    {lang === 'ar'
                      ? 'السعر: من الأقل إلى الأعلى'
                      : 'Price: Low to High'}
                  </option>
                  <option value="price_desc">
                    {lang === 'ar'
                      ? 'السعر: من الأعلى إلى الأقل'
                      : 'Price: High to Low'}
                  </option>
                </select>
              </div>

              {loadingProducts ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {[1, 2, 3, 4].map((n) => (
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
                    {lang === 'ar'
                      ? 'لا توجد منتجات مطابقة للقسم أو البحث الحالي.'
                      : 'No products match the current category or search query.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPinnedGroupId('all');
                      setHoveredGroupId(null);
                      setSelectedCategory('all');
                      setSelectedCompany('all');
                      setSearchQuery('');
                      setSortBy('default');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm cursor-pointer"
                  >
                    {lang === 'ar' ? 'عرض جميع المنتجات' : 'Show All Products'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {filteredProducts.map((product, index) => {
                    const productKey = String(product.id);
                    const productImages = getProductImages(product);
                    const activeImgIdx =
                      productImages.length > 0
                        ? (cardImageIndexes[productKey] ?? 0) %
                          productImages.length
                        : 0;
                    const currentCardImage = productImages[activeImgIdx] || null;

                    const productReviews = reviews.filter(
                      (r) => String(r.product_id) === productKey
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
                      (lang === 'ar'
                        ? 'ضمان 14 يوماً ضد عيوب الصناعة'
                        : '14-day warranty against manufacturing defects');
                    const returnText =
                      product.return_policy ||
                      (lang === 'ar'
                        ? 'الاستبدال أو الاسترجاع خلال 7 أيام بالحالة الأصلية'
                        : 'Exchange or return within 7 days in original condition');

                    const isReviewOpen =
                      String(activeReviewProductId) === productKey;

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
                          <div
                            className={`border-b ${
                              isDarkMode
                                ? 'bg-[#0f172a] border-slate-700'
                                : 'bg-[#f8fafc] border-slate-200'
                            }`}
                          >
                            <Link
                              href={`/products/${product.id}`}
                              className="h-52 relative flex items-center justify-center overflow-hidden group"
                            >
                              {currentCardImage ? (
                                <img
                                  src={currentCardImage}
                                  alt={product.name}
                                  className="w-full h-full object-contain p-3 group-hover:scale-105 transition duration-300"
                                />
                              ) : (
                                <span className="text-xs font-bold text-slate-500">
                                  {lang === 'ar'
                                    ? 'صورة المنتج غير متوفرة'
                                    : 'No image available'}
                                </span>
                              )}
                              <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-md bg-[#2b2f36] text-white text-xs font-black">
                                #{index + 1} • {categoryTitle}
                              </span>
                              {savingsAmount > 0 && (
                                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#e11d48] text-white text-xs font-black">
                                  {lang === 'ar'
                                    ? `وفر ${savingsAmount.toLocaleString()} ج.م`
                                    : `Save ${savingsAmount.toLocaleString()} EGP`}
                                </span>
                              )}
                              {productImages.length > 1 && (
                                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-bold">
                                  {activeImgIdx + 1}/{productImages.length}
                                </span>
                              )}
                            </Link>

                            {productImages.length > 1 && (
                              <div className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto">
                                {productImages.map((imgUrl, imgIdx) => {
                                  const isThumbSelected = imgIdx === activeImgIdx;
                                  return (
                                    <button
                                      key={`${productKey}-img-${imgIdx}`}
                                      type="button"
                                      onClick={() =>
                                        setCardImageIndexes((prev) => ({
                                          ...prev,
                                          [productKey]: imgIdx,
                                        }))
                                      }
                                      className={`w-10 h-10 rounded-lg border overflow-hidden shrink-0 bg-white p-0.5 cursor-pointer transition ${
                                        isThumbSelected
                                          ? 'border-[#16a34a] ring-2 ring-[#16a34a]/30'
                                          : 'border-slate-300 opacity-75 hover:opacity-100'
                                      }`}
                                      aria-label={
                                        lang === 'ar'
                                          ? `صورة ${imgIdx + 1}`
                                          : `Image ${imgIdx + 1}`
                                      }
                                    >
                                      <img
                                        src={imgUrl}
                                        alt={`${product.name} ${imgIdx + 1}`}
                                        className="w-full h-full object-contain"
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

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
                                  : lang === 'ar'
                                  ? '★ 4.8 (تقييمات العملاء)'
                                  : '★ 4.8 (Customer Reviews)'}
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
                                  ? lang === 'ar'
                                    ? 'إغلاق المراجعات'
                                    : 'Close Reviews'
                                  : lang === 'ar'
                                  ? 'المراجعات وإضافة تقييم'
                                  : 'Reviews & Rate'}
                              </button>
                            </div>

                            <div className="flex items-baseline gap-2">
                              <span className="text-lg sm:text-xl font-black">
                                {numericPrice.toLocaleString()} {currencyLabel}
                              </span>
                              {hasCompare && (
                                <span className="text-xs line-through text-slate-500">
                                  {Number(
                                    product.compare_at_price
                                  ).toLocaleString()}{' '}
                                  {currencyLabel}
                                </span>
                              )}
                            </div>

                            {monthlyInstallment > 0 && (
                              <p className="text-xs text-[#0284c7] font-bold">
                                {lang === 'ar'
                                  ? `تقسيط يبدأ من ${monthlyInstallment.toLocaleString()} ج.م / شهر`
                                  : `From ${monthlyInstallment.toLocaleString()} EGP / mo`}
                              </p>
                            )}

                            <p
                              className={`text-xs sm:text-[13px] leading-relaxed line-clamp-2 ${
                                isDarkMode ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {getProductTextSummary(product)}
                            </p>

                            <div
                              className={`rounded-lg border p-2.5 space-y-1 text-xs ${
                                isDarkMode
                                  ? 'bg-[#0f172a] border-slate-700'
                                  : 'bg-[#f8fafc] border-slate-200'
                              }`}
                            >
                              <p className="text-[#16a34a] font-bold">
                                {lang === 'ar' ? 'الضمان:' : 'Warranty:'}{' '}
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
                                {lang === 'ar' ? 'الاسترجاع:' : 'Returns:'}{' '}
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
                                      {lang === 'ar'
                                        ? 'كن أول من يقيّم هذا المنتج.'
                                        : 'Be the first to review this product.'}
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
                                    placeholder={
                                      lang === 'ar' ? 'اسمك' : 'Your name'
                                    }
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
                                      {lang === 'ar'
                                        ? '3 نجوم — جيد'
                                        : '3 Stars — Good'}
                                    </option>
                                    <option value={2}>
                                      {lang === 'ar'
                                        ? '2 نجوم — مقبول'
                                        : '2 Stars — Fair'}
                                    </option>
                                    <option value={1}>
                                      {lang === 'ar'
                                        ? 'نجمة واحدة — ضعيف'
                                        : '1 Star — Poor'}
                                    </option>
                                  </select>
                                  <textarea
                                    rows={2}
                                    required
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder={
                                      lang === 'ar'
                                        ? 'اكتب رأيك في المنتج أو الخدمة...'
                                        : 'Write your review...'
                                    }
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
                            onClick={() => addToCart(product, false)}
                            className="py-2.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs transition cursor-pointer"
                          >
                            {lang === 'ar' ? 'أضف إلى السلة' : 'Add to Cart'}
                          </button>
                          <button
                            type="button"
                            onClick={() => addToCart(product, true)}
                            className="py-2.5 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-bold text-xs transition cursor-pointer"
                          >
                            {lang === 'ar' ? 'اشترِ الآن' : 'Buy Now'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {repairSectionOpen && (
              <section
                id="repair-section"
                className={`rounded-2xl border p-6 space-y-5 shadow-xs transition-colors ${
                  isDarkMode
                    ? 'bg-[#111827] border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div
                  className={`flex items-start justify-between gap-3 border-b pb-3 ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <h2 className="text-xl font-black">
                      {lang === 'ar'
                        ? 'قسم الصيانة وطلب إصلاح الجهاز'
                        : 'Maintenance & Device Repair Request'}
                    </h2>
                    <p
                      className={`text-xs sm:text-sm mt-0.5 ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {lang === 'ar'
                        ? 'صيانة الهاردوير وتشخيص الأعطال بدقة مع إرسال الطلب للواتساب وتتبعه بكود.'
                        : 'Precision hardware diagnostics and repairs with WhatsApp forwarding and live tracking.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRepairSectionOpen(false)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-black transition cursor-pointer shrink-0 ${
                      isDarkMode
                        ? 'bg-[#1e293b] border-slate-700 text-slate-200 hover:bg-slate-700'
                        : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {lang === 'ar' ? 'إغلاق' : 'Close'}
                  </button>
                </div>

                <form onSubmit={handleRepairSubmit} className="space-y-3.5 pt-1">
                  <div>
                    <label className="block text-xs sm:text-sm font-bold mb-1">
                      {lang === 'ar' ? 'موديل الجهاز *' : 'Device Model *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={deviceModel}
                      onChange={(e) => setDeviceModel(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'مثال: Samsung S23 Ultra أو iPhone 14 Pro'
                          : 'e.g. Samsung S23 Ultra or iPhone 14 Pro'
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                        isDarkMode
                          ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                          : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-bold mb-1">
                      {lang === 'ar' ? 'وصف العطل *' : 'Issue Description *'}
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={issueDescription}
                      onChange={(e) => setIssueDescription(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'اشرح المشكلة بدقة (فاصل باور، شاشة، شحن، شبكة، حرارة...)'
                          : 'Describe the issue (no power, screen, charging, network, heating...)'
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[#16a34a] ${
                        isDarkMode
                          ? 'bg-[#1e293b] border-slate-700 text-white placeholder:text-slate-400'
                          : 'bg-[#f8fafc] border-slate-300 text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-bold mb-1">
                      {lang === 'ar' ? 'رقم هاتف العميل *' : 'Customer Phone *'}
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
                      {lang === 'ar'
                        ? 'العنوان بالتفصيل *'
                        : 'Detailed Address *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={repairAddress}
                      onChange={(e) => setRepairAddress(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'المحافظة / المدينة / الشارع / علامة مميزة'
                          : 'Governorate / City / Street / Landmark'
                      }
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
                    {repairSubmitting
                      ? lang === 'ar'
                        ? 'جاري تسجيل الطلب...'
                        : 'Submitting...'
                      : lang === 'ar'
                      ? 'إرسال طلب الصيانة للواتساب'
                      : 'Submit Repair & Send WhatsApp'}
                  </button>

                  {repairError && (
                    <p className="text-xs sm:text-sm font-bold text-rose-500">
                      {repairError}
                    </p>
                  )}
                  {repairResult && (
                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-xs sm:text-sm text-emerald-950 space-y-2">
                      <p className="font-black">
                        {lang === 'ar'
                          ? 'تم تسجيل طلب الصيانة بنجاح!'
                          : 'Repair request submitted successfully!'}
                      </p>
                      <p className="text-slate-800">
                        {lang === 'ar' ? 'كود المتابعة:' : 'Tracking code:'}{' '}
                        <strong>{repairResult.tracking_code}</strong>
                      </p>
                      <a
                        href={repairResult.whatsapp_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs transition"
                      >
                        <span>
                          {lang === 'ar'
                            ? 'إرسال طلب الصيانة عبر واتساب'
                            : 'Send Repair Request on WhatsApp'}
                        </span>
                      </a>
                    </div>
                  )}
                </form>

                {showRepairSteps && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-200/40">
                    <p className="text-xs sm:text-sm font-black">
                      {lang === 'ar'
                        ? 'خطوات تتبع العطل والصيانة:'
                        : 'Repair & Diagnostics Steps:'}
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
                            {lang === 'ar'
                              ? `الخطوة ${item.step}`
                              : `Step ${item.step}`}
                          </span>
                          <h3 className="text-xs sm:text-sm font-black">
                            {lang === 'ar' ? item.title : item.titleEn}
                          </h3>
                          <p
                            className={`text-xs leading-relaxed ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            {lang === 'ar' ? item.detail : item.detailEn}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {hasTrackingCode && trackingSectionVisible && (
              <section
                id="tracking-section"
                className={`rounded-2xl border p-6 space-y-5 shadow-xs transition-colors ${
                  isDarkMode
                    ? 'bg-[#111827] border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div
                  className={`flex items-start justify-between gap-3 border-b pb-3 ${
                    isDarkMode ? 'border-slate-800' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <h2 className="text-xl font-black">
                      {lang === 'ar'
                        ? 'تتبع حالة الطلب'
                        : 'Track Order or Repair'}
                    </h2>
                    <p
                      className={`text-xs sm:text-sm mt-0.5 ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {lang === 'ar'
                        ? 'أدخل كود التتبع لمتابعة طلب صيانة أو طلب شراء منتجات عبر المراحل المعتمدة.'
                        : 'Enter your tracking code to check order or repair progress.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTrackingSectionVisible(false)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-black transition cursor-pointer shrink-0 ${
                      isDarkMode
                        ? 'bg-[#1e293b] border-slate-700 text-slate-200 hover:bg-slate-700'
                        : 'bg-[#f8fafc] border-slate-300 text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {lang === 'ar' ? 'إغلاق' : 'Close'}
                  </button>
                </div>

                <form onSubmit={handleTrackSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-bold mb-1">
                      {lang === 'ar' ? 'كود التتبع' : 'Tracking Code'}
                    </label>
                    <input
                      type="text"
                      value={trackCode}
                      onChange={(e) => setTrackCode(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'مثال: REP-123456 أو ORD-123456'
                          : 'e.g. REP-123456 or ORD-123456'
                      }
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
                    {trackingLoading
                      ? lang === 'ar'
                        ? 'جاري البحث...'
                        : 'Searching...'
                      : lang === 'ar'
                      ? 'استعلام عن الحالة'
                      : 'Check Status'}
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
                        <h3 className="text-base font-black">
                          {trackedItem.title}
                        </h3>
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
                        {lang === 'ar' ? 'قيمة الطلب:' : 'Order Amount:'}{' '}
                        {trackedItem.amount.toLocaleString()} {currencyLabel}
                      </p>
                    )}

                    <div className="space-y-2 pt-1">
                      <p className="text-xs font-bold">
                        {lang === 'ar'
                          ? 'مراحل حالة الطلب:'
                          : 'Status Stages:'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {TRACKING_STAGES.map((stageObj, idx) => {
                          const currentIdx = getStageIndex(trackedItem.status);
                          const completed = idx <= currentIdx;
                          const current = idx === currentIdx;
                          return (
                            <div
                              key={stageObj.ar}
                              className={`p-2.5 rounded-lg border text-xs font-bold flex items-center justify-between ${
                                current
                                  ? 'bg-amber-50 border-amber-400 text-amber-950'
                                  : completed
                                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                  : 'bg-white border-slate-200 text-slate-500'
                              }`}
                            >
                              <span>
                                {lang === 'ar' ? stageObj.ar : stageObj.en}
                              </span>
                              <span>{completed ? '✓' : '•'}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            )}

            <section className="rounded-2xl bg-gradient-to-l from-[#0284c7] to-[#0369a1] text-white p-6 space-y-4 shadow-xs">
              <div>
                <h2 className="text-lg sm:text-xl font-black">
                  {lang === 'ar'
                    ? 'توصيل سريع لحد باب البيت'
                    : 'Fast Doorstep Delivery'}
                </h2>
                <p className="text-xs sm:text-sm text-sky-100 mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span>
                    {lang === 'ar'
                      ? 'خيارات دفع آمنة ودعم عملاء مخصص لـ'
                      : 'Safe payment options and dedicated support for'}
                  </span>
                  <span className="text-black bg-white px-2 py-0.5 rounded font-black">
                    {brandShortName}
                  </span>
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-[13px]">
                <div className="p-4 rounded-xl bg-white/10 border border-white/15">
                  <p className="font-black text-sm">
                    {lang === 'ar'
                      ? 'نوصلك في أي مكان'
                      : 'Local & Regional Delivery'}
                  </p>
                  <p className="text-sky-100 mt-1">
                    {lang === 'ar'
                      ? 'توصيل داخل القنطرة غرب ومحافظة الإسماعيلية'
                      : 'Delivery across El Qantara Gharb and Ismailia Governorate'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white/10 border border-white/15">
                  <p className="font-black text-sm">
                    {lang === 'ar'
                      ? 'فحص وضمان واضح'
                      : 'Clear Warranty & Inspection'}
                  </p>
                  <p className="text-sky-100 mt-1">
                    {lang === 'ar'
                      ? 'ضمان وسياسة استرجاع واضحة لكل منتج'
                      : 'Transparent warranty and return policy on every product'}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white/10 border border-white/15">
                  <p className="font-black text-sm">
                    {lang === 'ar'
                      ? 'صيانة هاردوير متخصصة'
                      : 'Specialized Hardware Repair'}
                  </p>
                  <p className="text-sky-100 mt-1">
                    {lang === 'ar'
                      ? 'تشخيص دقيق وتتبع مباشر بكود متابعة'
                      : 'Accurate fault diagnosis with live tracking code'}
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
                {lang === 'ar' ? 'أفضل الماركات' : 'Top Brands'}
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
          </>
        )}
      </main>

      <div className="fixed bottom-4 left-4 z-40 flex items-center gap-2">
        <a
          href={STORE_WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          title={lang === 'ar' ? 'واتساب البطل ستور' : 'WhatsApp'}
          aria-label={lang === 'ar' ? 'واتساب البطل ستور' : 'WhatsApp'}
          className="w-11 h-11 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs shadow-md transition flex items-center justify-center"
        >
          WA
        </a>
        <a
          href={`tel:${STORE_PHONE_PRIMARY}`}
          title={
            lang === 'ar'
              ? `اتصال: ${STORE_PHONE_PRIMARY}`
              : `Call: ${STORE_PHONE_PRIMARY}`
          }
          aria-label={
            lang === 'ar'
              ? `اتصال: ${STORE_PHONE_PRIMARY}`
              : `Call: ${STORE_PHONE_PRIMARY}`
          }
          className="w-11 h-11 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs shadow-md transition flex items-center justify-center"
        >
          📞
        </a>
      </div>

      <footer className="mt-10 w-full bg-[#2b2f36] text-slate-200 rounded-t-3xl">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs sm:text-[13px]">
          <div className="space-y-2">
            <p className="text-base font-black text-white flex flex-wrap items-center gap-1.5">
              <span className="text-black bg-white px-2 py-0.5 rounded font-black">
                {brandShortName}
              </span>
            </p>
            <p className="text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'القنطرة غرب — الإسماعيلية، مصر'
                : 'El Qantara Gharb — Ismailia, Egypt'}
              <br />
              {lang === 'ar' ? 'الهاتف:' : 'Phone:'} {STORE_PHONE_PRIMARY} /{' '}
              {STORE_PHONE_SECONDARY}
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-black text-white">
              {lang === 'ar' ? 'المنتجات' : 'Products'}
            </p>
            <ul className="space-y-1.5 text-slate-300">
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  {lang === 'ar'
                    ? 'موبايلات جديدة ومستعملة وشواحن وكابلات'
                    : 'New & Used Phones, Chargers & Cables'}
                </a>
              </li>
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  {lang === 'ar'
                    ? 'إكسسوارات وصوتيات وأجهزة منزلية ولاب توب'
                    : 'Accessories, Audio, Home Appliances & Laptops'}
                </a>
              </li>
              <li>
                <a href="#products-section" className="hover:text-[#4ade80]">
                  {lang === 'ar'
                    ? 'ألعاب وإكسسوارات وبلايستيشن'
                    : 'Gaming Gear & PlayStation'}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-black text-white">
              {lang === 'ar' ? 'التواصل السريع' : 'Quick Contact'}
            </p>
            <p className="text-slate-300 leading-relaxed">
              {lang === 'ar'
                ? 'البطل للتوصيل المنزلي داخل القنطرة غرب ومحافظة الإسماعيلية.'
                : 'Elbatal Home Delivery across El Qantara Gharb and Ismailia.'}
            </p>
            {isAdminUser && (
              <p>
                <Link href="/admin" className="hover:text-[#4ade80] font-bold">
                  {lang === 'ar' ? 'لوحة الإدارة' : 'Admin Dashboard'}
                </Link>
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              © {currentYear}{' '}
              <strong className="text-white font-black">{brandShortName}</strong>{' '}
              —{' '}
              {lang === 'ar' ? 'جميع الحقوق محفوظة' : 'All Rights Reserved'}
            </span>
            <span>{brandShortName}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
