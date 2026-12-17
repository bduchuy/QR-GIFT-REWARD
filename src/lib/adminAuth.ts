import { NextRequest, NextResponse } from "next/server";
import { configured, serverSupabase } from "@/lib/supabase";

/** Xác thực admin qua Bearer token + danh sách ADMIN_EMAILS. Trả về NextResponse nếu bị từ chối. */
export async function requireAdmin(req: NextRequest): Promise<NextResponse | null> {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || !configured()) {
    return NextResponse.json({ error: "Bạn chưa được cấp quyền." }, { status: 401 });
  }
  const { data, error } = await serverSupabase().auth.getUser(token);
  const allowed = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);
  const email = data.user?.email?.toLowerCase();
  if (error || !email || !allowed.includes(email)) {
    return NextResponse.json({ error: "Tài khoản không có quyền quản trị." }, { status: 403 });
  }
  return null;
}
