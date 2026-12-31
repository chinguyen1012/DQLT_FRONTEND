import { CursorSpotlight, PageFade } from "@/components/motion/MotionBits";
import { InstallAppButton } from "@/components/pwa/PwaSupport";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { roleLabel } from "@/lib/types";
import { motion } from "framer-motion";
import {
  GitBranch,
  Home,
  LayoutDashboard,
  LogOut,
  Moon,
  Shield,
  Sun,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect } from "react";

const NAV = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard, exact: true },

  { href: "/ho-dan", label: "Hộ dân", icon: Home },
  { href: "/dan-quan", label: "Dân quân", icon: Users, bchOnly: true },
  { href: "/so-do", label: "Sơ đồ", icon: GitBranch },
  { href: "/ho-so", label: "Hồ sơ", icon: UserRound },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const isLogin = router.pathname === "/login";

  useEffect(() => {
    if (loading) return;
    if (!user && !isLogin) router.replace("/login");
    if (user && isLogin) router.replace("/");
  }, [loading, user, isLogin, router]);

  if (loading || (!user && !isLogin)) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0d1612] text-sm text-zinc-300">
        <div className="w-56 space-y-3">
          <div className="h-3 animate-pulse rounded-full bg-white/15" />
          <div className="h-3 animate-pulse rounded-full bg-white/10" />
          <p className="text-center">Đang tải hệ thống...</p>
        </div>
      </div>
    );
  }

  if (isLogin || !user) return <>{children}</>;

  const items = NAV.filter((item) => !item.bchOnly || user.role === "BCH");

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#e7eee9] text-[#14201a] dark:bg-[#07110c] dark:text-[#e8f3ec]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="mesh-layer absolute inset-[-8%] bg-[radial-gradient(circle_at_12%_8%,rgba(74,222,128,0.22),transparent_32%),radial-gradient(circle_at_88%_0%,rgba(20,83,45,0.18),transparent_28%),radial-gradient(circle_at_70%_90%,rgba(16,185,129,0.12),transparent_30%)] dark:bg-[radial-gradient(circle_at_12%_8%,rgba(34,197,94,0.16),transparent_34%),radial-gradient(circle_at_90%_10%,rgba(6,78,59,0.45),transparent_30%)]" />
      </div>
      <CursorSpotlight />

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] flex-col border-r border-white/10 bg-[#0e1813]/80 text-zinc-200 backdrop-blur-xl md:flex">
        <div className="relative flex items-center gap-3 px-5 pb-4 pt-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#22c55e]/15 ring-1 ring-[#22c55e]/30">
            <Shield className="h-5 w-5 text-[#4ade80]" />
          </div>
          <div>
            <p className="text-base font-bold text-white">DQLT</p>
            <p className="text-[11px] text-zinc-400">Dân quân · Hộ dân</p>
          </div>
        </div>
        <p className="relative mb-2 px-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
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
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                  active
                    ? "font-semibold text-[#052e16]"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#4ade80] to-[#22c55e] shadow-lg shadow-[#22c55e]/20"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  />
                ) : null}
                <Icon className="relative h-4 w-4" />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="relative m-3 rounded-2xl bg-white/5 p-3">
          <p className="truncate text-sm font-semibold text-white">
            {user.name}
          </p>
          <p className="text-xs text-zinc-400">{roleLabel(user.role)}</p>
          <button
            type="button"
            onClick={logout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm text-zinc-200 transition hover:bg-white/15 active:scale-[0.98]"
          >
            <LogOut className="h-4 w-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      <div className="relative md:pl-[260px]">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-black/5 bg-[#e7eee9]/75 px-4 py-3 backdrop-blur-xl dark:border-white/10 dark:bg-[#07110c]/70 md:px-8">
          <div className="flex items-center gap-2 md:hidden">
            <Shield className="h-5 w-5 text-[#1f7a45] dark:text-[#4ade80]" />
            <span className="font-bold">DQLT</span>
          </div>
          <p className="hidden text-sm text-zinc-500 dark:text-zinc-400 md:block">
            Hệ thống dân quân quản lý hộ dân Phường Lái Thiêu
          </p>
          <div className="ml-auto flex items-center gap-2">
            <InstallAppButton />
            <button
              type="button"
              onClick={toggle}
              className="rounded-xl p-2 text-zinc-600 transition hover:bg-white/70 active:scale-95 dark:text-zinc-200 dark:hover:bg-white/10"
              aria-label={
                theme === "dark"
                  ? "Chuyển giao diện sáng"
                  : "Chuyển giao diện tối"
              }
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight">{user.name}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {roleLabel(user.role)}
              </p>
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
        <main className="px-4 py-5 pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:px-8 md:pb-10">
          <PageFade id={router.pathname}>{children}</PageFade>
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid border-t border-black/5 bg-white/80 px-2 pt-2 backdrop-blur-xl dark:border-white/10 dark:bg-[#0e1813]/85 md:hidden"
        style={{
          gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
          paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))",
        }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(router.pathname, item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition active:scale-95 ${
                active ? "text-[#146c3a] dark:text-[#86efac]" : "text-zinc-500"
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
