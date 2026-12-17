"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {QRCodeSVG} from "qrcode.react";
import {ArrowLeft,Printer} from "lucide-react";
import { Logo } from "@/components/Logo";
export default function ProgramQR(){const [url,setUrl]=useState("");useEffect(()=>setUrl(window.location.origin+"/register"),[]);return <main className="min-h-screen px-4 py-8"><div className="mx-auto max-w-lg"><Link href="/" className="inline-flex items-center gap-2 text-sm text-muted"><ArrowLeft size={16}/> Trang chủ</Link><section className="surface mt-6 p-8 text-center"><Logo className="mx-auto h-11 w-auto"/><p className="mt-5 eyebrow">QR Gift Reward</p><h1 className="mt-2 text-2xl font-bold">Mã QR đăng ký nhận quà</h1><p className="mt-2 text-sm text-muted">Quét mã để mở biểu mẫu đăng ký chương trình.</p><div className="my-7 inline-block rounded-2xl border border-line p-4"><QRCodeSVG value={url||"https://example.com/register"} size={250} level="H" includeMargin/></div><p className="break-all text-xs text-subtle">{url}</p><button onClick={()=>window.print()} className="btn-primary mt-6 inline-flex items-center gap-2 print:hidden"><Printer size={17}/> In mã QR</button></section></div><style jsx global>{`@media print{body{background:white}.surface{box-shadow:none;border:0}.print\\:hidden{display:none!important}}`}</style></main>}
