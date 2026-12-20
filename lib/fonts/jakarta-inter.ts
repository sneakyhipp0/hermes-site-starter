// Friendly and modern: Plus Jakarta Sans headings, Inter text.
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';

export const display = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display', display: 'swap' });
export const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
