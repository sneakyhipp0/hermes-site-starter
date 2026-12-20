// Sturdy and practical (trades, contractors): Barlow Semi Condensed headings, Barlow text.
import { Barlow, Barlow_Semi_Condensed } from 'next/font/google';

export const display = Barlow_Semi_Condensed({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-display', display: 'swap' });
export const body = Barlow({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-body', display: 'swap' });
