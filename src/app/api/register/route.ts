import { randomInt } from "node:crypto";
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

  const showroomCode = typeof body?.showroom === "string" ? body.showroom.slice(0, 60) : "";

  if (name.length < 2 || name.length > 100 || !phone) {
    return NextResponse.json(
      { error: "Vui lòng kiểm tra họ tên và số điện thoại." },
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

  // Bắt buộc chọn một showroom đang bật.
  const { data: showroom, error: showroomError } = await serverSupabase()
    .from("showrooms")
    .select("id")
    .eq("code", showroomCode)
    .eq("active", true)
    .limit(1);
  if (showroomError) {
    console.error("[POST /api/register] showroom check:", showroomError.message);
    return NextResponse.json({ error: "Không thể kiểm tra showroom lúc này. Vui lòng thử lại." }, { status: 500 });
  }
  if (!showroom?.length) {
    return NextResponse.json({ error: "Vui lòng chọn showroom." }, { status: 400 });
  }

  // Quay quà và lưu đăng ký trong cùng một request: khách chỉ thấy kết quả sau khi
  // nó đã gắn với số điện thoại, nên không thể quay lại bằng trình duyệt khác.
  let gifts: { id: string; name: string; description: string }[] = [];
  let giftId = "";
  let data: string | null = null;
  let error: { message: string } | null = null;

  // Thử lại nếu món vừa quay trúng bị người khác lấy mất phần cuối cùng.
  for (let attempt = 0; attempt < 3; attempt++) {
    const available = await serverSupabase()
      .from("gifts")
      .select("id,name,description")
      .eq("active", true)
      .gt("stock", 0)
      .order("sort_order");
    if (available.error) {
      error = available.error;
      break;
    }
    gifts = available.data ?? [];
    if (gifts.length === 0) {
      return NextResponse.json(
        { error: "Tất cả phần quà hiện đã hết. Vui lòng liên hệ ban tổ chức." },
        { status: 409 },
      );
    }
    giftId = gifts[randomInt(gifts.length)].id;
    ({ data, error } = await serverSupabase().rpc("register_gift_customer", {
      p_name: name,
      p_phone: phone,
      p_gift_id: giftId,
      p_showroom_code: showroomCode,
    }));
    if (!error?.message.includes("GIFT_UNAVAILABLE")) break;
  }

  if (error) {
    const message = error.message.includes("PHONE_EXISTS")
      ? "Số điện thoại này đã đăng ký trước đó. Mỗi số điện thoại chỉ được nhận một phần quà."
      : error.message.includes("GIFT_UNAVAILABLE")
        ? "Phần quà vừa hết. Vui lòng bấm xác nhận lại."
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

  return NextResponse.json({ token: data, giftId, gifts });
}
