'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

const BUCKET_NAME = 'product-images';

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

interface RepairRequest {
  id: number | string;
  tracking_code: string;
  device_model: string;
  issue_description: string;
  customer_phone: string;
  status?: string;
  created_at?: string;
}

interface OrderRecord {
  id: number | string;
  tracking_code: string;
  total_amount: number | string;
  customer_phone?: string | null;
  status?: string;
  items?: unknown;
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

export default function AdminPage() {
  const supabase = createClient();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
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

  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const [repairs, setRepairs] = useState<RepairRequest[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const loadAdminData = async () => {
    const [
      { data: repairsData, error: repairsError },
      { data: ordersData, error: ordersError },
      { data: reviewsData, error: reviewsError },
    ] = await Promise.all([
      supabase
        .from('repair_requests')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('orders')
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
    setReviews([]);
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

      const response = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          price: Number(price),
          category,
          category_label: selectedCategoryMeta?.label ?? category,
          warranty_period: warrantyPeriod.trim(),
          return_policy: returnPolicy.trim(),
          description: description.trim(),
          image_url: publicImageUrl,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        setIsError(true);
        setMessage(result.error || 'تعذر حفظ المنتج في قاعدة البيانات');
        return;
      }

      setName('');
      setPrice('');
      setCategory(PRODUCT_CATEGORIES[0].value);
      setWarrantyPeriod(WARRANTY_PRESETS[0]);
      setReturnPolicy(RETURN_POLICY_PRESETS[0]);
      setDescription('');
      setImageFile(null);
      setPreviewUrl(null);
      setFileInputKey((k) => k + 1);
      setIsError(false);
      setMessage('تم رفع الصورة وحفظ المنتج والضمان وسياسة الاسترجاع بنجاح');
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
      .from('repair_requests')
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
    setIsError(false);
    setMessage('تم حذف التقييم بنجاح');
  };

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
          reviews.length
        ).toFixed(1)
      : '0.0';

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="px-6 py-4 rounded-2xl bg-slate-900 border border-slate-800 text-sm font-bold text-amber-400">
          جاري التحقق من الجلسة...
        </div>
      </div>
    );
  }

