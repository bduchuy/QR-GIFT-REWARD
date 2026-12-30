import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Đăng ký nhận quà',
  description: 'Điền thông tin, quay vòng may mắn và nhận mã QR xác nhận phần quà tri ân tại showroom Yến Sào Nha Trang.',
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
