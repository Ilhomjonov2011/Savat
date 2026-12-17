'use client';

import { Require } from '@/components/admin/AdminContext';
import { AuditLog } from '@/components/admin/People';

export default function Page() {
  return (
    <Require perm="staff:manage">
      <AuditLog />
    </Require>
  );
}
