'use client';

import { Require } from '@/components/admin/AdminContext';
import { Dashboard } from '@/components/admin/Dashboard';

export default function Page() {
  return (
    <Require perm="dashboard:view">
      <Dashboard />
    </Require>
  );
}
