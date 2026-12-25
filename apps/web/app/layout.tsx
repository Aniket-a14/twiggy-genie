import type { Metadata, Viewport } from 'next';
import { Barlow_Condensed, Courier_Prime, Kalam, Mukta } from 'next/font/google';
import type { ReactNode } from 'react';
import { MotionProvider } from '@/components/motion/primitives';
import './globals.css';

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const courierPrime = Courier_Prime({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-mono',
  display: 'swap',
});

const kalam = Kalam({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '700'],
  variable: '--font-hand',
  display: 'swap',
});

const mukta = Mukta({
  subsets: ['latin', 'devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Twiggy Genie — Order Counter for India',
  description:
    'Tell the counter what you want in English or Hinglish. Genie checks 120 kitchens, follows your diet, allergies and rupee cap, and asks before placing your bill.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#16382c',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${barlowCondensed.variable} ${courierPrime.variable} ${kalam.variable} ${mukta.variable}`}
    >
      <body className="min-h-dvh antialiased selection:bg-bill-yellow selection:text-ink">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
