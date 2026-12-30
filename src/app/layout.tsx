import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource-variable/playfair-display';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Yến Sào Nha Trang — Tri ân khách hàng',
    template: '%s · Yến Sào Nha Trang',
  },
  description:
    'Chương trình tri ân khách hàng của CTCP Yến Sào Nha Trang: đăng ký nhận quà bằng mã QR, quay vòng may mắn và nhận quà tại showroom gần nhất.',
  applicationName: 'Yến Sào Nha Trang',
  keywords: ['Yến Sào Nha Trang', 'tri ân khách hàng', 'quay vòng may mắn', 'nhận quà', 'QR Gift Reward'],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#faf6f0',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className="bg-canvas">
      <body className="min-h-screen font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
