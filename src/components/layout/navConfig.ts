import {
  Home,
  BookOpen,
  LayoutGrid,
  Users,
  Search,
  Library,
  User,
  PenTool,
  Settings,
  LifeBuoy,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

/** Primary public sections — same order everywhere (top bar, footer). */
export const MAIN_NAV: NavItem[] = [
  { label: 'Bosh sahifa', href: '/', icon: Home, exact: true },
  { label: 'Kitoblar', href: '/asarlar', icon: BookOpen },
  { label: 'Janrlar', href: '/janrlar', icon: LayoutGrid },
  { label: 'Yozuvchilar', href: '/mualliflar', icon: Users },
];

/** Asosiy menyuning oxirida turadigan shaxsiy bo'lim (kirmagan bo'lsa kirish sahifasiga olib boradi). */
export const LIBRARY_NAV: NavItem = { label: 'Kutubxonam', href: '/kutubxona', icon: Library };

export function isActive(pathname: string, item: { href: string; exact?: boolean }): boolean {
  if (item.exact || item.href === '/') return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export interface AccountMenuInput {
  isAdmin: boolean;
  writerStatus?: string | null;
  username?: string | null;
}

/** Items of the signed-in account dropdown, grouped. */
export function accountMenu({ isAdmin, writerStatus, username }: AccountMenuInput): NavItem[][] {
  const reader: NavItem[] = [
    { label: 'Kabinet', href: '/kabinet', icon: User },
    { label: 'Hamyon', href: '/kabinet?tab=hamyon', icon: Wallet },
    { label: 'Kutubxonam', href: '/kutubxona', icon: Library },
  ];
  const writer: NavItem[] =
    writerStatus === 'approved'
      ? [
          { label: 'Yozuvchi studiyasi', href: '/muallif', icon: PenTool },
          ...(username ? [{ label: 'Mening profilim', href: `/mualliflar/${username}`, icon: User }] : []),
        ]
      : writerStatus === 'pending'
        ? [{ label: 'Arizam (tekshirilmoqda)', href: '/muallif', icon: PenTool }]
        : [{ label: 'Yozuvchi bo‘lish', href: '/yozuvchi-bolish', icon: PenTool }];
  const misc: NavItem[] = [
    { label: 'Sozlamalar', href: '/sozlamalar', icon: Settings },
    { label: 'Yordam', href: '/yordam', icon: LifeBuoy },
  ];
  const groups = [reader, writer, misc];
  if (isAdmin) groups.unshift([{ label: 'Admin panel', href: '/diyoration', icon: ShieldCheck }]);
  return groups;
}

export const MOBILE_NAV: NavItem[] = [
  { label: 'Bosh', href: '/', icon: Home, exact: true },
  { label: 'Kitoblar', href: '/asarlar', icon: BookOpen },
  { label: 'Qidiruv', href: '/qidiruv', icon: Search },
  { label: 'Kutubxona', href: '/kutubxona', icon: Library },
];
