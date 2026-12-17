import { SearchX, WifiOff } from 'lucide-react';
import { Button } from './Button';
import { useT } from '@/i18n';

export function EmptyState() {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line px-6 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-surface-2 text-muted"><SearchX size={28} /></span>
      <h3 className="text-xl">{t.states.emptyTitle}</h3>
      <p className="max-w-sm text-muted">{t.states.emptyText}</p>
    </div>
  );
}

export function ErrorState({ kind, onRetry }: { kind?: string; onRetry: () => void }) {
  const t = useT();
  const text = kind === 'network' ? t.states.errorNetwork : kind === 'rate_limit' ? t.states.errorRate : t.states.errorServer;
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-3xl border border-line bg-surface px-6 py-14 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-accent/12 text-accent"><WifiOff size={28} /></span>
      <h3 className="text-xl">{t.states.errorTitle}</h3>
      <p className="max-w-md text-muted">{text}</p>
      <Button variant="soft" onClick={onRetry}>{t.states.retry}</Button>
    </div>
  );
}
