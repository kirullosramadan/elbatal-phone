'use client';

import React from 'react';
import Link from 'next/link';

interface ElbatalStoreLogoProps {
  lang?: 'ar' | 'en';
  isDarkMode?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  href?: string;
}

export function ElbatalStoreLogo({
  lang = 'ar',
  isDarkMode = false,
  size = 'md',
  showSubtitle = false,
  href = '/',
}: ElbatalStoreLogoProps) {
  const shieldDims =
    size === 'sm'
      ? 'w-10 h-11'
      : size === 'lg'
      ? 'w-14 h-16'
      : 'w-11 h-12 sm:w-12 sm:h-14';

  const titleClasses =
    size === 'sm'
      ? 'text-xl sm:text-2xl'
      : size === 'lg'
      ? 'text-3xl sm:text-4xl'
      : 'text-2xl sm:text-3xl md:text-[32px]';

  const firstWord = lang === 'ar' ? 'البطل' : 'ELBATAL';
  const secondWord = lang === 'ar' ? 'ستور' : 'STORE';

  const firstWordColor = isDarkMode ? 'text-white' : 'text-[#0c1d37]';
  const secondWordColor = isDarkMode ? 'text-[#f5b82e]' : 'text-[#b57c00]';
  const shieldFill = isDarkMode ? '#0b1120' : '#0c1d37';
  const shieldStroke = isDarkMode ? '#f5b82e' : '#e5a920';
  const starFill = isDarkMode ? '#f5b82e' : '#f5b92b';

  const content = (
    <span className="inline-flex items-center gap-3 select-none shrink-0">
      <svg
        viewBox="0 0 44 50"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${shieldDims} shrink-0`}
        aria-hidden="true"
      >
        <path
          d="M22 2.5L40.5 9.5V23.5C40.5 35.1 32.6 44.2 22 47.5C11.4 44.2 3.5 35.1 3.5 23.5V9.5L22 2.5Z"
          fill={shieldFill}
          stroke={shieldStroke}
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <path
          d="M22 12.2L24.85 18.1L31.35 19.05L26.67 23.6L27.78 30.05L22 27L16.22 30.05L17.33 23.6L12.65 19.05L19.15 18.1L22 12.2Z"
          fill={starFill}
        />
      </svg>

      <span className="inline-flex flex-col justify-center">
        <span
          className={`${titleClasses} font-black tracking-tight leading-none inline-flex items-baseline gap-1.5`}
        >
          <span className={firstWordColor}>{firstWord}</span>
          <span className={secondWordColor}>{secondWord}</span>
        </span>

        {showSubtitle && (
          <span
            className={`text-[11px] font-bold mt-1 leading-none ${
              isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {lang === 'ar'
              ? 'القنطرة غرب • الإسماعيلية'
              : 'El Qantara Gharb • Ismailia'}
          </span>
        )}
      </span>
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={lang === 'ar' ? 'البطل ستور' : 'ELBATAL STORE'}
        className="inline-flex items-center focus:outline-none"
      >
        {content}
      </Link>
    );
  }

  return content;
}

export default ElbatalStoreLogo;
