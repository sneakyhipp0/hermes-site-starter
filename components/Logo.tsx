import Image from 'next/image';
import { business } from '@/lib/site';

/** The business logo, or its name set in the display face until a logo file exists. */
export default function Logo({ light = false, className = 'h-10 w-auto sm:h-12' }: { light?: boolean; className?: string }) {
  if (business.logo) {
    return <Image src={business.logo} alt={business.name} width={340} height={80} priority className={className} unoptimized={business.logo.endsWith('.svg')} />;
  }
  return (
    <span className={`font-display text-xl font-extrabold tracking-tight sm:text-2xl ${light ? 'text-white' : 'text-dark'}`}>
      {business.name}
    </span>
  );
}
