"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BrowserQRCodeReader } from "@zxing/browser";
import {
  AlertCircle,
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  Clock3,
  Download,
  MapPin,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ColumnFilter } from "@/components/ColumnFilter";
import { CustomerEditDialog, type CustomerEdit } from "@/components/CustomerEditDialog";
import { Modal } from "@/components/Modal";
import { RowActions } from "@/components/RowActions";
import { browserSupabase } from "@/lib/supabase";
import { friendlyError } from "@/lib/errors";

type Customer = {
  id: string;
  name: string;
  phone: string;
  created_at: string;
  redeemed: boolean;
  redeemed_at: string | null;
  qr_token: string;
  personal_code: string;
  showroom_id: string | null;
  gifts: { name: string } | null;
  showrooms: { name: string } | null;
};

const NO_SHOWROOM = "Không rõ";
const showroomOf = (c: Customer) => c.showrooms?.name || NO_SHOWROOM;
const giftOf = (c: Customer) => c.gifts?.name || "—";
const filterOptions = (names: string[]) => [
  { value: "", label: "Tất cả" },
  ...[...new Set(names)].sort((a, b) => a.localeCompare(b, "vi")).map((n) => ({ value: n, label: n })),
];
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((word) => word[0])
    .join("")
    .toUpperCase() || "?";

