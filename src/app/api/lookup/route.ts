import { NextRequest, NextResponse } from "next/server";
import { configured, serverSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// Giới hạn tần suất đơn giản theo IP (bộ nhớ tiến trình): 8 lần / 10 phút.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 8;

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [key, times] of hits) if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key);
  }
  return recent.length > MAX_HITS;
}

/** Chuẩn hoá về dạng 0xxxxxxxxx và +84xxxxxxxxx để khớp với dữ liệu đã đăng ký. */
function phoneVariants(raw: string): string[] | null {
  const phone = raw.replace(/[\s.-]/g, "");
  if (!/^(0|\+84)[0-9]{9,10}$/.test(phone)) return null;
  const local = phone.startsWith("+84") ? "0" + phone.slice(3) : phone;
  return [local, "+84" + local.slice(1)];
}

export async function POST(req: NextRequest) {
  if (!configured()) {
    return NextResponse.json({ error: "Hệ thống chưa sẵn sàng." }, { status: 503 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  if (limited(ip)) {
    return NextResponse.json({ error: "Bạn thử quá nhiều lần. Vui lòng đợi vài phút rồi thử lại." }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const phone = normalizePhone(typeof body?.phone === "string" ? body.phone : "");
  if (!phone) {
    return NextResponse.json({ error: "Số điện thoại không hợp lệ." }, { status: 400 });
  }

  const { data, error } = await serverSupabase()
    .from("customers")
    .select("qr_token")
    .eq("phone_normalized", phone)
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[POST /api/lookup]", error.message);
    return NextResponse.json({ error: "Không thể tra cứu lúc này. Vui lòng thử lại." }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Không tìm thấy đăng ký với số điện thoại này." }, { status: 404 });
  }
  return NextResponse.json({ token: data.qr_token });
}
