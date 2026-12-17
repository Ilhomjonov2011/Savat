import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { cn } from '@/lib/cn';

export function Logo({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <Link href="/" className={cn('group inline-flex items-center gap-2.5', className)} aria-label={siteConfig.name}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={siteConfig.logo} alt="" width={size} height={size} className="rounded-full transition duration-500 group-hover:rotate-[360deg] group-hover:drop-shadow-[0_0_10px_var(--primary)]" style={{ width: size, height: size }} />
      <span className="text-xl font-extrabold tracking-tight">{siteConfig.name}</span>
    </Link>
  );
}
