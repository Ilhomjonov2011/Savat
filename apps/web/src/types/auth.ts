import type { Localized } from './product';

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: string;
  createdAt: string;
}

export interface Address {
  id: string;
  label: string;
  regionId: string;
  districtId: string;
  street: string;
  regionName: Localized;
  districtName: string;
}
