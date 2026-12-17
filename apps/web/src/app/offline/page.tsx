import type { Metadata } from 'next';
import { OfflineView } from './OfflineView';

export const metadata: Metadata = { title: 'Internet yo‘q', robots: { index: false } };

export default function OfflinePage() {
  return <OfflineView />;
}
