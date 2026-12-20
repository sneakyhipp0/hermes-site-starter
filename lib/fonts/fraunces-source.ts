// Classic and warm (family firms, established names): Fraunces headings, Source Sans 3 text.
import { Fraunces, Source_Sans_3 } from 'next/font/google';

export const display = Fraunces({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-display', display: 'swap' });
export const body = Source_Sans_3({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
