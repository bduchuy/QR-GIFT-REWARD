"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { browserSupabase } from "@/lib/supabase";

type GiftRow = {
  id: string; name: string; description: string; stock: number; active: boolean;
  sort_order: number; registered: number; redeemed: number;
};
type Draft = { name: string; description: string; stock: string; sort_order: string; active: boolean };

const toDraft = (g: GiftRow): Draft => ({
  name: g.name, description: g.description, stock: String(g.stock), sort_order: String(g.sort_order), active: g.active,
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

  const call = useCallback(async (method: string, path = "", body?: unknown) => {
    const { data } = await browserSupabase().auth.getSession();
    const token = data.session?.access_token;
    if (!token) { router.replace("/admin/login"); throw new Error("Phiên đăng nhập đã hết hạn."); }
    const response = await fetch("/api/admin/gifts" + path, {
      method,
      headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || "Có lỗi xảy ra.");
    return json;
  }, [router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const json = await call("GET");
      const list: GiftRow[] = json.gifts ?? [];
      setGifts(list);
      setDrafts(Object.fromEntries(list.map((g) => [g.id, toDraft(g)])));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => { void load(); }, [load]);

  const payload = (d: Draft) => ({
    name: d.name, description: d.description, stock: Number(d.stock),
    sort_order: Number(d.sort_order), active: d.active,
  });

  async function run(id: string, action: () => Promise<void>, success: string) {
    setBusyId(id); setError(""); setNotice("");
    try { await action(); setNotice(success); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Có lỗi xảy ra."); }
    finally { setBusyId(""); }
  }

  const save = (g: GiftRow) => run(g.id, () => call("PATCH", "", { id: g.id, ...payload(drafts[g.id]) }), "Đã lưu \"" + drafts[g.id].name + "\".");
  const remove = (g: GiftRow) => {
    if (!window.confirm("Xoá quà \"" + g.name + "\"?")) return;
    void run(g.id, () => call("DELETE", "?id=" + encodeURIComponent(g.id)), "Đã xoá \"" + g.name + "\".");
  };
  const create = () => run("new", async () => { await call("POST", "", payload(newGift)); setNewGift(emptyDraft); }, "Đã thêm quà mới.");

  const patchDraft = (id: string, change: Partial<Draft>) =>
    setDrafts((current) => ({ ...current, [id]: { ...current[id], ...change } }));
  const dirty = (g: GiftRow) => JSON.stringify(drafts[g.id]) !== JSON.stringify(toDraft(g));

  return (
    <main className="min-h-screen px-4 py-7 sm:px-7">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Logo className="h-9 w-auto" />
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Quản lý quà</h1>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void load()} className="btn-secondary inline-flex items-center gap-2"><RefreshCw size={15} /> Làm mới</button>
            <Link href="/admin" className="btn-secondary inline-flex items-center gap-2"><ArrowLeft size={16} /> Bảng điều khiển</Link>
          </div>
        </header>

        {error && <p role="alert" className="mt-5 alert alert-danger">{error}</p>}
        {notice && <p className="mt-5 alert alert-success">{notice}</p>}

        <section className="surface mt-5 p-5 sm:p-6">
          <h2 className="font-semibold">Thêm quà mới</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-[1.2fr_1.6fr_.6fr_.6fr_auto]">
            <input className="field" placeholder="Tên quà" value={newGift.name} onChange={(e) => setNewGift({ ...newGift, name: e.target.value })} />
            <input className="field" placeholder="Mô tả" value={newGift.description} onChange={(e) => setNewGift({ ...newGift, description: e.target.value })} />
            <input className="field" type="number" min={0} placeholder="Tồn kho" value={newGift.stock} onChange={(e) => setNewGift({ ...newGift, stock: e.target.value })} />
            <input className="field" type="number" placeholder="Thứ tự" value={newGift.sort_order} onChange={(e) => setNewGift({ ...newGift, sort_order: e.target.value })} />
            <button className="btn-primary" disabled={busyId === "new" || newGift.name.trim().length < 2} onClick={() => void create()}>
              <Plus size={16} /> Thêm
            </button>
          </div>
        </section>

        <section className="surface mt-5 overflow-hidden">
          <div className="border-b border-line p-5">
            <h2 className="font-semibold">Danh sách quà</h2>
            <p className="mt-1 text-sm text-muted">Quà tắt hiển thị sẽ không xuất hiện ở trang đăng ký. Quà đã có người đăng ký chỉ có thể tắt, không xoá.</p>
          </div>
          {loading ? (
            <p className="p-8 text-center text-sm text-muted">Đang tải dữ liệu...</p>
          ) : gifts.length === 0 ? (
            <p className="p-8 text-center text-sm text-subtle">Chưa có quà nào.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-canvas text-xs font-semibold uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3">Tên quà</th><th className="px-4 py-3">Mô tả</th>
                    <th className="px-4 py-3">Tồn kho</th><th className="px-4 py-3">Thứ tự</th>
                    <th className="px-4 py-3">Đăng ký / Đã nhận</th><th className="px-4 py-3">Hiển thị</th>
                    <th className="px-4 py-3">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {gifts.map((g) => {
                    const d = drafts[g.id];
                    if (!d) return null;
                    return (
                      <tr key={g.id} className="border-t border-line align-top">
                        <td className="px-4 py-3"><input className="field" value={d.name} onChange={(e) => patchDraft(g.id, { name: e.target.value })} /></td>
                        <td className="px-4 py-3"><input className="field" value={d.description} onChange={(e) => patchDraft(g.id, { description: e.target.value })} /></td>
                        <td className="px-4 py-3">
                          <input className="field w-24" type="number" min={0} value={d.stock} onChange={(e) => patchDraft(g.id, { stock: e.target.value })} />
                          {g.stock === 0 && <span className="badge badge-warning mt-2">Hết quà</span>}
                        </td>
                        <td className="px-4 py-3"><input className="field w-20" type="number" value={d.sort_order} onChange={(e) => patchDraft(g.id, { sort_order: e.target.value })} /></td>
                        <td className="px-4 py-4 text-muted">{g.registered} / {g.redeemed}</td>
                        <td className="px-4 py-4">
                          <label className="inline-flex cursor-pointer items-center gap-2">
                            <input type="checkbox" checked={d.active} onChange={(e) => patchDraft(g.id, { active: e.target.checked })} />
                            <span className={"badge " + (d.active ? "badge-success" : "badge-warning")}>{d.active ? "Đang bật" : "Đã tắt"}</span>
                          </label>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button className="btn-primary !px-3 !py-2" disabled={busyId === g.id || !dirty(g)} onClick={() => void save(g)}><Save size={15} /> Lưu</button>
                            <button className="btn-secondary !px-3 !py-2" disabled={busyId === g.id || g.registered > 0} onClick={() => remove(g)} aria-label={"Xoá " + g.name}><Trash2 size={15} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
