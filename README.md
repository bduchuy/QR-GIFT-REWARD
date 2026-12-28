# QR Gift Reward

Ứng dụng đăng ký nhận quà bằng QR Code.

## Stack
Next.js 15, TypeScript, Supabase PostgreSQL/Auth, Tailwind CSS, Vercel.

## Chạy local
1. Dùng Node.js 20+.
2. Sao chép `.env.example` thành `.env.local`, điền thông tin Supabase.
3. Với project mới, chạy toàn bộ `supabase/schema.sql` trong Supabase SQL Editor.
4. Chạy `npm ci` rồi `npm run dev`.

## Database đang hoạt động
Các thay đổi database được quản lý bằng migration trong `supabase/migrations/`.
Không chạy lại migration đã có trong lịch sử Supabase. Kiểm tra lịch sử bằng
Supabase Dashboard → Database → Migrations hoặc lệnh Supabase CLI tương ứng.

Các migration hiện tại:
- `20261217082914_add_customer_personal_code.sql`: thêm mã code cá nhân.
- `20261218065906_enforce_unique_normalized_customer_phone.sql`: chuẩn hóa số điện thoại và ngăn đăng ký trùng.
- `20261218072742_revoke_public_customer_and_gift_table_privileges.sql` và `20261218080000_revoke_public_table_privileges.sql`: đồng bộ các phiên bản migration bảo mật đã ghi nhận trên Supabase; thu hồi quyền thao tác trực tiếp của vai trò công khai.
- `20261226073817_add_showrooms.sql`: thêm showroom và ghi nhận khách đăng ký tại showroom nào.
- `20261228090000_canonicalize_vietnam_phone_prefixes.sql`: quy mọi kiểu tiền tố +84 về một số.

## Showroom
Mỗi showroom có mã QR riêng (`/register?cn=<mã>`), tải hoặc in tại `/admin/showrooms`.
Khách cũng có thể chọn showroom ở góc trên trang chủ. Bắt buộc chọn showroom mới đăng ký được.

## Quy tắc số điện thoại
Số Việt Nam được chuẩn hóa về dạng `0xxxxxxxxx`. Ví dụ `0901234567`,
`+84901234567` và `090 123 4567` được xem là cùng một số điện thoại.
`+840901234567`, `84901234567`, `0084901234567` cũng quy về cùng số. Mỗi số chỉ
đăng ký một lần, kể cả ở showroom khác.
Unique index PostgreSQL là lớp bảo vệ cuối cùng, kể cả khi có request đồng thời.

## Bảo mật
- Không đưa `SUPABASE_SERVICE_ROLE_KEY` vào biến `NEXT_PUBLIC_*`.
- Dữ liệu khách hàng chỉ được truy cập qua API server đã xác thực hoặc service role.
- Vai trò `anon` và `authenticated` chỉ được đọc quà; RLS chỉ hiển thị quà active.
- Tài khoản quản trị phải tồn tại trong Supabase Auth và email phải nằm trong `ADMIN_EMAILS`.

## Deploy
Cấu hình `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY` và `ADMIN_EMAILS` trên Vercel.
