import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const WIDTHS = {
  narrow: "max-w-xl",
  default: "max-w-3xl",
  wide: "max-w-6xl",
} as const;

/** Khung trang khách hàng: header, nội dung căn giữa, footer và liên kết quay lại tuỳ chọn. */
export function PageShell({
  children,
  back,
  width = "default",
  showroomPicker = true,
  className = "",
}: {
  children: ReactNode;
  back?: { href: string; label: string };
  width?: keyof typeof WIDTHS;
  showroomPicker?: boolean;
  className?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader showroomPicker={showroomPicker} />
      <main className={"mx-auto w-full flex-1 px-4 pb-10 sm:px-6 " + WIDTHS[width] + " " + className}>
        {back && (
          <Link
            href={back.href}
            className="inline-flex items-center gap-1.5 rounded-full py-1.5 text-sm font-medium text-muted transition-colors hover:text-primary"
          >
            <ArrowLeft size={16} aria-hidden />
            {back.label}
          </Link>
        )}
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
