# QR Gift Reward

Ứng dụng đăng ký nhận quà bằng QR Code.

## Stack
Next.js 15, TypeScript, Supabase PostgreSQL/Auth, Tailwind CSS, Vercel.

## Chạy local
1. Dùng Node.js 20+.
2. Sao chép `.env.example` thành `.env.local`, điền thông tin Supabase.
3. Chạy nội dung `supabase/schema.sql` trong Supabase SQL Editor.
4. Chạy `npm install` rồi `npm run dev`.

## Admin
Tạo tài khoản email/password trong Supabase Dashboard → Authentication → Users, sau đó đăng nhập tại `/admin/login`.

## Deploy
Import repo vào Vercel và cấu hình `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Không đưa service role key vào biến NEXT_PUBLIC.
