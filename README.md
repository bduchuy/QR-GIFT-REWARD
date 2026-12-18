# QR Gift Reward

Ứng dụng đăng ký nhận quà bằng QR Code.

## Stack
Next.js 15, TypeScript, Supabase PostgreSQL/Auth, Tailwind CSS, Vercel.

## Chạy local
1. Dùng Node.js 20+.
2. Sao chép `.env.example` thành `.env.local`, điền thông tin Supabase.
3. Chạy nội dung `supabase/schema.sql` trong Supabase SQL Editor.
4. Chạy `npm install` rồi `npm run dev`.

## Nâng cấp Supabase đang hoạt động
Khi cập nhật một hệ thống đã có dữ liệu khách hàng, chạy **một lần** nội dung file
`supabase/migrations/20261218_prevent_duplicate_phone_registration.sql`
trong Supabase Dashboard → SQL Editor → New query.

Migration bổ sung khóa số điện thoại chuẩn hóa, bảo vệ ở cấp PostgreSQL và giữ nguyên
các bản ghi khách hàng lịch sử. Nếu dữ liệu cũ đã có nhiều bản ghi cùng một số ở định
dạng khác nhau, bản ghi đăng ký sớm nhất giữ khóa chuẩn hóa; các bản ghi lịch sử còn
lại vẫn được giữ nguyên và không bị xóa.

## Quy tắc số điện thoại
Số Việt Nam được chuẩn hóa về dạng `0xxxxxxxxx`. Ví dụ `0901234567`,
`+84901234567` và `090 123 4567` được xem là cùng một số điện thoại.
Một số điện thoại chỉ được đăng ký một lần; kiểm tra được thực hiện ở API và
PostgreSQL để chống gửi đồng thời hoặc bỏ qua giao diện.

## Admin
Tạo tài khoản email/password trong Supabase Dashboard → Authentication → Users, sau đó đăng nhập tại `/admin/login`.

## Deploy
Import repo vào Vercel và cấu hình `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Không đưa service role key vào biến NEXT_PUBLIC.
