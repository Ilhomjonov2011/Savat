'use client';

import { Require } from '@/components/admin/AdminContext';
import { CustomersTable } from '@/components/admin/People';

export default function Page() {
  return (
    <Require perm="customers:read">
      <CustomersTable />
    </Require>
  );
}
