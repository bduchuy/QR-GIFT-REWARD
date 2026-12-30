import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ShowroomPicker } from "@/components/ShowroomPicker";

/** Thanh đầu trang dùng chung cho mọi trang khách hàng. */
export function SiteHeader({ showroomPicker = true }: { showroomPicker?: boolean }) {
  return (
    <header className="site-header print:hidden">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pb-3 pt-5 sm:px-6 sm:pt-6">
        <Link
          href="/"
          aria-label="Yến Sào Nha Trang — Về trang chủ"
          className="shrink-0 rounded-lg focus-visible:outline-offset-4"
        >
          <Logo className="h-7 w-auto sm:h-8" priority />
        </Link>
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <nav aria-label="Điều hướng chính" className="hidden items-center md:flex">
            <Link href="/register" className="nav-link">
              Nhận quà
            </Link>
            <Link href="/lookup" className="nav-link">
              Tra cứu QR
            </Link>
          </nav>
          {showroomPicker && <ShowroomPicker />}
        </div>
      </div>
    </header>
  );
}
