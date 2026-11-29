import type { Metadata } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '600', '700', '800', '900'],
  variable: '--font-cairo',
});

export const metadata: Metadata = {
  title: 'Elbatal Phone | متجر وصيانة الهواتف الذكية',
  description:
    'الإسماعيلية - القنطرة غرب - شارع الجيش • توصيل لجميع المحافظات • مبيعات وصيانة الهواتف الذكية',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="font-sans bg-slate-950 text-slate-100 antialiased min-h-screen flex flex-col selection:bg-amber-400 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}