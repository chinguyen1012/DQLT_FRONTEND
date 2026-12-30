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
  ngaySinh?: string;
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
  ngaySinh?: string;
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
  updatedAt?: string;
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
  ghiChu?: string;
  active: boolean;
  householdCount: number;
  memberCount: number;
  createdAt?: string;
};

export type MilitiaList = {
  items: MilitiaCard[];
  total: number;
  page: number;
  limit: number;
};

export type OwnershipMember = {
  _id: string;
  hoTen: string;
  quanHe: string;
};

export type OwnershipHousehold = {
  _id: string;
  hoTen: string;
  khuPho: string;
  diaChi: string;
  members: OwnershipMember[];
};

export type OwnershipMilitia = {
  _id: string;
  name: string;
  username: string;
  khuVuc: string;
  active: boolean;
  householdCount: number;
  memberCount: number;
  households: OwnershipHousehold[];
};

export type OwnershipTree = {
  bch: Array<{ _id: string; name: string; username: string }>;
  danQuan: OwnershipMilitia[];
};

export const KHU_PHO = [
  "Bình Đức 1",
  "Bình Đức 2",
  "Bình Đức",
  "Bình Hòa",
  "Bình Nhâm",
  "Bình Phước",
  "Bình Thuận",
  "Chợ",
  "Đông Nhì",
  "Đông Tư",
  "Hòa Long",
  "Long Thới",
  "Nguyễn Trãi",
  "Tây",
  "Vĩnh Phú",
] as const;

export function matchKhuPho(value?: string | null) {
  const raw = (value || '').trim();
  if (!raw) return '';
  const exact = KHU_PHO.find((item) => item === raw);
  if (exact) return exact;
  const folded = foldKhuPho(raw);
  return (
    KHU_PHO.find((item) => foldKhuPho(item) === folded) ||
    ''
  );
}

function foldKhuPho(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/^khu pho\s+/, '')
    .trim();
}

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

export function birthYearOf(
  person?: { namSinh?: number | null; ngaySinh?: string | null; tuoi?: number | null } | null,
) {
  if (!person) return null;
  if (isBirthDate(person.ngaySinh)) return Number(person.ngaySinh!.slice(0, 4));
  if (typeof person.namSinh === 'number') return person.namSinh;
  if (typeof person.tuoi === 'number') return currentYear() - person.tuoi;
  return null;
}

export function isBirthYear(value: number) {
  return Number.isInteger(value) && value >= 1900 && value <= currentYear();
}

export function isBirthDate(value?: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return false;
  }
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return year >= 1900 && date.getTime() <= today.getTime();
}

export function formatBirthDate(
  person?: { namSinh?: number | null; ngaySinh?: string | null; tuoi?: number | null } | null,
) {
  if (isBirthDate(person?.ngaySinh)) {
    const [year, month, day] = person!.ngaySinh!.split('-');
    return `${day}/${month}/${year}`;
  }
  const year = birthYearOf(person);
  return year ? String(year) : '';
}

export function birthCaption(
  person?: { namSinh?: number | null; ngaySinh?: string | null; tuoi?: number | null } | null,
) {
  if (isBirthDate(person?.ngaySinh)) return `sinh ngày ${formatBirthDate(person)}`;
  const year = birthYearOf(person);
  return year ? `sinh năm ${year}` : 'chưa có ngày sinh';
}

export function householdPlace(household?: { khuPho?: string | null; diaChi?: string | null } | null) {
  const khuPho = household?.khuPho?.trim();
  const diaChi = household?.diaChi?.trim() || '';
  if (khuPho && diaChi) return `${khuPho} · ${diaChi}`;
  return khuPho || diaChi;
}
