import { NextResponse } from "next/server";
import { configured, serverSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!configured()) {
    return NextResponse.json(
      { gifts: [], setupRequired: true, error: "Hệ thống chưa được cấu hình Supabase." },
      { status: 503 },
    );
  }

  try {
    const { data, error } = await serverSupabase()
      .from("gifts")
      .select("id,name,description,stock")
      .eq("active", true)
      .order("sort_order");

    if (error) {
      console.error("[GET /api/gifts] Supabase query failed:", error.message);
      return NextResponse.json(
        { gifts: [], error: "Không thể tải danh sách quà. Vui lòng kiểm tra cấu hình cơ sở dữ liệu Supabase." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      gifts: (data ?? []).map((gift) => ({
        id: gift.id,
        name: gift.name,
        description: gift.description,
        remaining: gift.stock,
      })),
    });
  } catch (error) {
    console.error("[GET /api/gifts] Unexpected error:", error);
    return NextResponse.json(
      { gifts: [], error: "Máy chủ chưa thể tải danh sách quà. Vui lòng thử lại sau." },
      { status: 500 },
    );
  }
}
