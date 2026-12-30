import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { AlertTriangle, Check, Home, QrCode } from "lucide-react";
import { BrandSeal, LogoMark } from "@/components/Logo";
import { ShowroomTag } from "@/components/ShowroomTag";

export type RewardCustomer = {
  name: string;
  gift_name: string;
  created_at: string;
  redeemed: boolean;
  code?: string;
  showroom?: string | null;
};

/** Thẻ phiếu quà kèm mã QR xác nhận — phần trình bày dùng chung cho trang success. */
export function RewardVoucher({ token, customer }: { token: string; customer: RewardCustomer }) {
  const code = customer.code || "";

  return (
    <div className="voucher reveal mx-auto mt-5 max-w-xl">
      <div className="px-6 pt-7 text-center sm:px-9 sm:pt-9">
        <BrandSeal size={54} className="mx-auto" />
        <div className="mt-5 flex justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-accent">
            <Check size={14} aria-hidden /> Đăng ký thành công
          </span>
        </div>
        <h1 className="display mt-4 text-[2rem] sm:text-[2.5rem]">Cảm ơn {customer.name}!</h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-7 text-muted">
          Phần quà tri ân của bạn đã được giữ tại showroom. Hãy xuất trình mã QR bên dưới khi đến nhận.
        </p>

        <div className="mt-6 rounded-[var(--radius-card)] border border-primary-line bg-primary-soft px-5 py-5">
          <p className="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-surface text-primary shadow-[var(--shadow-control)]" aria-hidden>
              <Check size={15} />
            </span>
            Phần quà của bạn
          </p>
          <p className="display mt-2 text-[1.8rem] leading-tight text-primary sm:text-[2.1rem]">{customer.gift_name}</p>
        </div>
      </div>

      <div className="px-6 pb-7 sm:px-9 sm:pb-9">
        <div className="voucher-rule mt-8 pt-8 text-center">
          <span className="voucher-seal" aria-hidden>
            <LogoMark size={18} />
          </span>
          <div className="mx-auto inline-block rounded-[var(--radius-card)] border border-line bg-white p-4 shadow-[var(--shadow-card)]">
            <QRCodeSVG value={token} size={208} level="H" includeMargin fgColor="#2b1b1d" bgColor="#ffffff" />
          </div>
          <p className="mt-3 text-[11px] font-bold tracking-[0.18em] text-muted">MÃ QR XÁC NHẬN</p>
          <p className="mx-auto mt-2 max-w-xs text-[13px] leading-5 text-muted">
            Xuất trình mã này tại showroom để nhận quà. Mỗi mã chỉ được sử dụng một lần.
          </p>
        </div>

        {customer.showroom && <ShowroomTag name={customer.showroom} label="Showroom nhận quà" className="mt-5" />}

        {code && (
          <div className="mt-4 rounded-[var(--radius-control)] border border-dashed border-line-strong bg-canvas/60 p-4 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Mã code cá nhân</p>
            <p className="mt-1 select-all font-mono text-[1.75rem] font-bold tracking-[0.18em] text-primary sm:text-3xl">
              {code.slice(0, 4)}-{code.slice(4)}
            </p>
            <p className="mt-1 text-[13px] text-muted">Dùng khi không quét được mã QR.</p>
          </div>
        )}

        {customer.redeemed && (
          <p role="status" className="alert alert-warning mt-5">
            <AlertTriangle size={16} aria-hidden />
            <span>Mã QR này đã được sử dụng để nhận quà.</span>
          </p>
        )}

        <p className="mt-5 text-center text-sm leading-6 text-muted">
          Vui lòng lưu lại màn hình này để xem lại mã QR khi cần.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/" className="btn-primary">
            <Home size={16} aria-hidden /> Về trang chủ
          </Link>
          <Link href="/lookup" className="btn-secondary">
            <QrCode size={16} aria-hidden /> Tra cứu mã khác
          </Link>
        </div>
      </div>
    </div>
  );
}
