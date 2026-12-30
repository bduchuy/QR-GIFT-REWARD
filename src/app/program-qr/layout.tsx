import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Mã QR chương trình',
  description: 'Mã QR đăng ký nhận quà đặt tại quầy showroom Yến Sào Nha Trang.',
};

export default function ProgramQrLayout({ children }: { children: React.ReactNode }) {
  return children;
}