export default function AdminPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [showroom, setShowroom] = useState("");
  const [gift, setGift] = useState("");
  const [status, setStatus] = useState("");
  const [order, setOrder] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [target, setTarget] = useState<Customer | null>(null);
  const [targetRestore, setTargetRestore] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipeText, setWipeText] = useState("");
  const [wipeRestore, setWipeRestore] = useState(false);
  const [wiping, setWiping] = useState(false);
  const [edit, setEdit] = useState<CustomerEdit | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const controls = useRef<{ stop: () => void } | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await browserSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        router.replace("/admin/login");
        return;
      }
      const r = await fetch("/api/admin/customers", { headers: { Authorization: "Bearer " + token } });
      const d = await r.json();
      if (!r.ok) {
        setError(d.error || "Không tải được dữ liệu.");
        return;
      }
      setCustomers(d.customers || []);
    } catch (e) {
      setError(friendlyError(e, "Không tải được dữ liệu."));
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
    return () => {
      controls.current?.stop();
    };
  }, [load]);

  async function redeem(value: string) {
    const clean = value.trim();
    if (!clean) return;
    setBusy(true);
    setError("");
    setNotice("");
    const { data } = await browserSupabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      router.replace("/admin/login");
      return;
    }
    const r = await fetch("/api/admin/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ token: clean }),
    });
    const d = await r.json();
    if (!r.ok) setError(d.error || "Không thể xác nhận.");
    else {
      setNotice("Đã xác nhận quà " + d.customer.gift_name + " cho " + d.customer.name + ".");
      setQr("");
      await load();
    }
    setBusy(false);
  }

  async function wipeAll() {
    setWiping(true);
    setError("");
    setNotice("");
    const { data } = await browserSupabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      router.replace("/admin/login");
      return;
    }
    const r = await fetch("/api/admin/customers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ confirm: wipeText.trim(), restoreStock: wipeRestore }),
    });
    const d = await r.json();
    if (!r.ok) setError(d.error || "Không thể xoá dữ liệu.");
    else {
      setNotice("Đã xoá " + d.deleted + " khách đăng ký.");
      setWipeOpen(false);
      setWipeText("");
      setWipeRestore(false);
      await load();
    }
    setWiping(false);
  }

  async function deleteOne() {
    if (!target) return;
    setDeleting(true);
    setError("");
    setNotice("");
    const { data } = await browserSupabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      router.replace("/admin/login");
      return;
    }
    const r = await fetch("/api/admin/customers", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ id: target.id, restoreStock: targetRestore }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) setError(d.error || "Không thể xoá khách này.");
    else {
      setNotice("Đã xoá khách " + target.name + ".");
      if (qr === target.personal_code) setQr("");
    }
    await load();
    setTarget(null);
    setDeleting(false);
  }

  async function exportExcel() {
    const XLSX = await import("xlsx");
    const rows = customers.map((c) => ({
      "Họ và tên": c.name,
      "Số điện thoại": c.phone,
      "Mã code": c.personal_code,
      "Phần quà": c.gifts?.name || "",
      Showroom: showroomOf(c),
      "Ngày đăng ký": new Date(c.created_at).toLocaleString("vi-VN"),
      "Trạng thái": c.redeemed ? "Đã nhận quà" : "Chưa nhận quà",
      "Ngày nhận": c.redeemed_at ? new Date(c.redeemed_at).toLocaleString("vi-VN") : "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Khach hang");
    XLSX.writeFile(wb, "QR-Gift-Reward-" + new Date().toISOString().slice(0, 10) + ".xlsx");
  }

  useEffect(() => {
    if (!scanning) return;
    let active = true;
    (async () => {
      try {
        const reader = new BrowserQRCodeReader();
        const devices = await BrowserQRCodeReader.listVideoInputDevices();
        const preferred = devices.find((d) => /back|rear|environment/i.test(d.label)) || devices[0];
        if (!preferred) throw new Error("Không tìm thấy camera.");
        const result = await reader.decodeFromVideoDevice(preferred.deviceId, video.current!, (res) => {
          if (res && active) {
            setQr(res.getText());
            setScanning(false);
          }
        });
        if (active) controls.current = result;
        else result.stop();
      } catch (e) {
        if (active) {
          setScanning(false);
          setError(e instanceof Error ? e.message : "Không thể mở camera.");
        }
      }
    })();
    return () => {
      active = false;
      controls.current?.stop();
      controls.current = null;
    };
  }, [scanning]);

  function toggleScanner() {
    if (scanning) {
      controls.current?.stop();
      controls.current = null;
      setScanning(false);
    } else {
      setError("");
      setScanning(true);
    }
  }

  const filtered = customers
    .filter(
      (c) =>
        (!showroom || showroomOf(c) === showroom) &&
        (!gift || giftOf(c) === gift) &&
        (!status || c.redeemed === (status === "redeemed")) &&
        (c.name + " " + c.phone + " " + c.personal_code + " " + (c.gifts?.name || ""))
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => (order === "newest" ? -1 : 1) * (Date.parse(a.created_at) - Date.parse(b.created_at)));

  const byShowroom = new Map<string, number>();
  for (const c of customers) byShowroom.set(showroomOf(c), (byShowroom.get(showroomOf(c)) || 0) + 1);
  const showroomStats = [...byShowroom].sort((a, b) => b[1] - a[1]);
  const redeemed = customers.filter((c) => c.redeemed).length;
  const hasFilters = Boolean(query || showroom || gift || status || order !== "newest");

  function clearFilters() {
    setQuery("");
    setShowroom("");
    setGift("");
    setStatus("");
    setOrder("newest");
  }

  const stats = [
    { label: "Tổng đăng ký", value: customers.length, icon: Users, tile: "icon-tile", valueClass: "text-ink" },
    { label: "Đã nhận quà", value: redeemed, icon: CheckCircle2, tile: "icon-tile icon-tile-accent", valueClass: "text-accent" },
    {
      label: "Chưa nhận quà",
      value: customers.length - redeemed,
      icon: Clock3,
      tile: "icon-tile icon-tile-warning",
      valueClass: "text-warning",
    },
  ];

  return (
    <AdminShell title="Tổng quan" subtitle="Theo dõi đăng ký, xác nhận quà và danh sách khách hàng.">
      <section className="surface mt-6 grid overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-line" aria-label="Tóm tắt số liệu">
        {stats.map(({ label, value, icon: Icon, tile, valueClass }) => (
          <div key={label} className="flex items-center gap-4 p-5">
            <span className={tile}>
              <Icon size={20} aria-hidden />
            </span>
            <div>
              <p className="text-[13px] font-medium text-muted">{label}</p>
              <p className={"text-[1.9rem] font-semibold leading-tight tracking-tight tabular-nums " + valueClass}>{value}</p>
            </div>
          </div>
        ))}
      </section>

      {(error || notice) && (
        <div className="mt-4 space-y-2" aria-live="polite">
          {error && (
            <p role="alert" className="alert alert-danger">
              <AlertCircle size={16} aria-hidden />
              <span className="min-w-0 flex-1">{error}</span>
            </p>
          )}
          {notice && (
            <p role="status" className="alert alert-success">
              <CheckCircle2 size={16} aria-hidden />
              <span className="min-w-0 flex-1">{notice}</span>
            </p>
          )}
        </div>
      )}

      <section className="surface mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="icon-tile">
              <Camera size={20} aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-bold">Xác nhận khách nhận quà</h2>
              <p className="mt-1 text-sm text-muted">Quét mã QR bằng camera hoặc nhập mã token / mã code cá nhân.</p>
            </div>
          </div>
          <button type="button" onClick={toggleScanner} className="btn-secondary">
            <Camera size={16} aria-hidden />
            {scanning ? "Tắt camera" : "Mở camera quét QR"}
          </button>
        </div>
        {scanning && (
          <div className="mt-4 overflow-hidden rounded-[var(--radius-control)] border border-line bg-black">
            <video ref={video} muted playsInline className="mx-auto max-h-72 w-full object-contain" />
          </div>
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            className="field flex-1"
            aria-label="Mã QR, token hoặc mã code cá nhân"
            value={qr}
            onChange={(e) => setQr(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && qr.trim() && !busy) void redeem(qr);
            }}
            placeholder="Nhập mã QR / token / mã code cá nhân…"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className="btn-primary sm:min-w-[12.5rem]" disabled={busy || !qr.trim()} onClick={() => void redeem(qr)}>
            {busy ? "Đang xác nhận..." : "Xác nhận nhận quà"}
          </button>
        </div>
        <p className="mt-3 text-[13px] text-muted">Mỗi mã chỉ xác nhận được một lần. Thao tác này không thể hoàn tác.</p>
      </section>

      {showroomStats.length > 0 && (
        <section className="surface mt-5 p-5 sm:p-6">
          <h2 className="text-lg font-bold">Đăng ký theo showroom</h2>
          <p className="mt-1 text-sm text-muted">Bấm vào một showroom để lọc danh sách bên dưới.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {showroomStats.map(([name, count]) => (
              <button
                key={name}
                type="button"
                aria-pressed={showroom === name}
                onClick={() => setShowroom(showroom === name ? "" : name)}
                className={
                  "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors " +
                  (showroom === name
                    ? "border-primary bg-primary-soft font-semibold text-primary"
                    : "border-line bg-surface text-ink hover:border-line-strong hover:bg-canvas")
                }
              >
                {name}
                <span className="rounded-full bg-canvas px-1.5 text-[12px] font-semibold tabular-nums text-muted">{count}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="surface mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
          <div>
            <h2 className="text-lg font-bold">Danh sách khách hàng</h2>
            <p className="mt-1 text-sm text-muted" aria-live="polite">
              {filtered.length} / {customers.length} khách
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void load()} className="btn-secondary btn-sm">
              <RefreshCw size={15} aria-hidden /> Làm mới
            </button>
            <button type="button" onClick={() => void exportExcel()} className="btn-primary btn-sm">
              <Download size={15} aria-hidden /> Xuất Excel
            </button>
            <button
              type="button"
              onClick={() => {
                setWipeText("");
                setWipeOpen(true);
              }}
              disabled={customers.length === 0}
              className="btn-danger btn-sm"
            >
              <Trash2 size={15} aria-hidden /> Xoá toàn bộ
            </button>
          </div>
        </div>

        <div className="border-b border-line p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17} aria-hidden />
            <input
              className="field field-icon-left field-icon-right"
              aria-label="Tìm khách hàng"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm theo tên, số điện thoại, mã code hoặc phần quà…"
              type="search"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Xoá từ khoá tìm kiếm"
                className="absolute right-2.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-canvas hover:text-ink"
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-5" aria-busy="true" aria-label="Đang tải dữ liệu">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-11 animate-pulse rounded-xl bg-canvas" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="icon-tile">
              <Users size={20} aria-hidden />
            </span>
            <p className="mt-4 font-semibold text-ink">
              {customers.length === 0 ? "Chưa có khách đăng ký" : "Không tìm thấy khách phù hợp"}
            </p>
            <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
              {customers.length === 0
                ? "Khách đăng ký qua mã QR tại showroom sẽ hiển thị tại đây."
                : "Thử từ khoá khác hoặc xoá bộ lọc để xem toàn bộ danh sách."}
            </p>
            {customers.length > 0 && hasFilters && (
              <button type="button" onClick={clearFilters} className="btn-secondary btn-sm mt-4">
                <X size={14} aria-hidden /> Xoá bộ lọc
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="border-b border-line bg-canvas/60 px-4 py-2 text-[12px] text-muted xl:hidden">
              Cuộn ngang để xem đầy đủ các cột.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left text-sm">
                <caption className="sr-only">Danh sách khách hàng đã đăng ký nhận quà</caption>
                <thead className="bg-canvas/70 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3">Khách hàng</th>
                    <th scope="col" className="px-5 py-3">Số điện thoại</th>
                    <th scope="col" className="px-5 py-3">Mã code</th>
                    <th scope="col" className="px-5 py-3">
                      <ColumnFilter label="Phần quà" options={filterOptions(customers.map(giftOf))} value={gift} onChange={setGift} />
                    </th>
                    <th scope="col" className="px-5 py-3">
                      <ColumnFilter label="Showroom" options={filterOptions(customers.map(showroomOf))} value={showroom} onChange={setShowroom} />
                    </th>
                    <th scope="col" className="px-5 py-3">
                      <ColumnFilter
                        label="Ngày đăng ký"
                        options={[
                          { value: "newest", label: "Gần nhất trước" },
                          { value: "oldest", label: "Cũ nhất trước" },
                        ]}
                        value={order}
                        onChange={setOrder}
                        active={order !== "newest"}
                      />
                    </th>
                    <th scope="col" className="px-5 py-3">
                      <ColumnFilter
                        label="Trạng thái"
                        options={[
                          { value: "", label: "Tất cả" },
                          { value: "redeemed", label: "Đã nhận" },
                          { value: "pending", label: "Chưa nhận" },
                        ]}
                        value={status}
                        onChange={setStatus}
                      />
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.id} className="border-t border-line transition-colors hover:bg-canvas/50">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-primary-soft text-[11px] font-bold text-primary" aria-hidden>
                            {initials(c.name)}
                          </span>
                          <span className="font-semibold text-ink">{c.name}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 tabular-nums">{c.phone}</td>
                      <td className="px-5 py-3.5">
                        <span className="select-all font-mono text-[12px] tracking-wider text-muted">{c.personal_code}</span>
                      </td>
                      <td className="px-5 py-3.5">{c.gifts?.name || "—"}</td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin size={14} className="shrink-0 text-subtle" aria-hidden />
                          {showroomOf(c)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-muted">{new Date(c.created_at).toLocaleDateString("vi-VN")}</td>
                      <td className="px-5 py-3.5">
                        <span className={"badge " + (c.redeemed ? "badge-success" : "badge-warning")}>
                          {c.redeemed ? "Đã nhận" : "Chưa nhận"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end">
                          <RowActions
                            label={"Thao tác với " + c.name}
                            actions={[
                              { label: "Sửa showroom", icon: MapPin, onSelect: () => setEdit({ type: "showroom", customer: c }) },
                              ...(c.redeemed
                                ? []
                                : [
                                    {
                                      label: "Đổi trạng thái",
                                      icon: ArrowLeftRight,
                                      onSelect: () => setEdit({ type: "status" as const, customer: c }),
                                    },
                                  ]),
                              {
                                label: "Xoá",
                                icon: Trash2,
                                danger: true,
                                onSelect: () => {
                                  setTarget(c);
                                  setTargetRestore(!c.redeemed);
                                },
                              },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="border-t border-line px-5 py-4 text-center text-xs text-subtle">
          Dữ liệu khách hàng chỉ hiển thị với tài khoản quản trị đã đăng nhập.
        </p>
      </section>

      {edit && (
        <CustomerEditDialog
          edit={edit}
          onClose={() => setEdit(null)}
          onSaved={async (message) => {
            setEdit(null);
            setError("");
            setNotice(message);
            await load();
          }}
        />
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => {
          if (!deleting) setTarget(null);
        }}
        titleId="delete-title"
        describedById="delete-desc"
        size="sm"
      >
        {target && (
          <>
            <div className="flex items-start gap-3">
              <span className="icon-tile icon-tile-danger">
                <Trash2 size={20} aria-hidden />
              </span>
              <h2 id="delete-title" className="pr-8 pt-1 text-lg font-bold">
                Xoá khách đăng ký?
              </h2>
            </div>
            <p id="delete-desc" className="mt-4 text-sm leading-6 text-muted">
              <b className="text-ink">{target.name}</b> · {target.phone}. Mã QR đã cấp sẽ mất hiệu lực và số điện thoại này có thể đăng ký lại.{" "}
              <b className="text-ink">Không thể hoàn tác.</b>
            </p>
            <label className="mt-5 flex items-center justify-between gap-4 rounded-[var(--radius-control)] border border-line bg-canvas/60 px-4 py-3 text-sm">
              <span>Hoàn lại 1 phần quà vào tồn kho</span>
              <span className="switch">
                <input type="checkbox" checked={targetRestore} onChange={(e) => setTargetRestore(e.target.checked)} />
                <span className="switch-track" />
              </span>
            </label>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={() => setTarget(null)} disabled={deleting} data-autofocus>
                Huỷ
              </button>
              <button type="button" className="btn-primary" onClick={() => void deleteOne()} disabled={deleting}>
                {deleting ? "Đang xoá..." : "Xoá khách"}
              </button>
            </div>
          </>
        )}
      </Modal>

      <Modal
        open={wipeOpen}
        onClose={() => {
          if (!wiping) setWipeOpen(false);
        }}
        titleId="wipe-title"
        describedById="wipe-desc"
        size="md"
      >
        <div className="flex items-start gap-3">
          <span className="icon-tile icon-tile-danger">
            <TriangleAlert size={20} aria-hidden />
          </span>
          <div className="pr-8">
            <h2 id="wipe-title" className="mt-1 text-lg font-bold">
              Cảnh báo: xoá toàn bộ dữ liệu
            </h2>
          </div>
        </div>
        <p id="wipe-desc" className="mt-4 text-sm leading-6 text-muted">
          Thao tác này sẽ xoá vĩnh viễn <b className="text-ink">{customers.length}</b> khách đăng ký, gồm họ tên, số điện thoại và mã QR. Khách sẽ không thể tra cứu hay dùng lại mã QR đã cấp.{" "}
          <b className="text-ink">Không thể hoàn tác.</b> Hãy bấm “Xuất Excel” để sao lưu trước.
        </p>
        <label className="mt-5 flex items-center justify-between gap-4 rounded-[var(--radius-control)] border border-line bg-canvas/60 px-4 py-3 text-sm">
          <span>Hoàn lại tồn kho quà đã đăng ký</span>
          <span className="switch">
            <input type="checkbox" checked={wipeRestore} onChange={(e) => setWipeRestore(e.target.checked)} />
            <span className="switch-track" />
          </span>
        </label>
        <label className="mt-5 block">
          <span className="field-label mb-2 block">
            Nhập <span className="text-danger">XOA TAT CA</span> để xác nhận
          </span>
          <input
            className="field font-mono"
            value={wipeText}
            onChange={(e) => setWipeText(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            data-autofocus
          />
        </label>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" onClick={() => setWipeOpen(false)} disabled={wiping}>
            Huỷ
          </button>
          <button type="button" className="btn-primary" onClick={() => void wipeAll()} disabled={wiping || wipeText.trim() !== "XOA TAT CA"}>
            {wiping ? "Đang xoá..." : "Xoá vĩnh viễn"}
          </button>
        </div>
      </Modal>
    </AdminShell>
  );
}
