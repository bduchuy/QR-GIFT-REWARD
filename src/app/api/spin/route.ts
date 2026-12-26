import { randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { configured, serverSupabase } from "@/lib/supabase";
import { createSpinToken, readSpinToken, SPIN_COOKIE, SPIN_MAX_AGE } from "@/lib/spin";

export const dynamic = "force-dynamic";

const notConfigured = () =>
  NextResponse.json({ error: "Hệ thống chưa được kết nối Supabase. Vui lòng liên hệ ban tổ chức." }, { status: 503 });

/** Các phần quà đang bật và còn hàng, tức là các ô trên vòng quay. */
async function availableGifts() {
  const { data, error } = await serverSupabase()
    .from("gifts")
    .select("id,name,description")
    .eq("active", true)
    .gt("stock", 0)
    .order("sort_order");
  if (error) throw new Error(error.message);
  return data ?? [];
}

const failed = (error: unknown) => {
  console.error("[/api/spin]", error);
  return NextResponse.json({ error: "Không thể tải vòng quay. Vui lòng thử lại." }, { status: 500 });
};

/** Danh sách ô quà, kèm kết quả đã quay trước đó (nếu có). */
export async function GET(req: NextRequest) {
  if (!configured()) return notConfigured();
  try {
    const gifts = await availableGifts();
    const spun = readSpinToken(req.cookies.get(SPIN_COOKIE)?.value);
    const giftId = gifts.some((gift) => gift.id === spun) ? spun : null;
    return NextResponse.json({ gifts, giftId });
  } catch (error) {
    return failed(error);
  }
}

/** Quay: chọn ngẫu nhiên một phần quà. Đã quay rồi thì trả lại đúng kết quả cũ. */
export async function POST(req: NextRequest) {
  if (!configured()) return notConfigured();
  try {
    const gifts = await availableGifts();
    if (gifts.length === 0) {
      return NextResponse.json({ error: "Tất cả phần quà hiện đã hết. Vui lòng liên hệ ban tổ chức." }, { status: 409 });
    }
    const spun = readSpinToken(req.cookies.get(SPIN_COOKIE)?.value);
    const previous = gifts.find((gift) => gift.id === spun);
    if (previous) return NextResponse.json({ gifts, giftId: previous.id });

    const giftId: string = gifts[randomInt(gifts.length)].id;
    const response = NextResponse.json({ gifts, giftId });
    response.cookies.set(SPIN_COOKIE, createSpinToken(giftId), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api",
      maxAge: SPIN_MAX_AGE,
    });
    return response;
  } catch (error) {
    return failed(error);
  }
}
