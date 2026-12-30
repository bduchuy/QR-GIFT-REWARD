import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mã QR nhận quà',
  description: 'Mã QR xác nhận phần quà tri ân của bạn tại Yến Sào Nha Trang.',
  robots: { index: false, follow: false },
};

export default function SuccessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
