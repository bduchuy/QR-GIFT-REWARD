"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Gift, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { Modal } from "@/components/Modal";
import { browserSupabase } from "@/lib/supabase";
import { friendlyError } from "@/lib/errors";

type GiftRow = {
  id: string;
  name: string;
  description: string;
  stock: number;
  active: boolean;
  sort_order: number;
  registered: number;
  redeemed: number;
};
type Draft = { name: string; description: string; stock: string; sort_order: string; active: boolean };

const toDraft = (g: GiftRow): Draft => ({
  name: g.name,
  description: g.description,
  stock: String(g.stock),
  sort_order: String(g.sort_order),
  active: g.active,
});
const emptyDraft: Draft = { name: "", description: "", stock: "0", sort_order: "0", active: true };

export default function AdminGiftsPage() {
  const router = useRouter();
  const [gifts, setGifts] = useState<GiftRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [newGift, setNewGift] = useState<Draft>(emptyDraft);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [target, setTarget] = useState<GiftRow | null>(null);

  const call = useCallback(
    async (method: string, path = "", body?: unknown) => {
      const { data } = await browserSupabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) {
        router.replace("/admin/login");
        throw new Error("Phiên đăng nhập đã hết hạn.");
      }
      const response = await fetch("/api/admin/gifts" + path, {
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
    setLoading(true);
    try {
      const json = await call("GET");
      const list: GiftRow[] = json.gifts ?? [];
      setGifts(list);
      setDrafts(Object.fromEntries(list.map((g) => [g.id, toDraft(g)])));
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

  const payload = (d: Draft) => ({
    name: d.name,
    description: d.description,
    stock: Number(d.stock),
    sort_order: Number(d.sort_order),
    active: d.active,
  });

  async function run(id: string, action: () => Promise<void>, success: string) {
    setBusyId(id);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      await load();
    } catch (e) {
      setError(friendlyError(e, "Có lỗi xảy ra."));
    } finally {
      setBusyId("");
    }
  }

  const save = (g: GiftRow) =>
    run(g.id, () => call("PATCH", "", { id: g.id, ...payload(drafts[g.id]) }), 'Đã lưu "' + drafts[g.id].name + '".');

  async function confirmRemove() {
    if (!target) return;
    const g = target;
    setTarget(null);
    await run(g.id, () => call("DELETE", "?id=" + encodeURIComponent(g.id)), 'Đã xoá "' + g.name + '".');
  }

  const create = () =>
    run(
      "new",
      async () => {
        await call("POST", "", payload(newGift));
        setNewGift(emptyDraft);
      },
      "Đã thêm quà mới.",
    );

  const patchDraft = (id: string, change: Partial<Draft>) =>
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...change } }));
  const dirty = (g: GiftRow) => JSON.stringify(drafts[g.id]) !== JSON.stringify(toDraft(g));

  return (
    <AdminShell
      title="Quà tặng"
      subtitle="Thêm, sửa và kiểm soát tồn kho các phần quà trong vòng quay."
      actions={
        <button type="button" onClick={() => void load()} className="btn-secondary">
          <RefreshCw size={15} aria-hidden /> Làm mới
        </button>
      }
    >
      {(error || notice) && (
        <div className="mt-5 space-y-2" aria-live="polite">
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
        <div className="flex items-start gap-3">
          <span className="icon-tile">
            <Plus size={20} aria-hidden />
          </span>
          <div>
            <h2 className="text-lg font-bold">Thêm quà mới</h2>
            <p className="mt-1 text-sm text-muted">Quà mới sẽ xuất hiện trên vòng quay nếu đang bật và còn tồn kho.</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-[1.2fr_1.6fr_7rem_6rem_auto] md:items-end">
          <label className="block">
            <span className="field-label mb-1.5 block">Tên quà</span>
            <input
              className="field"
              placeholder="Ví dụ: Yến chưng 15g"
              value={newGift.name}
              onChange={(e) => setNewGift({ ...newGift, name: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label mb-1.5 block">Mô tả</span>
            <input
              className="field"
              placeholder="Mô tả ngắn cho khách"
              value={newGift.description}
              onChange={(e) => setNewGift({ ...newGift, description: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label mb-1.5 block">Tồn kho</span>
            <input
              className="field"
              type="number"
              min={0}
              value={newGift.stock}
              onChange={(e) => setNewGift({ ...newGift, stock: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label mb-1.5 block">Thứ tự</span>
            <input
              className="field"
              type="number"
              value={newGift.sort_order}
              onChange={(e) => setNewGift({ ...newGift, sort_order: e.target.value })}
            />
          </label>
          <button
            type="button"
            className="btn-primary btn-input"
            disabled={busyId === "new" || newGift.name.trim().length < 2}
            onClick={() => void create()}
          >
            <Plus size={16} aria-hidden /> {busyId === "new" ? "Đang thêm..." : "Thêm quà"}
          </button>
        </div>
      </section>

      <section className="surface mt-5 overflow-hidden">
        <div className="border-b border-line p-5">
          <h2 className="text-lg font-bold">Danh sách quà</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
            Quà tắt hiển thị sẽ không xuất hiện ở trang đăng ký. Quà đã có người đăng ký chỉ có thể tắt, không xoá.
          </p>
        </div>

        {loading ? (
          <div className="space-y-3 p-5" aria-busy="true" aria-label="Đang tải dữ liệu">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-canvas" />
            ))}
          </div>
        ) : gifts.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="icon-tile">
              <Gift size={20} aria-hidden />
            </span>
            <p className="mt-4 font-semibold text-ink">Chưa có quà nào</p>
            <p className="mt-1 max-w-sm text-sm leading-6 text-muted">Thêm phần quà đầu tiên ở phía trên để mở vòng quay.</p>
          </div>
        ) : (
          <>
            <p className="border-b border-line bg-canvas/60 px-4 py-2 text-[12px] text-muted xl:hidden">
              Cuộn ngang để xem đầy đủ các cột.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1060px] text-left text-sm">
                <caption className="sr-only">Danh sách phần quà</caption>
                <thead className="bg-canvas/70 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">Tên quà</th>
                    <th scope="col" className="px-4 py-3">Mô tả</th>
                    <th scope="col" className="px-4 py-3">Tồn kho</th>
                    <th scope="col" className="px-4 py-3">Thứ tự</th>
                    <th scope="col" className="px-4 py-3">Đăng ký / Đã nhận</th>
                    <th scope="col" className="px-4 py-3">Hiển thị</th>
                    <th scope="col" className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {gifts.map((g) => {
                    const d = drafts[g.id];
                    if (!d) return null;
                    return (
                      <tr key={g.id} className="border-t border-line align-middle transition-colors hover:bg-canvas/40">
                        <td className="px-4 py-3">
                          <input
                            className="field field-sm min-w-[10rem]"
                            aria-label={"Tên quà " + g.name}
                            value={d.name}
                            onChange={(e) => patchDraft(g.id, { name: e.target.value })}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            className="field field-sm min-w-[13rem]"
                            aria-label={"Mô tả quà " + g.name}
                            value={d.description}
                            onChange={(e) => patchDraft(g.id, { description: e.target.value })}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="w-24">
                            <input
                              className="field field-sm"
                              aria-label={"Tồn kho " + g.name}
                              type="number"
                              min={0}
                              value={d.stock}
                              onChange={(e) => patchDraft(g.id, { stock: e.target.value })}
                            />
                          </div>
                          {g.stock === 0 && <span className="badge badge-warning mt-2">Hết quà</span>}
                        </td>
                        <td className="px-4 py-3">
                          <div className="w-20">
                            <input
                              className="field field-sm"
                              aria-label={"Thứ tự hiển thị " + g.name}
                              type="number"
                              value={d.sort_order}
                              onChange={(e) => patchDraft(g.id, { sort_order: e.target.value })}
                            />
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-muted">
                          {g.registered} / {g.redeemed}
                        </td>
                        <td className="px-4 py-3">
                          <label className="inline-flex items-center gap-2.5">
                            <span className="switch">
                              <input
                                type="checkbox"
                                aria-label={"Hiển thị quà " + g.name}
                                checked={d.active}
                                onChange={(e) => patchDraft(g.id, { active: e.target.checked })}
                              />
                              <span className="switch-track" />
                            </span>
                            <span className={"badge " + (d.active ? "badge-success" : "badge-neutral")}>
                              {d.active ? "Đang bật" : "Đã tắt"}
                            </span>
                          </label>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              className="btn-primary btn-sm"
                              disabled={busyId === g.id || !dirty(g)}
                              onClick={() => void save(g)}
                            >
                              <Save size={15} aria-hidden /> {busyId === g.id ? "Đang lưu..." : "Lưu"}
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-sm"
                              disabled={busyId === g.id || g.registered > 0}
                              title={g.registered > 0 ? "Quà đã có người đăng ký nên chỉ có thể tắt hiển thị." : "Xoá quà"}
                              onClick={() => setTarget(g)}
                              aria-label={"Xoá quà " + g.name}
                            >
                              <Trash2 size={15} aria-hidden />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <Modal
        open={Boolean(target)}
        onClose={() => {
          if (!busyId) setTarget(null);
        }}
        titleId="gift-delete-title"
        describedById="gift-delete-desc"
        size="sm"
      >
        {target && (
          <>
            <div className="flex items-start gap-3">
              <span className="icon-tile icon-tile-danger">
                <Trash2 size={20} aria-hidden />
              </span>
              <h2 id="gift-delete-title" className="pr-8 pt-1 text-lg font-bold">
                Xoá phần quà?
              </h2>
            </div>
            <p id="gift-delete-desc" className="mt-4 text-sm leading-6 text-muted">
              Phần quà <b className="text-ink">{target.name}</b> sẽ bị xoá khỏi danh sách. Thao tác này không thể hoàn tác.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn-secondary" onClick={() => setTarget(null)} disabled={busyId === target.id} data-autofocus>
                Huỷ
              </button>
              <button type="button" className="btn-primary" onClick={() => void confirmRemove()} disabled={busyId === target.id}>
                {busyId === target.id ? "Đang xoá..." : "Xoá quà"}
              </button>
            </div>
          </>
        )}
      </Modal>
    </AdminShell>
  );
}
