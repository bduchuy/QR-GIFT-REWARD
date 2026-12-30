"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Printer } from "lucide-react";
import { BrandSeal } from "@/components/Logo";
import { PageShell } from "@/components/PageShell";
import { ShowroomSelect } from "@/components/ShowroomSelect";
import { ShowroomTag } from "@/components/ShowroomTag";
import { HalftoneQR } from "@/components/HalftoneQR";
import { downloadQr } from "@/lib/downloadQr";
import { currentShowroomCode, fetchShowrooms, saveShowroomCode, type Showroom } from "@/lib/showroom";

export default function ProgramQR() {
  const [url, setUrl] = useState("");
  const [showrooms, setShowrooms] = useState<Showroom[]>([]);
  const [selectedCode, setSelectedCode] = useState("");
  const [showroom, setShowroom] = useState<Showroom | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onReady = useCallback((c: HTMLCanvasElement) => {
    canvasRef.current = c;
  }, []);

  useEffect(() => {
    const code = currentShowroomCode();
    void fetchShowrooms().then((list) => {
      setShowrooms(list);
      const selected = list.find((s) => s.code === code) ?? null;
      setSelectedCode(selected?.code ?? "");
      setShowroom(selected);
      setUrl(window.location.origin + "/register" + (selected ? "?cn=" + selected.code : ""));
    });
  }, []);

  function chooseShowroom(code: string) {
    const selected = showrooms.find((s) => s.code === code) ?? null;
    setSelectedCode(code);
    setShowroom(selected);
    setUrl(window.location.origin + "/register" + (selected ? "?cn=" + selected.code : ""));
    if (code) saveShowroomCode(code);
  }

  function download() {
    const canvas = canvasRef.current;
    if (canvas) downloadQr(canvas, showroom ?? { code: "dang-ky-nhan-qua", name: "Đăng ký nhận quà" });
  }

  return (
    <PageShell width="narrow" showroomPicker={false} back={{ href: "/", label: "Trang chủ" }}>
      <section className="surface reveal mt-5 p-6 text-center sm:p-9">
        <BrandSeal size={52} className="mx-auto" />
        <p className="eyebrow eyebrow-plain mt-4">QR Gift Reward</p>
        <h1 className="display mt-2 text-3xl sm:text-[2.35rem]">Mã QR đăng ký nhận quà</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted">
          Đặt mã QR tại quầy để khách quét và đăng ký nhận quà ngay trên điện thoại.
        </p>

        <div className="mt-5 flex items-center justify-center gap-2 print:hidden">
          <span className="text-[13px] font-semibold text-muted">Gắn với</span>
          <ShowroomSelect
            variant="pill"
            showrooms={showrooms}
            value={selectedCode}
            onChange={chooseShowroom}
            placeholder="Chọn showroom"
          />
        </div>

        <div className="mx-auto mt-5 inline-block max-w-full overflow-hidden rounded-[var(--radius-card)] border border-line bg-white p-2 shadow-[var(--shadow-card)]">
          {url ? (
            <HalftoneQR value={url} size={320} onReady={onReady} />
          ) : (
            <div className="h-[320px] w-[320px] max-w-full animate-pulse rounded-[calc(var(--radius-card)-8px)] bg-canvas" />
          )}
        </div>

        {showroom ? (
          <ShowroomTag name={showroom.name} label="Showroom" className="mt-5" />
        ) : url ? (
          <p className="alert alert-warning mt-5 text-left print:hidden">
            <span className="min-w-0 flex-1">
              Mã QR chưa gắn showroom. Chọn showroom ở trên để khách nhận quà đúng nơi.
            </span>
          </p>
        ) : null}

        <p className="mx-auto mt-4 max-w-full break-all text-[12px] leading-5 text-subtle">
          {url || "Đang tạo liên kết…"}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
          <button onClick={() => window.print()} disabled={!url} className="btn-primary">
            <Printer size={17} aria-hidden /> In mã QR
          </button>
          <button onClick={download} disabled={!url} className="btn-secondary">
            <Download size={17} aria-hidden /> Tải ảnh PNG
          </button>
        </div>
      </section>
      <style jsx global>{`
        @media print {
          html, body { background: #fff !important; background-image: none !important; }
          .surface { box-shadow: none !important; border-color: #e5ddd5 !important; }
          .print\\:hidden { display: none !important; }
        }
      `}</style>
    </PageShell>
  );
}
