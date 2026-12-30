/** Chuyển lỗi kỹ thuật khó hiểu (ví dụ thiếu cấu hình Supabase) thành thông báo tiếng Việt gần gũi. */
export function friendlyError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : "";
  if (/supabaseUrl|supabaseKey/i.test(message)) return "Chưa cấu hình kết nối Supabase cho môi trường này.";
  return message || fallback;
}
