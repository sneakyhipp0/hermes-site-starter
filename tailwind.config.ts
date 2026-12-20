import type { Config } from 'tailwindcss';

// Colors come from content/site.json (theme.colors) as CSS variables set in app/layout.tsx,
// so restyling a site never means editing class names.
const v = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    // Corner sizes follow theme.look.corners (CSS variables set in app/globals.css).
    borderRadius: {
      none: '0', sm: 'var(--r-1)', DEFAULT: 'var(--r-1)', md: 'var(--r-1)', lg: 'var(--r-2)', xl: 'var(--r-2)',
      '2xl': 'var(--r-3)', '3xl': 'var(--r-4)', full: 'var(--r-pill)',
    },
    extend: {
      colors: {
        brand: v('brand'),
        dark: v('dark'),
        action: v('action'),
        soft: v('soft'),
        mist: v('mist'),
        ink: v('ink'),
        highlight: v('highlight'),
        // The page background (theme.colors.paper, white when not set).
        paper: v('paper'),
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      maxWidth: { site: '76rem' },
      boxShadow: { card: '0 1px 2px rgb(var(--c-dark) / .06), 0 8px 24px -12px rgb(var(--c-dark) / .25)' },
    },
  },
  plugins: [],
} satisfies Config;
