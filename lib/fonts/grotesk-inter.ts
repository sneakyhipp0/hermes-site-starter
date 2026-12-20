// Clean and technical (modern, minimal sites): Space Grotesk headings, Inter text.
import { Inter, Space_Grotesk } from 'next/font/google';

export const display = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-display', display: 'swap' });
export const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
