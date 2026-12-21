export type Role = 'BCH' | 'DAN_QUAN';

export type SessionUser = {
  _id: string;
  name: string;
  username: string;
  phone: string;
  role: Role;
  khuVuc: string;
  ghiChu: string;
  active: boolean;
  householdCount?: number;
  memberCount?: number;
  createdAt?: string;
};

export type Member = {
  _id: string;
  hoTen: string;
  namSinh?: number;
  tuoi?: number;
  quanHe: string;
  soDienThoai?: string;
};

export type Manager = {
  _id: string;
  name: string;
  username: string;
  phone?: string;
  khuVuc?: string;
};

export type Household = {
  _id: string;
  hoTen: string;
  namSinh?: number;
  tuoi?: number;
  khuPho?: string;
  diaChi: string;
  soDienThoai: string;
  ghiChu?: string;
  lat?: number | null;
  lng?: number | null;
  managedBy: Manager | string;
  members: Member[];
  createdAt?: string;
};

export type HouseholdList = {
  items: Household[];
  total: number;
  page: number;
  limit: number;
};

export type MilitiaCard = {
  _id: string;
  name: string;
  username: string;
  phone?: string;
  khuVuc?: string;
  active: boolean;
  householdCount: number;
  memberCount: number;
};

export const QUAN_HE = [
  'Vợ',
  'Chồng',
  'Con',
  'Cha',
  'Mẹ',
  'Anh/chị/em',
  'Ông/bà',
  'Cháu',
  'Khác',
];

export function roleLabel(role?: string) {
  return role === 'BCH' ? 'Ban Chỉ Huy' : 'Dân quân';
}

export function managerOf(value: Household['managedBy']): Manager | null {
  if (value && typeof value === 'object') return value;
  return null;
}

export function peopleCount(household?: { members?: unknown[] | null }) {
  return 1 + (household?.members?.length || 0);
}

export function currentYear() {
  return new Date().getFullYear();
}

export function birthYearOf(person?: { namSinh?: number | null; tuoi?: number | null } | null) {
  if (!person) return null;
  if (typeof person.namSinh === 'number') return person.namSinh;
  if (typeof person.tuoi === 'number') return currentYear() - person.tuoi;
  return null;
}

export function isBirthYear(value: number) {
  return Number.isInteger(value) && value >= 1900 && value <= currentYear();
}

export function householdPlace(household?: { khuPho?: string | null; diaChi?: string | null } | null) {
  const khuPho = household?.khuPho?.trim();
  const diaChi = household?.diaChi?.trim() || '';
  if (khuPho && diaChi) return `${khuPho} · ${diaChi}`;
  return khuPho || diaChi;
}
