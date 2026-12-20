// Bold and condensed (trades that want to look strong): Oswald headings, Source Sans 3 text.
import { Oswald, Source_Sans_3 } from 'next/font/google';

export const display = Oswald({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-display', display: 'swap' });
export const body = Source_Sans_3({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
