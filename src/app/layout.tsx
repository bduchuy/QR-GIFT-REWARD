import type { Metadata } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
export const metadata: Metadata = { title: 'QR Gift Reward', description: 'Đăng ký nhận quà bằng mã QR.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang='vi'><body>{children}</body></html>; }
