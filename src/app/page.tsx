import Link from 'next/link';
import { ArrowRight, Gift, QrCode, ShieldCheck } from 'lucide-react';
import { BrandSeal } from '@/components/Logo';
import { PageShell } from '@/components/PageShell';

const STEPS = [
  { title: 'Chọn showroom', text: 'Chọn showroom bạn sẽ ghé để nhận quà.' },
  { title: 'Điền thông tin', text: 'Họ tên và số điện thoại, chỉ mất một phút.' },
  { title: 'Quay & nhận mã QR', text: 'Quay vòng may mắn và nhận mã QR xác nhận.' },
];

export default function Home() {
  return (
    <PageShell width="wide">
      <section className="grid items-center gap-10 pb-4 pt-8 md:grid-cols-[1.08fr_0.92fr] md:gap-12 md:pb-10 md:pt-12 lg:pt-16">
        <div className="reveal">
          <span className="eyebrow">Chương trình tri ân khách hàng</span>
          <h1 className="display mt-5 text-[2.5rem] sm:text-[3.25rem] lg:text-[3.6rem] xl:text-[4.1rem]">
            <span className="sm:whitespace-nowrap">Một chút bất ngờ,</span>
            <br />
            <span className="text-primary">một niềm vui lớn.</span>
          </h1>
          <p className="mt-6 max-w-xl text-[1.0625rem] leading-7 text-muted sm:text-lg sm:leading-8">
            Cảm ơn bạn đã tin chọn Yến Sào Nha Trang. Đăng ký trong một phút, quay vòng may mắn và nhận phần quà tri ân tại showroom gần nhất.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href="/register" className="btn-primary btn-lg w-full sm:w-auto">
              Đăng ký nhận quà
              <ArrowRight size={18} aria-hidden />
            </Link>
            <Link href="/lookup" className="btn-secondary btn-lg w-full sm:w-auto">
              <QrCode size={18} aria-hidden />
              Tra cứu mã QR
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            <li className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-accent" aria-hidden />
              Bảo mật thông tin
            </li>
            <li className="flex items-center gap-2">
              <Gift size={16} className="text-primary" aria-hidden />
              Nhận quà tại showroom
            </li>
          </ul>
        </div>

        <aside className="reveal reveal-2" aria-label="Cách tham gia chương trình">
          <div className="voucher p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <BrandSeal size={60} />
              <span className="rounded-full border border-line bg-surface px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                Phiếu tri ân
              </span>
            </div>
            <h2 className="display mt-6 text-[1.75rem] sm:text-[2rem]">Quà tặng đang chờ bạn</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Ba bước gọn nhẹ, không cần tải ứng dụng.</p>
            <ol className="mt-5 divide-y divide-dashed divide-line">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <span
                    aria-hidden
                    className="display grid h-9 w-9 flex-none place-items-center rounded-full border border-primary-line bg-primary-soft text-base font-semibold text-primary"
                  >
                    {index + 1}
                  </span>
                  <span>
                    <span className="block text-[15px] font-semibold leading-6 text-ink">{step.title}</span>
                    <span className="mt-0.5 block text-sm leading-6 text-muted">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="voucher-rule mt-5 pt-5 text-[13px] leading-5 text-muted">
              Mỗi số điện thoại được tham gia một lần. Phần quà nhận trực tiếp tại showroom bạn chọn.
            </p>
          </div>
        </aside>
      </section>
    </PageShell>
  );
}
