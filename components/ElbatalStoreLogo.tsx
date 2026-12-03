'use client';

import React from 'react';

interface ElbatalStoreLogoProps {
  lang?: 'ar' | 'en';
  isDarkMode?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export function ElbatalStoreLogo({
  lang = 'ar',
  isDarkMode = false,
  size = 'md',
  showSubtitle = false,
}: ElbatalStoreLogoProps) {
  const isArabic = lang === 'ar';

  const dimensions = {
    sm: { shield: 28, text: 'text-base sm:text-lg', sub: 'text-[10px]' },
    md: { shield: 36, text: 'text-xl sm:text-2xl', sub: 'text-[11px]' },
    lg: { shield: 44, text: 'text-2xl sm:text-3xl', sub: 'text-xs' },
  }[size];

  // ألوان متناسقة ومقروءة بوضوح في الوضعين النهاري والليلي
  const firstWordColor = isDarkMode ? 'text-[#f5b727]' : 'text-[#d99306]';
  const secondWordColor = isDarkMode ? 'text-[#38bdf8]' : 'text-[#1d4ed8]';
  const shieldStroke = isDarkMode ? '#f5b727' : '#d99306';
  const starFill = isDarkMode ? '#f5b727' : '#d99306';

  return (
    <div className="inline-flex items-center gap-2.5 select-none shrink-0">
      <div className="leading-none">
        <div
          className={`flex items-baseline gap-1.5 font-black tracking-tight ${dimensions.text}`}
        >
          {isArabic ? (
            <>
              <span className={firstWordColor}>البطل</span>
              <span className={secondWordColor}>ستور</span>
            </>
          ) : (
            <>
              <span className={firstWordColor}>ELBATAL</span>
              <span className={secondWordColor}>STORE</span>
            </>
          )}
        </div>

        {showSubtitle && (
          <span
            className={`block mt-1 font-bold ${dimensions.sub} ${
              isDarkMode ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            {isArabic
              ? 'القنطرة غرب • الإسماعيلية'
              : 'El Qantara Gharb • Ismailia'}
          </span>
        )}
      </div>

      {/* رمز الدرع الذهبي والنجمة SVG */}
      <svg
        width={dimensions.shield}
        height={dimensions.shield}
        viewBox="0 0 48 52"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M24 3L6 10.2V24.6C6 36.1 13.7 46.5 24 49.5C34.3 46.5 42 36.1 42 24.6V10.2L24 3Z"
          fill={isDarkMode ? 'rgba(245, 183, 39, 0.12)' : 'rgba(217, 147, 6, 0.10)'}
          stroke={shieldStroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M24 14.5L26.85 20.3L33.25 21.23L28.62 25.74L29.71 32.11L24 29.1L18.29 32.11L19.38 25.74L14.75 21.23L21.15 20.3L24 14.5Z"
          fill={starFill}
          stroke={starFill}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
