"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Printer, Save } from "lucide-react";
import { Logo } from "@/components/Logo";
import { HalftoneQR } from "@/components/HalftoneQR";
import { browserSupabase } from "@/lib/supabase";

type Row = { id: string; code: string; name: string; active: boolean };

/** Ảnh PNG gồm mã QR và tên showroom bên dưới, để không phát nhầm mã. */
function downloadQr(qr: HTMLCanvasElement, row: Row) {
  const label = Math.round(qr.width * 0.12);
  const out = document.createElement("canvas");
  out.width = qr.width;
  out.height = qr.height + label;
  const ctx = out.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(qr, 0, 0);
  ctx.fillStyle = "#1c0c0e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.round(label * 0.45)}px sans-serif`;
  ctx.fillText(row.name, out.width / 2, qr.height + label / 2, out.width * 0.94);
  out.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "qr-" + row.code + ".png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
}

function ShowroomCard({ row, busy, onSave }: {
  row: Row; busy: boolean; onSave: (change: { name?: string; active?: boolean }) => void;
}) {
  const [name, setName] = useState(row.name);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const onReady = useCallback((c: HTMLCanvasElement) => { canvas.current = c; }, []);
  const url = window.location.origin + "/register?cn=" + row.code;

  return (
    <article className={"surface break-inside-avoid p-5 text-center" + (row.active ? "" : " opacity-60 print:hidden")}>
      <p className="hidden text-lg font-bold print:block">{row.name}</p>
      <div className="flex gap-2 print:hidden">
        <input className="field" aria-label="Tên showroom" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary !px-3" aria-label={"Lưu tên " + row.name}
          disabled={busy || name.trim() === row.name || name.trim().length < 2} onClick={() => onSave({ name })}>
          <Save size={16} />
        </button>
      </div>
      <div className="mx-auto mt-4 w-fit overflow-hidden rounded-2xl border border-line">
        <HalftoneQR value={url} size={240} onReady={onReady} />
      </div>
      <p className="mt-2 break-all text-xs text-subtle">{url}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 print:hidden">
        <button className="btn-secondary !py-2" onClick={() => canvas.current && downloadQr(canvas.current, row)}>
          <Download size={15} /> Tải QR
        </button>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={row.active} disabled={busy} onChange={(e) => onSave({ active: e.target.checked })} />
          Đang bật
        </label>
      </div>
    </article>
  );
}

export default function AdminShowroomsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const call = useCallback(async (method: string, body?: unknown) => {
    const { data } = await browserSupabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) { router.replace("/admin/login"); throw new Error("Phiên đăng nhập đã hết hạn."); }
    const response = await fetch("/api/admin/showrooms", {
      method,
      headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || "Có lỗi xảy ra.");
    return json;
  }, [router]);

  const load = useCallback(async () => {
    try {
      setRows((await call("GET")).showrooms ?? []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => { void load(); }, [load]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try { await action(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Có lỗi xảy ra."); }
    finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen px-4 py-7 sm:px-7">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <Logo className="h-9 w-auto" />
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Showroom và mã QR</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="btn-primary"><Printer size={16} /> In tất cả mã QR</button>
            <Link href="/admin" className="btn-secondary"><ArrowLeft size={16} /> Bảng điều khiển</Link>
          </div>
        </header>

        {error && <p role="alert" className="alert alert-danger mt-5 print:hidden">{error}</p>}

        <form className="surface mt-5 flex flex-col gap-3 p-5 sm:flex-row print:hidden"
          onSubmit={(e) => { e.preventDefault(); void run(async () => { await call("POST", { name: newName }); setNewName(""); }); }}>
          <input className="field flex-1" placeholder="Tên showroom mới" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button className="btn-primary" disabled={busy || newName.trim().length < 2}><Plus size={16} /> Thêm</button>
        </form>

        {loading ? (
          <p className="p-8 text-center text-sm text-muted">Đang tải dữ liệu...</p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
            {rows.map((row) => (
              <ShowroomCard key={row.id} row={row} busy={busy}
                onSave={(change) => void run(() => call("PATCH", { id: row.id, ...change }))} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
