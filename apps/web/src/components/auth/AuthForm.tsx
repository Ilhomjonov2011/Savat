'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2, LogIn, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { PhoneField } from '@/components/ui/PhoneField';
import { useT } from '@/i18n';
import { ApiError, authApi } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useAuth } from '@/store/auth';
import { safeNext } from './useLogout';

type Values = { name: string; phone: string; password: string; email?: string };
const field = 'h-12 w-full rounded-xl border bg-surface-2 px-4 outline-none transition focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/15';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const t = useT();
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const status = useAuth((s) => s.status);
  const isRegister = mode === 'register';

  const schema = useMemo(
    () =>
      z.object({
        name: isRegister ? z.string().trim().min(2, t.checkout.errors.name).max(80) : z.string().optional(),
        phone: z.string().regex(/^\d{9}$/, t.checkout.errors.phone),
        password: isRegister ? z.string().min(8, t.auth.errors.password).max(128) : z.string().min(1, t.auth.errors.passwordRequired),
        email: isRegister ? z.union([z.literal(''), z.string().email(t.auth.errors.email)]).optional() : z.string().optional(),
      }),
    [t, isRegister],
  );
  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitted } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '', phone: '', password: '', email: '' } });
  const phone = watch('phone');

  // Allaqachon kirgan bo'lsa, bu sahifani ko'rsatmaymiz
  useEffect(() => { if (status === 'authed') router.replace(next); }, [status, next, router]);

  const mutation = useMutation({
    mutationFn: (v: Values) => (isRegister ? authApi.register({ name: v.name.trim(), phone: `998${v.phone}`, password: v.password, email: v.email?.trim() || undefined }) : authApi.login({ phone: `998${v.phone}`, password: v.password })),
    onSuccess: ({ user, accessToken }) => {
      useAuth.getState().setSession(user, accessToken);
      toast.success(`${t.auth.welcome}, ${user.name}!`);
      router.replace(next);
    },
    onError: (e) => {
      const err = e as ApiError;
      toast.error(err.status === 0 ? t.auth.errors.network : err.status === 429 ? t.auth.errors.rate : err.code === 'INVALID_CREDENTIALS' ? t.auth.errors.invalid : err.code === 'ACCOUNT_EXISTS' ? t.auth.errors.exists : t.auth.errors.generic);
    },
  });

  const err = (m?: string) => m && <p role="alert" className="mt-1.5 text-sm font-semibold text-accent">{m}</p>;
  const label = 'mb-1.5 block text-sm font-bold';
  const Icon = isRegister ? UserPlus : LogIn;

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="space-y-4 rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <span className="grid size-14 place-items-center rounded-2xl bg-primary/12 text-primary"><Icon size={26} /></span>
        <div>
          <h1 className="text-3xl">{isRegister ? t.auth.registerTitle : t.auth.loginTitle}</h1>
          <p className="mt-1 text-muted">{isRegister ? t.auth.registerText : t.auth.loginText}</p>
        </div>

        {isRegister && (
          <div>
            <label htmlFor="name" className={label}>{t.checkout.name}</label>
            <input id="name" autoComplete="name" placeholder={t.checkout.namePh} {...register('name')} className={cn(field, errors.name ? 'border-accent' : 'border-line')} />
            {err(errors.name?.message)}
          </div>
        )}
        <div>
          <label htmlFor="phone" className={label}>{t.checkout.phone}</label>
          <PhoneField id="phone" value={phone} invalid={!!errors.phone} onChange={(d) => setValue('phone', d, { shouldValidate: isSubmitted })} />
          {err(errors.phone?.message)}
        </div>
        <div>
          <label htmlFor="password" className={label}>{t.auth.password}</label>
          <input id="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} {...register('password')} className={cn(field, errors.password ? 'border-accent' : 'border-line')} />
          {isRegister && !errors.password && <p className="mt-1.5 text-xs text-muted">{t.auth.passwordHint}</p>}
          {err(errors.password?.message)}
        </div>
        {isRegister && (
          <div>
            <label htmlFor="email" className={label}>{t.auth.email}</label>
            <input id="email" type="email" autoComplete="email" {...register('email')} className={cn(field, errors.email ? 'border-accent' : 'border-line')} />
            {err(errors.email?.message)}
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={mutation.isPending}>
          {mutation.isPending ? <><Loader2 size={18} className="animate-spin" />{t.auth.wait}</> : isRegister ? t.auth.register : t.auth.login}
        </Button>
        <p className="text-center text-sm text-muted">
          {isRegister ? t.auth.haveAccount : t.auth.noAccount}{' '}
          <Link href={`${isRegister ? '/login' : '/register'}${next !== '/account' ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-bold text-primary hover:underline">{isRegister ? t.auth.login : t.auth.register}</Link>
        </p>
      </form>
    </div>
  );
}
