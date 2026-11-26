import type { Metadata } from 'next';
import { ReactNode } from 'react';
import { PublicHeader } from '@/components/public/PublicHeader';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      {/* pt-14 clears the fixed nav */}
      <main className="mx-auto max-w-4xl px-5 pb-12 pt-20 sm:pt-24">
        {children}
      </main>
    </div>
  );
}
