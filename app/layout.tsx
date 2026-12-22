import type { Metadata, Viewport } from 'next';
import { AnnouncementBar, CallBar, EmergencyStrip, OwnerQuestionsNotice } from '@/components/Bars';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import Logo from '@/components/Logo';
import { body, display } from '@/lib/fonts';
import { business, companyNav, content, has, licenseText, live, look, mainNav, phoneHref, themeVars, socialLinks } from '@/lib/site';
import { Analytics } from '@vercel/analytics/next';
import CallTracker from '@/components/CallTracker';
import './globals.css';

// Rebuild pages hourly so dated items (specials, announcements) drop off on their own.
export const revalidate = 3600;

const b = business;

export const metadata: Metadata = {
  metadataBase: new URL(b.url),
  title: { default: content.seo.title, template: `%s | ${b.name}` },
  description: content.seo.description,
  openGraph: { type: 'website', siteName: b.name, ...(content.home.image ? { images: [content.home.image] } : {}) },
  formatDetection: { telephone: false },
  robots: live ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: content.theme.colors.dark };

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': b.schemaType,
  name: b.name,
  legalName: b.legalName,
  url: b.url,
  telephone: b.phoneE164,
  email: b.email,
  ...(b.since ? { foundingDate: String(b.since) } : {}),
  ...(b.logo ? { logo: `${b.url}${b.logo}` } : {}),
  ...(content.home.image ? { image: `${b.url}${content.home.image}` } : {}),
  address: { '@type': 'PostalAddress', addressLocality: b.baseCity, addressRegion: b.region, addressCountry: 'US' },
  areaServed: has('service-areas') && content.areas?.length
    ? content.areas.map(a => ({ '@type': 'City', name: `${a.name}, ${b.region}` }))
    : b.serviceAreaLabel,
  ...(b.hours === '24/7' ? { openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS, opens: '00:00', closes: '23:59' } } : {}),
  knowsAbout: content.services.map(s => s.name),
  ...(socialLinks().length ? { sameAs: socialLinks().map(([, u]) => u) } : {}),
  ...(b.license ? { hasCredential: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'license', name: `${b.license.label} ${b.license.number}` } } : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const nav = mainNav();
  const extra = companyNav().filter(n => !nav.some(m => m.href === n.href));
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} style={themeVars as React.CSSProperties}
      data-corners={look.corners} data-cards={look.cards} data-sections={look.sections} data-headings={look.headings} data-type={look.type}>
      <body>
        <a href="#main" className="sr-only z-50 rounded-full bg-dark px-5 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:inline-flex focus:min-h-[48px] focus:items-center">
          Skip to content
        </a>
        <OwnerQuestionsNotice />
        <AnnouncementBar />
        <Header variant={look.header} nav={nav} extra={extra} logo={<Logo />} phone={b.phone} phoneHref={phoneHref}
          topLeft={`${b.hours === '24/7' ? '24/7 service' : b.hours} · ${b.serviceAreaLabel}`} topRight={licenseText} estimateLabel={business.freeEstimates ? 'Free Estimate' : 'Request Service'} />
        <EmergencyStrip />
        <main id="main">{children}</main>
        <Footer />
        <CallBar />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
        <Analytics />
        <CallTracker />
      </body>
    </html>
  );
}
