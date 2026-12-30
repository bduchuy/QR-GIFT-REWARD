"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, Gift, LayoutDashboard, LogOut, MapPin, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/Logo";
import { browserSupabase } from "@/lib/supabase";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin/gifts", label: "Quà tặng", icon: Gift },
  { href: "/admin/showrooms", label: "Showroom & QR", icon: MapPin },
];

/** Khung chung cho khu vực quản trị: logo, điều hướng tab, đăng xuất và tiêu đề từng trang. */
export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await browserSupabase().auth.signOut();
    } finally {
      router.replace("/admin/login");
    }
  }

  return (
    <div className="min-h-screen">
      <header className="site-header print:hidden">
        <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/admin" className="flex items-center gap-3 rounded-xl focus-visible:outline-offset-4" aria-label="Yến Sào Nha Trang — Quản trị">
              <Logo className="h-7 w-auto sm:h-8" priority />
              <span className="hidden h-7 w-px bg-line-strong sm:block" aria-hidden />
              <span className="hidden text-[11px] font-bold uppercase tracking-[0.18em] text-muted sm:block">Quản trị</span>
            </Link>
            <div className="flex items-center gap-0.5">
              <Link href="/" className="btn-ghost btn-sm">
                <ArrowUpRight size={15} aria-hidden /> Trang khách
              </Link>
              <button type="button" onClick={() => void signOut()} disabled={signingOut} className="btn-ghost btn-sm">
                <LogOut size={15} aria-hidden /> {signingOut ? "Đang thoát..." : "Đăng xuất"}
              </button>
            </div>
          </div>
          <nav aria-label="Điều hướng quản trị" className="mt-4 flex gap-1 overflow-x-auto border-b border-line/80">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={
                    "inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors " +
                    (active ? "border-primary text-primary" : "border-transparent text-muted hover:border-line-strong hover:text-ink")
                  }
                >
                  <Icon size={16} aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl font-bold sm:text-[1.75rem]">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
      </main>
    </div>
  );
}
