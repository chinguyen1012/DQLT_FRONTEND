import { useAuth } from '@/contexts/AuthContext';
import { roleLabel } from '@/lib/types';
import {
  Home,
  LayoutDashboard,
  LogOut,
  Shield,
  UserRound,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect } from 'react';

const NAV = [
  { href: '/', label: 'Tổng quan', icon: LayoutDashboard, exact: true },
  { href: '/ho-dan', label: 'Hộ dân', icon: Home },
  { href: '/dan-quan', label: 'Dân quân', icon: Users, bchOnly: true },
  { href: '/ho-so', label: 'Hồ sơ', icon: UserRound },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const isLogin = router.pathname === '/login';

  useEffect(() => {
    if (loading) return;
    if (!user && !isLogin) router.replace('/login');
    if (user && isLogin) router.replace('/');
  }, [loading, user, isLogin, router]);

  if (loading || (!user && !isLogin)) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0d1612] text-sm text-zinc-300">
        Đang tải hệ thống...
      </div>
    );
  }

  if (isLogin || !user) return <>{children}</>;

  const items = NAV.filter((item) => !item.bchOnly || user.role === 'BCH');

  return (
    <div className="min-h-screen bg-[#e7eee9]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-white/10 bg-gradient-to-b from-[#17241c] via-[#0e1813] to-[#07110c] text-zinc-200 md:flex">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(34,197,94,0.18),transparent_55%)]" />
        <div className="relative flex items-center gap-3 px-5 pb-4 pt-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#22c55e]/15 ring-1 ring-[#22c55e]/30">
            <Shield className="h-5 w-5 text-[#4ade80]" />
          </div>
          <div>
            <p className="text-base font-bold text-white">DQLT</p>
            <p className="text-[11px] text-zinc-500">Dân quân · Hộ dân</p>
          </div>
        </div>
        <p className="relative mb-2 px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-600">
          Điều hướng
        </p>
        <nav className="relative flex-1 space-y-1 px-3">
          {items.map((item) => {
            const Icon = item.icon;
            const active = isActive(router.pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? 'bg-gradient-to-r from-[#4ade80] to-[#22c55e] font-semibold text-[#052e16] shadow-lg shadow-[#22c55e]/20'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="relative m-3 rounded-2xl bg-white/5 p-3">
          <p className="truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="text-xs text-zinc-500">{roleLabel(user.role)}</p>
          <button
            type="button"
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm text-zinc-200 hover:bg-white/15"
          >
            <LogOut className="h-4 w-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      <div className="md:pl-[260px]">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-black/5 bg-[#e7eee9]/90 px-4 py-3 backdrop-blur md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <Shield className="h-5 w-5 text-[#1f7a45]" />
            <span className="font-bold">DQLT</span>
          </div>
          <p className="hidden text-sm text-zinc-500 md:block">
            Hệ thống dân quân quản lý hộ dân
          </p>
          <div className="ml-auto flex items-center gap-2">
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight">{user.name}</p>
              <p className="text-[11px] text-zinc-500">{roleLabel(user.role)}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl p-2 text-zinc-500 hover:bg-white md:hidden"
              aria-label="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>
        <main className="px-4 py-5 pb-28 md:px-8 md:pb-10">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid border-t border-black/5 bg-white/95 px-2 py-2 backdrop-blur md:hidden" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(router.pathname, item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium ${
                active ? 'text-[#146c3a]' : 'text-zinc-500'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
