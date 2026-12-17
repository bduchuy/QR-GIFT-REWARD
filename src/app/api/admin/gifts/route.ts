import { NextRequest, NextResponse } from "next/server";
import { serverSupabase } from "@/lib/supabase";
import { requireAdmin } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

function parseFields(b: Record<string, unknown> | null, partial: boolean) {
  const out: Record<string, unknown> = {};
  if (!b) return { error: "Dữ liệu không hợp lệ." };
  if (!partial || "name" in b) {
    const name = typeof b.name === "string" ? b.name.trim().replace(/\s+/g, " ") : "";
    if (name.length < 2 || name.length > 100) return { error: "Tên quà phải từ 2 đến 100 ký tự." };
    out.name = name;
  }
  if ("description" in b) {
    if (typeof b.description !== "string" || b.description.length > 300) return { error: "Mô tả tối đa 300 ký tự." };
    out.description = b.description.trim();
  }
  if (!partial || "stock" in b) {
    const stock = Number(b.stock);
    if (!Number.isInteger(stock) || stock < 0 || stock > 1_000_000) return { error: "Tồn kho phải là số nguyên không âm." };
    out.stock = stock;
  }
  if ("sort_order" in b) {
    const order = Number(b.sort_order);
    if (!Number.isInteger(order)) return { error: "Thứ tự phải là số nguyên." };
    out.sort_order = order;
  }
  if ("active" in b) {
    if (typeof b.active !== "boolean") return { error: "Trạng thái không hợp lệ." };
    out.active = b.active;
  }
  return { fields: out };
}

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const supabase = serverSupabase();
  const [gifts, customers] = await Promise.all([
    supabase.from("gifts").select("id,name,description,stock,active,sort_order,created_at").order("sort_order").order("created_at"),
    supabase.from("customers").select("gift_id,redeemed"),
  ]);
  if (gifts.error || customers.error) {
    return NextResponse.json({ error: "Không tải được danh sách quà." }, { status: 500 });
  }
  const counts = new Map<string, { registered: number; redeemed: number }>();
  for (const c of customers.data ?? []) {
    const entry = counts.get(c.gift_id) ?? { registered: 0, redeemed: 0 };
    entry.registered += 1;
    if (c.redeemed) entry.redeemed += 1;
    counts.set(c.gift_id, entry);
  }
  return NextResponse.json({
    gifts: (gifts.data ?? []).map((g) => ({ ...g, ...(counts.get(g.id) ?? { registered: 0, redeemed: 0 }) })),
  });
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const parsed = parseFields(await req.json().catch(() => null), false);
  if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { data, error } = await serverSupabase().from("gifts").insert(parsed.fields!).select().single();
  if (error) return NextResponse.json({ error: "Không thể thêm quà." }, { status: 500 });
  return NextResponse.json({ gift: data });
}

export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  if (typeof body?.id !== "string") return NextResponse.json({ error: "Thiếu mã quà." }, { status: 400 });
  const parsed = parseFields(body, true);
  if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });
  if (Object.keys(parsed.fields!).length === 0) return NextResponse.json({ error: "Không có thay đổi." }, { status: 400 });
  const { data, error } = await serverSupabase().from("gifts").update(parsed.fields!).eq("id", body.id).select().maybeSingle();
  if (error) return NextResponse.json({ error: "Không thể cập nhật quà." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Không tìm thấy quà." }, { status: 404 });
  return NextResponse.json({ gift: data });
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get("id") || "";
  if (!id) return NextResponse.json({ error: "Thiếu mã quà." }, { status: 400 });
  const supabase = serverSupabase();
  const { count } = await supabase.from("customers").select("id", { count: "exact", head: true }).eq("gift_id", id);
  if (count && count > 0) {
    return NextResponse.json({ error: "Quà đã có người đăng ký, không thể xoá. Hãy tắt hiển thị thay vì xoá." }, { status: 409 });
  }
  const { error } = await supabase.from("gifts").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Không thể xoá quà." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
