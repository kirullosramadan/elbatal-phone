'use client';

import React, { useEffect, useMemo, useState } from 'react';

export interface EvaluablePhoneProduct {
  id: number | string;
  name: string;
  price: number;
  category?: string | null;
}

export type PhoneConditionKey =
  | 'excellent'
  | 'very_good'
  | 'fair'
  | 'needs_repair';

interface ConditionOption {
  key: PhoneConditionKey;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  minRatio: number;
  maxRatio: number;
  isExcellentTier: boolean;
}

const CONDITION_OPTIONS: ConditionOption[] = [
  {
    key: 'excellent',
    labelAr: 'ممتازة (كالجديد — بدون خدوش أو صيانة)',
    labelEn: 'Excellent (Like New — No Scratches or Repairs)',
    descAr: 'الشاشة والهيكل بحالة ممتازة جداً والبطارية بكفاءة عالية.',
    descEn: 'Screen and body in top shape with strong battery health.',
    minRatio: 0.7,
    maxRatio: 0.75,
    isExcellentTier: true,
  },
  {
    key: 'very_good',
    labelAr: 'جيدة جداً / أقل من الممتازة قليلاً',
    labelEn: 'Good / Below Excellent',
    descAr: 'آثار استخدام خفيفة جداً أو استهلاك بسيط، وتعمل بكفاءة.',
    descEn: 'Light signs of use or minor wear, fully functional.',
    minRatio: 0.5,
    maxRatio: 0.55,
    isExcellentTier: false,
  },
  {
    key: 'fair',
    labelAr: 'مقبولة / استهلاك واضح أو خدوش',
    labelEn: 'Fair (Noticeable Wear or Scratches)',
    descAr: 'خدوش واضحة على الإطار أو الظهر أو استهلاك ملحوظ.',
    descEn: 'Visible frame/back scratches or noticeable wear.',
    minRatio: 0.5,
    maxRatio: 0.55,
    isExcellentTier: false,
  },
  {
    key: 'needs_repair',
    labelAr: 'تحتاج صيانة / بها ملاحظات فنية',
    labelEn: 'Needs Repair / Technical Notes',
    descAr: 'يوجد عطل أو ملاحظة تحتاج فحصاً وصيانة لتحديد التكلفة النهائية.',
    descEn: 'Has a fault or note requiring diagnostics and repair estimate.',
    minRatio: 0.5,
    maxRatio: 0.55,
    isExcellentTier: false,
  },
];

const FALLBACK_PHONE_TABLE: EvaluablePhoneProduct[] = [
  { id: 'fallback-1', name: 'Samsung Galaxy A05s', price: 7500, category: 'phones_new' },
  { id: 'fallback-2', name: 'Samsung Galaxy A15', price: 9200, category: 'phones_new' },
  { id: 'fallback-3', name: 'Redmi Note 13', price: 10800, category: 'phones_new' },
  { id: 'fallback-4', name: 'Realme C67', price: 8900, category: 'phones_new' },
  { id: 'fallback-5', name: 'iPhone 13', price: 29500, category: 'phones_new' },
];

function roundToNearestTen(value: number): number {
  return Math.round(value / 10) * 10;
}

interface AiPhoneEvaluatorProps {
  products?: EvaluablePhoneProduct[];
  isDarkMode?: boolean;
  lang?: 'ar' | 'en';
  whatsappNumber?: string;
}

