'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

// Fixed landing nav: transparent at the top, hairline + blur once the page is scrolled
export function HomeNav({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <nav
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300',
        scrolled
          ? 'border-border/60 bg-background/85 shadow-[0_1px_12px_-6px_rgba(0,0,0,0.12)] backdrop-blur-xl'
          : 'border-transparent bg-background/0',
      )}
    >
      {children}
    </nav>
  );
}
