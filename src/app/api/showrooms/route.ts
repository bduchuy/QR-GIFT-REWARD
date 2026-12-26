import { NextResponse } from "next/server";
import { configured, serverSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!configured()) return NextResponse.json({ showrooms: [] }, { status: 503 });
  const { data, error } = await serverSupabase()
    .from("showrooms")
    .select("code,name")
    .eq("active", true)
    .order("sort_order")
    .order("name");
  if (error) {
    console.error("[GET /api/showrooms]", error.message);
    return NextResponse.json({ showrooms: [] }, { status: 500 });
  }
  return NextResponse.json({ showrooms: data ?? [] });
}