export function AiPhoneEvaluator({
  products = [],
  isDarkMode = false,
  lang = 'ar',
  whatsappNumber = '201070022015',
}: AiPhoneEvaluatorProps) {
  const phoneModels = useMemo<EvaluablePhoneProduct[]>(() => {
    const phoneOnly = products.filter((item) => {
      if (!item || !item.name || Number(item.price) <= 0) return false;
      const cat = String(item.category || '').toLowerCase();
      return (
        cat.includes('phone') ||
        cat.includes('هاتف') ||
        cat.includes('موبايل') ||
        cat.includes('اجهزه')
      );
    });

    const sourceList = phoneOnly.length > 0 ? phoneOnly : products.filter((p) => p && p.name && Number(p.price) > 0);
    return sourceList.length > 0 ? sourceList : FALLBACK_PHONE_TABLE;
  }, [products]);

  const [selectedModelId, setSelectedModelId] = useState<string>('');
  const [selectedCondition, setSelectedCondition] =
    useState<PhoneConditionKey>('excellent');

  useEffect(() => {
    if (phoneModels.length === 0) return;
    const stillExists = phoneModels.some(
      (m) => String(m.id) === String(selectedModelId)
    );
    if (!selectedModelId || !stillExists) {
      setSelectedModelId(String(phoneModels[0].id));
    }
  }, [phoneModels, selectedModelId]);

  const selectedModel = useMemo(() => {
    return (
      phoneModels.find((m) => String(m.id) === String(selectedModelId)) ||
      phoneModels[0]
    );
  }, [phoneModels, selectedModelId]);

  const conditionConfig = useMemo(() => {
    return (
      CONDITION_OPTIONS.find((c) => c.key === selectedCondition) ||
      CONDITION_OPTIONS[0]
    );
  }, [selectedCondition]);

  // حساب النتيجة فورياً بناءً على سعر الجديد والحالة
  const evaluation = useMemo(() => {
    const newPrice = Math.max(0, Number(selectedModel?.price || 0));
    const minEstimated = roundToNearestTen(newPrice * conditionConfig.minRatio);
    const maxEstimated = roundToNearestTen(newPrice * conditionConfig.maxRatio);
    const midpointEstimated = roundToNearestTen(
      (minEstimated + maxEstimated) / 2
    );

    return {
      newPrice,
      minEstimated,
      maxEstimated,
      midpointEstimated,
      minPercent: Math.round(conditionConfig.minRatio * 100),
      maxPercent: Math.round(conditionConfig.maxRatio * 100),
    };
  }, [selectedModel, conditionConfig]);

  const currency = lang === 'ar' ? 'ج.م' : 'EGP';
  const conditionLabel =
    lang === 'ar' ? conditionConfig.labelAr : conditionConfig.labelEn;
  const conditionDesc =
    lang === 'ar' ? conditionConfig.descAr : conditionConfig.descEn;

  const whatsappText = encodeURIComponent(
    [
      '🤖 *تقييم هاتف عبر مقيم الهواتف بالـ AI — البطل ستور*',
      `📱 الموديل: *${selectedModel?.name || ''}*`,
      `💰 سعر الجديد بالجدول: *${evaluation.newPrice.toLocaleString()} ${currency}*`,
      `📋 الحالة المختارة: *${conditionLabel}*`,
      `📊 النسبة المطبقة: *${evaluation.minPercent}% - ${evaluation.maxPercent}%*`,
      `💵 السعر التقديري للمستعمل: *${evaluation.minEstimated.toLocaleString()} - ${evaluation.maxEstimated.toLocaleString()} ${currency}* (متوسط ${evaluation.midpointEstimated.toLocaleString()} ${currency})`,
    ].join('\n')
  );

  return (
    <section
      id="ai-phone-evaluator"
      className={`rounded-2xl border p-5 sm:p-7 space-y-6 shadow-xs transition-colors ${
        isDarkMode
          ? 'bg-[#111827] border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-[#111827]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-xs font-black text-[#16a34a]">
            <span>🤖</span>
            <span>
              {lang === 'ar' ? 'مقيم الهواتف بالـ AI' : 'AI Phone Evaluator'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black">
            {lang === 'ar'
              ? 'احسب السعر التقديري لهاتفك المستعمل فوراً'
              : 'Instant Estimated Used Phone Valuation'}
          </h2>
          <p
            className={`text-xs sm:text-sm ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            {lang === 'ar'
              ? 'يعتمد الحساب على أسعار الجديد في جدول البيانات: 70% إلى 75% للحالة الممتازة، و50% إلى 55% للحالات الأقل.'
              : 'Calculated from your new-price table: 70%–75% for excellent condition and 50%–55% for lower conditions.'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* مدخلات الاختيار */}
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="ai-eval-model-select"
              className="block text-xs sm:text-sm font-black"
            >
              {lang === 'ar' ? '1. اختر موديل الهاتف *' : '1. Select Phone Model *'}
            </label>
            <select
              id="ai-eval-model-select"
              value={selectedModel?.id ?? ''}
              onChange={(e) => setSelectedModelId(e.target.value)}
              className={`w-full px-3.5 py-3 rounded-xl border text-xs sm:text-sm font-bold focus:outline-none focus:border-[#16a34a] ${
                isDarkMode
                  ? 'bg-[#1e293b] border-slate-700 text-white'
                  : 'bg-[#f8fafc] border-slate-300 text-slate-900'
              }`}
            >
              {phoneModels.map((model) => (
                <option key={model.id} value={String(model.id)}>
                  {model.name} — {Number(model.price).toLocaleString()} {currency}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <span className="block text-xs sm:text-sm font-black">
              {lang === 'ar'
                ? '2. اختر حالة الجهاز *'
                : '2. Select Device Condition *'}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CONDITION_OPTIONS.map((opt) => {
                const isSelected = opt.key === selectedCondition;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedCondition(opt.key)}
                    className={`p-3 rounded-xl border text-start transition cursor-pointer space-y-1 ${
                      isSelected
                        ? 'border-[#16a34a] bg-emerald-500/15 ring-2 ring-[#16a34a]/25'
                        : isDarkMode
                        ? 'bg-[#1e293b] border-slate-700 hover:border-slate-500'
                        : 'bg-[#f8fafc] border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black leading-snug">
                        {lang === 'ar' ? opt.labelAr : opt.labelEn}
                      </span>
                    </div>
                    <span className="inline-block text-[11px] font-black text-[#16a34a]">
                      {Math.round(opt.minRatio * 100)}% –{' '}
                      {Math.round(opt.maxRatio * 100)}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* النتيجة الفورية */}
        <div
          className={`lg:col-span-6 rounded-2xl border p-5 sm:p-6 space-y-4 ${
            isDarkMode
              ? 'bg-[#1e293b] border-slate-700'
              : 'bg-[#f8fafc] border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black text-[#16a34a]">
              {lang === 'ar' ? 'النتيجة التقديرية الفورية' : 'Instant Valuation'}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#16a34a]/15 text-[#16a34a] text-xs font-black">
              {lang === 'ar'
                ? `نسبة التقييم: ${evaluation.minPercent}% – ${evaluation.maxPercent}%`
                : `Tier: ${evaluation.minPercent}% – ${evaluation.maxPercent}%`}
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-base sm:text-lg font-black">
              {selectedModel?.name}
            </p>
            <p
              className={`text-xs ${
                isDarkMode ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {conditionDesc}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div
              className={`p-3.5 rounded-xl border ${
                isDarkMode
                  ? 'bg-[#0f172a] border-slate-700'
                  : 'bg-white border-slate-200'
              }`}
            >
              <span className="block text-xs text-slate-500 font-bold">
                {lang === 'ar'
                  ? 'سعر الجديد في الجدول'
                  : 'Table New Price'}
              </span>
              <span className="text-lg font-black">
                {evaluation.newPrice.toLocaleString()} {currency}
              </span>
            </div>

            <div
              className={`p-3.5 rounded-xl border ${
                isDarkMode
                  ? 'bg-[#0f172a] border-emerald-500/40'
                  : 'bg-white border-emerald-300'
              }`}
            >
              <span className="block text-xs text-[#16a34a] font-bold">
                {lang === 'ar'
                  ? 'السعر التقديري للمستعمل'
                  : 'Estimated Used Price'}
              </span>
              <span className="text-lg sm:text-xl font-black text-[#16a34a]">
                {evaluation.minEstimated.toLocaleString()} –{' '}
                {evaluation.maxEstimated.toLocaleString()} {currency}
              </span>
            </div>
          </div>

          <div
            className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
              isDarkMode
                ? 'bg-[#0f172a]/70 border-slate-700'
                : 'bg-white border-slate-200'
            }`}
          >
            <span className="font-bold">
              {lang === 'ar' ? 'المتوسط التقديري:' : 'Midpoint Estimate:'}
            </span>
            <span className="text-sm font-black text-[#ea580c]">
              {evaluation.midpointEstimated.toLocaleString()} {currency}
            </span>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            {lang === 'ar'
              ? '* السعر تقديري أولي بناءً على جدول الأسعار والحالة المختارة، ويتم تأكيده بعد الفحص الفعلي للجهاز.'
              : '* Preliminary estimate based on your price table and selected condition, subject to physical inspection.'}
          </p>

          <a
            href={`https://wa.me/${whatsappNumber}?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2"
          >
            <span>
              {lang === 'ar'
                ? 'إرسال التقييم عبر واتساب'
                : 'Send Valuation via WhatsApp'}
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
