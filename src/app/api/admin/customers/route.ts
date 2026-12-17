import {NextRequest,NextResponse} from "next/server";
import {serverSupabase,configured} from "@/lib/supabase";
import {requireAdmin} from "@/lib/adminAuth";
async function authorized(req:NextRequest){const h=req.headers.get("authorization")||"";const token=h.startsWith("Bearer ")?h.slice(7):"";if(!token||!configured())return false;const {data,error}=await serverSupabase().auth.getUser(token);const allowed=(process.env.ADMIN_EMAILS||'').split(',').map(v=>v.trim().toLowerCase()).filter(Boolean);return !error&&!!data.user?.email&&allowed.includes(data.user.email.toLowerCase());}
export async function GET(req:NextRequest){if(!await authorized(req))return NextResponse.json({error:"Bạn chưa được cấp quyền."},{status:401});const {data,error}=await serverSupabase().from("customers").select("id,name,phone,created_at,redeemed,redeemed_at,qr_token,personal_code,gifts(name)").order("created_at",{ascending:false});if(error)return NextResponse.json({error:"Không tải được dữ liệu."},{status:500});return NextResponse.json({customers:data});}


/** Xoá toàn bộ khách đăng ký. Body: { confirm: "XOA TAT CA", restoreStock?: boolean } */
export async function DELETE(req:NextRequest){
 const denied=await requireAdmin(req);if(denied)return denied;
 const body=await req.json().catch(()=>null);
 if(body?.confirm!=="XOA TAT CA")return NextResponse.json({error:"Thiếu xác nhận xoá."},{status:400});
 const supabase=serverSupabase();
 const {data:rows,error:readError}=await supabase.from("customers").select("gift_id");
 if(readError)return NextResponse.json({error:"Không đọc được dữ liệu."},{status:500});
 const total=rows?.length??0;
 if(total===0)return NextResponse.json({deleted:0});
 const {error}=await supabase.from("customers").delete().not("id","is",null);
 if(error){console.error("[DELETE /api/admin/customers]",error.message);return NextResponse.json({error:"Không thể xoá dữ liệu."},{status:500});}
 if(body.restoreStock===true){
  const counts=new Map<string,number>();for(const r of rows!)counts.set(r.gift_id,(counts.get(r.gift_id)||0)+1);
  for(const [id,n] of counts){const {data:g}=await supabase.from("gifts").select("stock").eq("id",id).maybeSingle();if(g)await supabase.from("gifts").update({stock:g.stock+n}).eq("id",id);}
 }
 return NextResponse.json({deleted:total});
}
