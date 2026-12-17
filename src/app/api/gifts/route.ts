import { NextResponse } from 'next/server';
import { configured, serverSupabase } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET(){if(!configured())return NextResponse.json({gifts:[],setupRequired:true});const {data,error}=await serverSupabase().from('gifts').select('id,name,description,stock').eq('active',true).order('sort_order');if(error)return NextResponse.json({error:'Không tải được danh sách quà.'},{status:500});return NextResponse.json({gifts:(data??[]).map(g=>({id:g.id,name:g.name,description:g.description,remaining:g.stock}))});}