  if (!userEmail) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full p-6 sm:p-8 bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-amber-400">
                تسجيل دخول الإدارة
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                Elbatal Phone • لوحة التحكم
              </p>
            </div>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition"
            >
              العودة للمتجر
            </Link>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                كلمة المرور
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-amber-400"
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
                  isError ? 'text-rose-400' : 'text-emerald-400'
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="max-w-7xl w-full mx-auto px-4 py-8 sm:py-10 space-y-8">
        {/* الشريط العلوي */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-amber-400">
              لوحة إدارة Elbatal Phone
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              إدارة المنتجات والضمان والاسترجاع والتقييمات وطلبات الصيانة والطلبات
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-bold text-white transition"
            >
              عرض المتجر
            </Link>
            <button
              type="button"
              onClick={loadAdminData}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs sm:text-sm font-bold text-amber-400 transition cursor-pointer"
            >
              تحديث البيانات
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs sm:text-sm font-bold text-rose-300 transition cursor-pointer"
            >
              تسجيل خروج ({userEmail})
            </button>
          </div>
        </div>

        {/* نموذج إضافة منتج جديد */}
        <form
          onSubmit={handleCreateProduct}
          className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 max-w-3xl"
        >
          <h2 className="text-lg sm:text-xl font-black text-white">
            إضافة منتج جديد
          </h2>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              اسم المنتج *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: iPhone 16 Pro Max 256GB"
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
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
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                الفئة *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
              >
                {Object.entries(GROUPED_CATEGORIES).map(([groupName, options]) => (
                  <optgroup
                    key={groupName}
                    label={groupName}
                    className="bg-slate-900 text-amber-400 font-bold"
                  >
                    {options.map((opt) => (
                      <option
                        key={opt.value}
                        value={opt.value}
                        className="bg-slate-950 text-white font-normal"
                      >
                        {opt.label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          {/* فترة الضمان وسياسة الاسترجاع */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                فترة الضمان *
              </label>
              <input
                type="text"
                required
                list="warranty-presets"
                value={warrantyPeriod}
                onChange={(e) => setWarrantyPeriod(e.target.value)}
                placeholder="مثال: ضمان 14 يوماً ضد عيوب الصناعة"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-amber-400"
              />
              <datalist id="warranty-presets">
                {WARRANTY_PRESETS.map((preset) => (
                  <option key={preset} value={preset} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                سياسة الاسترجاع والاستبدال *
              </label>
              <input
                type="text"
                required
                list="return-presets"
                value={returnPolicy}
                onChange={(e) => setReturnPolicy(e.target.value)}
                placeholder="مثال: الاستبدال أو الاسترجاع خلال 7 أيام"
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-amber-400"
              />
              <datalist id="return-presets">
                {RETURN_POLICY_PRESETS.map((preset) => (
                  <option key={preset} value={preset} />
                ))}
              </datalist>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              المواصفات *
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="اكتب مواصفات المنتج والحالة والملحقات..."
              className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-500 text-sm focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              صورة المنتج (اختياري)
            </label>
            <input
              key={fileInputKey}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 file:ml-4 file:px-3.5 file:py-1.5 file:rounded-lg file:border-0 file:bg-amber-500 file:text-slate-950 file:font-extrabold file:text-xs file:cursor-pointer text-sm focus:outline-none focus:border-amber-400"
            />

            {previewUrl && (
              <div className="mt-3 flex items-center gap-4 p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <img
                  src={previewUrl}
                  alt="معاينة صورة المنتج"
                  className="w-20 h-20 object-cover rounded-xl border border-slate-700"
                />
                <div className="text-xs text-slate-300 space-y-1">
                  <p className="font-bold text-amber-400 truncate max-w-xs">
                    {imageFile?.name}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setFileInputKey((k) => k + 1);
                    }}
                    className="text-rose-400 hover:underline font-bold cursor-pointer"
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

          {message && (
            <p
              className={`text-xs sm:text-sm font-bold pt-1 ${
                isError ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {message}
            </p>
          )}
        </form>

        {/* تقييمات ومراجعات المنتجات */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <h2 className="text-lg font-black text-white">
              تقييمات ومراجعات المنتجات ({reviews.length})
            </h2>
            <span className="px-3 py-1 rounded-xl bg-slate-950 border border-slate-800 text-xs font-extrabold text-amber-400">
              متوسط التقييم: {averageRating} / 5
            </span>
          </div>

          {reviews.length === 0 ? (
            <p className="text-xs sm:text-sm text-slate-400">
              لا توجد تقييمات أو مراجعات مسجلة حتى الآن.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs sm:text-sm space-y-2"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-bold text-white">{rev.reviewer_name}</p>
                      <p className="text-xs text-amber-400">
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
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-xs font-bold text-rose-300 transition cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                  <p className="text-slate-300">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* طلبات الصيانة والطلبات */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <h2 className="text-lg font-black text-white mb-4">
              طلبات الصيانة ({repairs.length})
            </h2>
            {repairs.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-400">
                لا توجد طلبات صيانة مسجلة حالياً.
              </p>
            ) : (
              <div className="space-y-3">
                {repairs.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs sm:text-sm space-y-2"
                  >
                    <div className="flex justify-between items-center gap-2 font-bold text-amber-400">
                      <span>{r.device_model}</span>
                      <span>{r.tracking_code}</span>
                    </div>
                    <p className="text-slate-300">{r.issue_description}</p>
                    <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-slate-400 pt-1">
                      <span dir="ltr">{r.customer_phone}</span>
                      <select
                        disabled={updatingStatusId === `repair-${r.id}`}
                        value={r.status || ORDER_STAGES[0]}
                        onChange={(e) =>
                          handleUpdateRepairStatus(r.id, e.target.value)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-emerald-400 font-bold text-xs focus:outline-none focus:border-amber-400"
                      >
                        {ORDER_STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
            <h2 className="text-lg font-black text-white mb-4">
              الطلبات ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <p className="text-xs sm:text-sm text-slate-400">
                لا توجد طلبات شراء مسجلة حالياً.
              </p>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs sm:text-sm space-y-2"
                  >
                    <div className="flex justify-between items-center gap-2 font-bold">
                      <span className="text-emerald-400">{o.tracking_code}</span>
                      <span className="text-amber-400">
                        {Number(o.total_amount || 0).toLocaleString()} ج.م
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-slate-400 pt-1">
                      <span>{o.customer_phone || 'بدون رقم هاتف'}</span>
                      <select
                        disabled={updatingStatusId === `order-${o.id}`}
                        value={o.status || ORDER_STAGES[0]}
                        onChange={(e) =>
                          handleUpdateOrderStatus(o.id, e.target.value)
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-bold text-xs focus:outline-none focus:border-amber-400"
                      >
                        {ORDER_STAGES.map((stage) => (
                          <option key={stage} value={stage}>
                            {stage}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
