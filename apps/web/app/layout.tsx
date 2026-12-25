import '@fontsource-variable/fraunces';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/plus-jakarta-sans';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { MotionProvider } from '@/components/motion/primitives';
import './globals.css';

export const metadata: Metadata = {
  title: 'Twiggy Genie — Culinary AI Concierge for India',
  description:
    'Speak in English or Hinglish. Genie searches 120 kitchens, honours your diet, allergies and budget, and asks before it places an order.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f0c0a',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased selection:bg-brand/20 selection:text-ink">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
