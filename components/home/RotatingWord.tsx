'use client';

import { useEffect, useState } from 'react';

interface RotatingWordProps {
  words: string[];
  /** Time each word stays on screen, ms */
  interval?: number;
}

// Cycles through words with a soft blur-in; stays on the last word for reduced-motion users
export function RotatingWord({ words, interval = 2200 }: RotatingWordProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (words.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIndex(words.length - 1);
      return;
    }
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => window.clearInterval(timer);
  }, [words.length, interval]);

  return (
    <span key={index} className="inline-block text-primary motion-safe:animate-word-in">
      {words[index]}
    </span>
  );
}
