import Link from "next/link";

/** Chân trang gọn, nhất quán giữa các trang khách hàng. */
export function SiteFooter() {
  return (
    <footer className="mx-auto mt-auto w-full max-w-6xl px-4 pb-8 pt-10 sm:px-6 print:hidden">
      <div className="flex flex-col items-center gap-4 border-t border-line/80 pt-6 text-center sm:flex-row sm:items-start sm:justify-between sm:text-left">
        <div>
          <p className="text-sm font-semibold tracking-tight text-ink">CTCP Yến Sào Nha Trang</p>
          <p className="mt-0.5 text-[13px] text-subtle">Chương trình tri ân khách hàng · QR Gift Reward</p>
        </div>
        <nav aria-label="Liên kết cuối trang" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[13px] font-medium">
          <Link href="/lookup" className="footer-link">
            Tra cứu mã QR
          </Link>
          <Link href="/program-qr" className="footer-link">
            Mã QR chương trình
          </Link>
          <Link href="/admin/login" className="footer-link">
            Quản trị viên
          </Link>
        </nav>
      </div>
      <p className="mt-5 text-center text-xs text-subtle sm:text-left">
        © {new Date().getFullYear()} CTCP Yến Sào Nha Trang. Bảo lưu mọi quyền.
      </p>
    </footer>
  );
}
