'use client';

import { track } from '@vercel/analytics';
import { useEffect } from 'react';

// Counts taps on any phone link (tel:) as a "Call tap" event in Vercel Web Analytics, for Site Studio's
// visitors and calls panel. One listener for the whole page, so every call button is counted.
export default function CallTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest('a[href^="tel:"]')) track('Call tap');
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);
  return null;
}
