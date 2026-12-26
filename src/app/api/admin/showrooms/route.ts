import { NextRequest, NextResponse } from "next/server";
import { serverSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

const cleanName = (value: unknown) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");
const badName = () => NextResponse.json({ error: "Tên showroom phải từ 2 đến 100 ký tự." }, { status: 400 });

/** "Showroom Cần Thơ" -> "can-tho". Mã này nằm trong mã QR nên không đổi khi sửa tên. */
function toCode(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/^showroom\s+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const { data, error } = await serverSupabase()
    .from("showrooms")
    .select("id,code,name,active,sort_order")
    .order("sort_order")
    .order("name");
  if (error) return NextResponse.json({ error: "Không tải được danh sách showroom." }, { status: 500 });
  return NextResponse.json({ showrooms: data });
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const name = cleanName(body?.name);
  if (name.length < 2 || name.length > 100) return badName();

  const supabase = serverSupabase();
  const { data: existing, error: readError } = await supabase.from("showrooms").select("code,sort_order");
  if (readError) return NextResponse.json({ error: "Không thể thêm showroom." }, { status: 500 });

  const codes = new Set(existing.map((s) => s.code));
  const slug = toCode(name);
  const base = slug.length >= 2 ? slug : "showroom";
  let code = base;
  for (let i = 2; codes.has(code); i++) code = base + "-" + i;
  const sortOrder = Math.max(0, ...existing.map((s) => s.sort_order)) + 1;

  const { error } = await supabase.from("showrooms").insert({ code, name, sort_order: sortOrder });
  if (error) return NextResponse.json({ error: "Không thể thêm showroom." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  if (typeof body?.id !== "string") return NextResponse.json({ error: "Thiếu mã showroom." }, { status: 400 });
  const fields: { name?: string; active?: boolean } = {};
  if ("name" in body) {
    const name = cleanName(body.name);
    if (name.length < 2 || name.length > 100) return badName();
    fields.name = name;
  }
  if (typeof body.active === "boolean") fields.active = body.active;
  if (Object.keys(fields).length === 0) return NextResponse.json({ error: "Không có thay đổi." }, { status: 400 });
  const { error } = await serverSupabase().from("showrooms").update(fields).eq("id", body.id);
  if (error) return NextResponse.json({ error: "Không thể cập nhật showroom." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
