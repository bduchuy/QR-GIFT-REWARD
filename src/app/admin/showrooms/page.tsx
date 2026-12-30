"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Download, MapPin, Plus, Printer, RefreshCw, Save } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { HalftoneQR } from "@/components/HalftoneQR";
import { downloadQr } from "@/lib/downloadQr";
import { browserSupabase } from "@/lib/supabase";
import { friendlyError } from "@/lib/errors";

type Row = { id: string; code: string; name: string; active: boolean };

function ShowroomCard({
  row,
  busy,
  onSave,
}: {
  row: Row;
  busy: boolean;
  onSave: (change: { name?: string; active?: boolean }) => void;
}) {
  const [name, setName] = useState(row.name);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const onReady = useCallback((c: HTMLCanvasElement) => {
    canvas.current = c;
  }, []);
  const url = window.location.origin + "/register?cn=" + row.code;

  return (
    <article className={"surface flex flex-col break-inside-avoid overflow-hidden" + (row.active ? "" : " opacity-60 print:opacity-100")}>
      <div className="p-4 print:hidden">
        <label className="block">
          <span className="sr-only">Tên showroom {row.name}</span>
          <div className="flex gap-2">
            <input
              className="field field-sm font-semibold"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-label={"Tên showroom " + row.name}
            />
            <button
              type="button"
              className="btn-primary btn-sm btn-input-sm px-3"
              aria-label={"Lưu tên " + row.name}
              title="Lưu tên"
              disabled={busy || name.trim() === row.name || name.trim().length < 2}
              onClick={() => onSave({ name })}
            >
              <Save size={15} aria-hidden />
            </button>
          </div>
        </label>
        <div className="mt-2 flex items-center justify-between gap-3 rounded-[var(--radius-control)] border border-line bg-canvas/60 px-3 py-2">
          <span className={"badge " + (row.active ? "badge-success" : "badge-neutral")}>
            {row.active ? "Đang bật" : "Đã tắt"}
          </span>
          <label className="inline-flex items-center gap-2">
            <span className="sr-only">Bật hoạt động showroom {row.name}</span>
            <span className="switch">
              <input
                type="checkbox"
                aria-label={"Bật hoạt động showroom " + row.name}
                checked={row.active}
                disabled={busy}
                onChange={(e) => onSave({ active: e.target.checked })}
              />
              <span className="switch-track" />
            </span>
          </label>
        </div>
      </div>

      <p className="hidden px-4 pt-4 text-center text-lg font-bold print:block">{row.name}</p>

      <div className="flex flex-1 flex-col items-center px-4 pb-4 pt-4 print:px-2">
        <div className="w-fit max-w-full overflow-hidden rounded-[var(--radius-control)] border border-line bg-white">
          <HalftoneQR value={url} size={228} onReady={onReady} />
        </div>
        <p className="mt-3 w-full break-all text-center font-mono text-[11px] leading-5 text-subtle print:hidden">{url}</p>
      </div>

      <div className="border-t border-line p-3 print:hidden">
        <button
          type="button"
          className="btn-secondary btn-sm w-full"
          onClick={() => canvas.current && downloadQr(canvas.current, row)}
        >
          <Download size={15} aria-hidden /> Tải ảnh QR
        </button>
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

  const call = useCallback(
    async (method: string, body?: unknown) => {
      const { data } = await browserSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        router.replace("/admin/login");
        throw new Error("Phiên đăng nhập đã hết hạn.");
      }
      const response = await fetch("/api/admin/showrooms", {
        method,
        headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Có lỗi xảy ra.");
      return json;
    },
    [router],
  );

  const load = useCallback(async () => {
    try {
      setRows((await call("GET")).showrooms ?? []);
      setError("");
    } catch (e) {
      setError(friendlyError(e, "Không tải được dữ liệu."));
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await load();
    } catch (e) {
      setError(friendlyError(e, "Có lỗi xảy ra."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell
      title="Showroom & mã QR"
      subtitle="Quản lý điểm nhận quà và in mã QR đăng ký cho từng showroom."
      actions={
        <>
          <button type="button" onClick={() => void load()} className="btn-secondary print:hidden">
            <RefreshCw size={15} aria-hidden /> Làm mới
          </button>
          <button type="button" onClick={() => window.print()} className="btn-primary print:hidden">
            <Printer size={16} aria-hidden /> In tất cả mã QR
          </button>
        </>
      }
    >
      {error && (
        <p role="alert" className="alert alert-danger mt-5 print:hidden">
          <AlertCircle size={16} aria-hidden />
          <span className="min-w-0 flex-1">{error}</span>
        </p>
      )}

      <form
        className="surface mt-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center print:hidden"
        onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await call("POST", { name: newName });
            setNewName("");
          });
        }}
      >
        <label className="flex-1">
          <span className="sr-only">Tên showroom mới</span>
          <input
            className="field"
            placeholder="Tên showroom mới"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
        </label>
        <button className="btn-primary btn-input" disabled={busy || newName.trim().length < 2}>
          <Plus size={16} aria-hidden /> Thêm showroom
        </button>
      </form>

      {loading ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Đang tải dữ liệu">
          {[0, 1, 2].map((i) => (
            <div key={i} className="surface h-80 animate-pulse bg-canvas/60" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="surface mt-5 flex flex-col items-center px-6 py-12 text-center print:hidden">
          <span className="icon-tile">
            <MapPin size={20} aria-hidden />
          </span>
          <p className="mt-4 font-semibold text-ink">Chưa có showroom nào</p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
            Thêm showroom ở phía trên để tạo mã QR đăng ký riêng cho từng điểm nhận quà.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2">
          {rows.map((row) => (
            <ShowroomCard
              key={row.id}
              row={row}
              busy={busy}
              onSave={(change) => void run(() => call("PATCH", { id: row.id, ...change }))}
            />
          ))}
        </div>
      )}

      <p className="mt-5 text-center text-[13px] text-muted print:hidden">
        Mã QR in ra sẽ dẫn khách tới trang đăng ký và gắn sẵn showroom tương ứng.
      </p>

      <style jsx global>{`
        @media print {
          html, body { background: #fff !important; background-image: none !important; }
          main { padding: 0 !important; max-width: none !important; }
          .surface { box-shadow: none !important; }
        }
      `}</style>
    </AdminShell>
  );
}
