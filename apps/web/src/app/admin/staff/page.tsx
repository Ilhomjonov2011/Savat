'use client';

import { Require } from '@/components/admin/AdminContext';
import { StaffManager } from '@/components/admin/People';

export default function Page() {
  return (
    <Require perm="staff:manage">
      <StaffManager />
    </Require>
  );
}
