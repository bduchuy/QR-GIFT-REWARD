import {NextRequest,NextResponse} from "next/server";
import {serverSupabase} from "@/lib/supabase";
import {requireAdmin} from "@/lib/adminAuth";
export async function GET(req:NextRequest){const denied=await requireAdmin(req);if(denied)return denied;const {data,error}=await serverSupabase().from("customers").select("id,name,phone,created_at,redeemed,redeemed_at,qr_token,personal_code,showroom_id,gifts(name),showrooms(name)").order("created_at",{ascending:false});if(error)return NextResponse.json({error:"Không tải được dữ liệu."},{status:500});return NextResponse.json({customers:data});}


/** Sửa một khách: { id, showroomId } đổi showroom, hoặc { id, redeemed } đổi trạng thái nhận quà. */
export async function PATCH(req:NextRequest){
 const denied=await requireAdmin(req);if(denied)return denied;
 const body=await req.json().catch(()=>null);
 const uuid=/^[0-9a-f-]{36}$/i;
 if(typeof body?.id!=="string"||!uuid.test(body.id))return NextResponse.json({error:"Mã khách không hợp lệ."},{status:400});
 const fields:{showroom_id?:string;redeemed?:boolean;redeemed_at?:string|null}={};
 if(typeof body.showroomId==="string"){
  if(!uuid.test(body.showroomId))return NextResponse.json({error:"Showroom không hợp lệ."},{status:400});
  fields.showroom_id=body.showroomId;
 }else if(typeof body.redeemed==="boolean"){
  fields.redeemed=body.redeemed;fields.redeemed_at=body.redeemed?new Date().toISOString():null;
 }else return NextResponse.json({error:"Không có thay đổi."},{status:400});
 let query=serverSupabase().from("customers").update(fields).eq("id",body.id);
 // Chỉ đổi khi trạng thái hiện tại còn khác, để không ghi đè ngày nhận đã có.
 if(fields.redeemed!==undefined)query=query.eq("redeemed",!fields.redeemed);
 const {data,error}=await query.select("id");
 if(error){console.error("[PATCH /api/admin/customers]",error.message);return NextResponse.json({error:"Không thể cập nhật khách này."},{status:500});}
 if(!data?.length)return NextResponse.json({error:"Dữ liệu đã thay đổi. Vui lòng bấm Làm mới rồi thử lại."},{status:409});
 return NextResponse.json({ok:true});
}

/** Xoá một khách ({ id, restoreStock? }) hoặc toàn bộ khách đăng ký. Body: { confirm: "XOA TAT CA", restoreStock?: boolean } */
export async function DELETE(req:NextRequest){
 const denied=await requireAdmin(req);if(denied)return denied;
 const body=await req.json().catch(()=>null);
 if(typeof body?.id==="string"){
  if(!/^[0-9a-f-]{36}$/i.test(body.id))return NextResponse.json({error:"Mã khách không hợp lệ."},{status:400});
  const db=serverSupabase();
  const {data:removed,error}=await db.from("customers").delete().eq("id",body.id).select("gift_id");
  if(error){console.error("[DELETE /api/admin/customers]",error.message);return NextResponse.json({error:"Không thể xoá khách này."},{status:500});}
  if(!removed?.length)return NextResponse.json({error:"Khách này không còn tồn tại."},{status:404});
  if(body.restoreStock===true){const {data:g}=await db.from("gifts").select("stock").eq("id",removed[0].gift_id).maybeSingle();if(g)await db.from("gifts").update({stock:g.stock+1}).eq("id",removed[0].gift_id);}
  return NextResponse.json({deleted:1});
 }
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
