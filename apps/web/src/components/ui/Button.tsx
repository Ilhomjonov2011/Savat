import { cn } from '@/lib/cn';

type Variant = 'primary' | 'soft' | 'ghost' | 'outline';
type Size = 'sm' | 'md' | 'lg';

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:brightness-110 shine',
  soft: 'bg-primary/12 text-primary hover:bg-primary/20',
  ghost: 'text-ink hover:bg-surface-2',
  outline: 'border border-line text-ink hover:border-primary hover:text-primary',
};
const sizes: Record<Size, string> = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-5 text-sm', lg: 'h-13 px-7 text-base' };

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({ variant = 'primary', size = 'md', className, ...props }: Props) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition duration-200 active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100',
        variants[variant],
        sizes[size],
        className,
      )}
    />
  );
}

/** Link ko'rinishidagi tugma uchun bir xil uslub */
export const buttonClass = (variant: Variant = 'primary', size: Size = 'md', extra?: string) =>
  cn('inline-flex items-center justify-center gap-2 rounded-xl font-bold transition duration-200 active:scale-[0.97]', variants[variant], sizes[size], extra);
