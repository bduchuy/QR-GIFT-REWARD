import { NextRequest, NextResponse } from "next/server";
import { configured, serverSupabase } from "@/lib/supabase";

/** Chuẩn hoá số Việt Nam về dạng 0xxxxxxxxx trước khi lưu/kiểm tra. */
function normalizeVietnamPhone(raw: string): string | null {
  let phone = raw.replace(/[\s.-]/g, "");
  if (phone.startsWith("+84")) phone = "0" + phone.slice(3);
  return /^0[0-9]{9,10}$/.test(phone) ? phone : null;
}

export async function POST(req: NextRequest) {
  if (!configured()) {
    return NextResponse.json(
      { error: "Hệ thống chưa được cấu hình Supabase." },
      { status: 503 },
    );
  }

  const body = await req.json().catch(() => null);
  const name =
    typeof body?.name === "string"
      ? body.name.trim().replace(/\s+/g, " ")
      : "";
  const phone =
    typeof body?.phone === "string"
      ? normalizeVietnamPhone(body.phone)
      : null;
  const giftId = typeof body?.giftId === "string" ? body.giftId : "";
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(giftId);

  if (name.length < 2 || name.length > 100 || !phone || !isUuid) {
    return NextResponse.json(
      { error: "Vui lòng kiểm tra họ tên, số điện thoại và phần quà." },
      { status: 400 },
    );
  }

  // Kiểm tra trên khóa chuẩn hóa đã được migration tạo ở PostgreSQL.
  const { data: existingCustomers, error: lookupError } = await serverSupabase()
    .from("customers")
    .select("id")
    .eq("phone_normalized", phone)
    .limit(1);

  if (lookupError) {
    console.error("[POST /api/register] phone check:", lookupError.message);
    return NextResponse.json(
      { error: "Không thể kiểm tra số điện thoại lúc này. Vui lòng thử lại." },
      { status: 500 },
    );
  }

  if (existingCustomers && existingCustomers.length > 0) {
    return NextResponse.json(
      { error: "Số điện thoại này đã đăng ký trước đó. Mỗi số điện thoại chỉ được nhận một phần quà." },
      { status: 409 },
    );
  }

  const { data, error } = await serverSupabase().rpc("register_gift_customer", {
    p_name: name,
    p_phone: phone,
    p_gift_id: giftId,
  });

  if (error) {
    const message = error.message.includes("PHONE_EXISTS")
      ? "Số điện thoại này đã đăng ký trước đó. Mỗi số điện thoại chỉ được nhận một phần quà."
      : error.message.includes("GIFT_UNAVAILABLE")
        ? "Phần quà đã hết. Vui lòng chọn quà khác."
        : error.message.includes("PHONE_INVALID")
          ? "Số điện thoại không hợp lệ. Vui lòng kiểm tra lại."
          : "Đăng ký chưa thành công, vui lòng thử lại.";
    const status = error.message.includes("PHONE_EXISTS") || error.message.includes("GIFT_UNAVAILABLE")
      ? 409
      : error.message.includes("PHONE_INVALID")
        ? 400
        : 500;
    if (status === 500) console.error("[POST /api/register] registration failed:", error.message);
    return NextResponse.json({ error: message }, { status });
  }

  return NextResponse.json({ token: data });
}
