import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Tra cứu mã QR',
  description: 'Nhập số điện thoại đã đăng ký để xem lại mã QR nhận quà tri ân của bạn.',
};

export default function LookupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
