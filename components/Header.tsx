'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { NavItem } from '@/lib/site';
import { Close, Menu, Phone } from './Icons';

// The server layout passes in everything that depends on the content file,
// so this client component stays small.
export default function Header({ variant = 'bar', nav, extra, logo, phone, phoneHref, topLeft, topRight, estimateLabel }: {
  variant?: 'bar' | 'simple' | 'centered'; nav: NavItem[]; extra: NavItem[]; logo: React.ReactNode; phone: string; phoneHref: string; topLeft: string; topRight: string | null; estimateLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const links = (
    <ul className={`flex items-center gap-1 ${variant === 'centered' ? 'justify-center' : ''}`}>
      {nav.map(n => (
        <li key={n.href}>
          <Link href={n.href}
            className={`inline-flex min-h-[44px] items-center rounded-full px-3 text-[15px] font-medium transition-colors hover:bg-soft hover:text-brand ${path === n.href ? 'text-brand' : 'text-ink/80'}`}
            aria-current={path === n.href ? 'page' : undefined}>{n.label}</Link>
        </li>
      ))}
    </ul>
  );
  const menuButton = (
    <button ref={button} type="button" className="inline-flex h-12 w-12 items-center justify-center rounded-full text-dark hover:bg-soft lg:hidden"
      aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(o => !o)}>
      {open ? <Close /> : <Menu />}
    </button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-dark/10 bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      {variant === 'centered' ? (
        <>
          {/* Wide screens: logo in the middle, menu centred underneath. */}
          <div className="wrap hidden h-[84px] grid-cols-[1fr_auto_1fr] items-center gap-6 lg:grid">
            <p className="truncate text-sm text-ink/80">{topLeft}</p>
            <Link href="/" className="flex min-h-[48px] items-center" aria-label="Home">{logo}</Link>
            <div className="flex justify-end"><a href={phoneHref} className="btn-action px-5"><Phone className="h-4 w-4" /> {phone}</a></div>
          </div>
          <nav aria-label="Main" className="hidden border-t border-dark/10 lg:block"><div className="wrap py-1">{links}</div></nav>
          <div className="wrap flex h-[72px] items-center justify-between gap-4 lg:hidden">
            <Link href="/" className="flex min-h-[48px] shrink-0 items-center" aria-label="Home">{logo}</Link>
            <div className="flex items-center gap-2">
              <a href={phoneHref} className="btn-action hidden px-5 sm:inline-flex"><Phone className="h-4 w-4" /> {phone}</a>
              {menuButton}
            </div>
          </div>
        </>
      ) : (<>
      {variant === 'bar' && <div className="hidden bg-dark text-white sm:block">
        <div className="wrap flex h-9 items-center justify-between gap-4 text-[13px]">
          <span className="truncate">{topLeft}</span>
          {topRight && <span className="truncate text-white/80">{topRight}</span>}
        </div>
      </div>}
      <div className="wrap flex h-[72px] items-center justify-between gap-4">
        <Link href="/" className="flex min-h-[48px] shrink-0 items-center" aria-label="Home">{logo}</Link>
        <nav aria-label="Main" className="hidden lg:block">{links}</nav>
        <div className="flex items-center gap-2">
          <a href={phoneHref} className="btn-action hidden px-5 sm:inline-flex"><Phone className="h-4 w-4" /> {phone}</a>
          <Link href="/contact" className="btn-ghost hidden px-5 xl:inline-flex">{estimateLabel}</Link>
          {menuButton}
        </div>
      </div>
      </>)}
      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="max-h-[calc(100vh-72px)] overflow-y-auto border-t border-dark/10 bg-paper lg:hidden">
          <ul className="wrap flex flex-col py-3">
            {[...nav, ...extra].map(n => (
              <li key={n.href}>
                <Link href={n.href} className="flex min-h-[48px] items-center rounded-xl px-3 text-lg font-medium text-dark hover:bg-soft">{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
