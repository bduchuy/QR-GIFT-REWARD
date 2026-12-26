"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, MapPin, Printer } from "lucide-react";
import { HalftoneQR } from "@/components/HalftoneQR";
import { Logo } from "@/components/Logo";
import { downloadQr } from "@/lib/downloadQr";
import { currentShowroomCode, fetchShowrooms, type Showroom } from "@/lib/showroom";

export default function ProgramQR() {
  const [url, setUrl] = useState("");
  const [showroom, setShowroom] = useState<Showroom | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onReady = useCallback((c: HTMLCanvasElement) => { canvasRef.current = c; }, []);

  // Showroom lấy từ lựa chọn ở trang chủ; trang này chỉ hiển thị, không cho đổi.
  useEffect(() => {
    const code = currentShowroomCode();
    void fetchShowrooms().then((list) => {
      const selected = list.find((s) => s.code === code) ?? null;
      setShowroom(selected);
      setUrl(window.location.origin + "/register" + (selected ? "?cn=" + selected.code : ""));
    });
  }, []);

  function download() {
    const canvas = canvasRef.current;
    if (canvas) downloadQr(canvas, showroom ?? { code: "dang-ky-nhan-qua", name: "Đăng ký nhận quà" });
  }

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-lg">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted print:hidden">
          <ArrowLeft size={16} /> Trang chủ
        </Link>
        <section className="surface mt-6 p-8 text-center">
          <Logo className="mx-auto h-11 w-auto" />
          <p className="mt-5 eyebrow">QR Gift Reward</p>
          <h1 className="mt-2 text-2xl font-bold">Mã QR đăng ký nhận quà</h1>
          <div className="my-7 inline-block max-w-full overflow-hidden rounded-2xl border border-line">
            {url && <HalftoneQR value={url} size={340} onReady={onReady} />}
          </div>
          {showroom ? (
            <p className="-mt-2 mb-4 flex items-center justify-center gap-2 text-xl font-bold text-primary">
              <MapPin size={20} className="shrink-0" /> {showroom.name}
            </p>
          ) : url ? (
            <p className="alert alert-warning mb-4 print:hidden">
              Chưa chọn showroom. <Link href="/" className="font-semibold underline">Chọn ở trang chủ</Link> để mã QR gắn đúng showroom.
            </p>
          ) : null}
          <p className="break-all text-xs text-subtle">{url}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
            <button onClick={() => window.print()} disabled={!url} className="btn-primary"><Printer size={17} /> In mã QR</button>
            <button onClick={download} disabled={!url} className="btn-secondary"><Download size={17} /> Tải ảnh PNG</button>
          </div>
        </section>
      </div>
      <style jsx global>{`@media print{body{background:white}.surface{box-shadow:none;border:0}.print\\:hidden{display:none!important}}`}</style>
    </main>
  );
}
