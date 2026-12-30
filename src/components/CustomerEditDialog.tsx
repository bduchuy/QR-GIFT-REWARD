"use client";

import { useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Modal } from "@/components/Modal";
import { ShowroomSelect } from "@/components/ShowroomSelect";
import { browserSupabase } from "@/lib/supabase";

export type CustomerEdit = {
  type: "showroom" | "status";
  customer: { id: string; name: string; phone: string; redeemed: boolean; showroom_id: string | null };
};

type ShowroomRow = { id: string; name: string; active: boolean };

async function authHeaders() {
  const { data } = await browserSupabase().auth.getSession();
  return { "Content-Type": "application/json", Authorization: "Bearer " + (data.session?.access_token ?? "") };
}

/** Hộp thoại sửa showroom hoặc đánh dấu đã nhận quà cho một khách. */
export function CustomerEditDialog({ edit, onClose, onSaved }: {
  edit: CustomerEdit;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const { type, customer } = edit;
  const isStatus = type === "status";
  const [showrooms, setShowrooms] = useState<ShowroomRow[]>([]);
  const [showroomId, setShowroomId] = useState(customer.showroom_id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isStatus) return;
    let active = true;
    (async () => {
      const response = await fetch("/api/admin/showrooms", { headers: await authHeaders() }).catch(() => null);
      const data = await response?.json().catch(() => null);
      if (!active) return;
      if (!response?.ok) return setError(data?.error || "Không tải được danh sách showroom.");
      // Showroom đã tắt chỉ hiện nếu khách đang thuộc showroom đó.
      setShowrooms((data.showrooms as ShowroomRow[]).filter((s) => s.active || s.id === customer.showroom_id));
    })();
    return () => { active = false; };
  }, [isStatus, customer.showroom_id]);

  async function save() {
    setSaving(true);
    setError("");
    const change = isStatus ? { redeemed: true } : { showroomId };
    const response = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: await authHeaders(),
      body: JSON.stringify({ id: customer.id, ...change }),
    }).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (!response?.ok) {
      setError(data?.error || "Không thể cập nhật khách này.");
      setSaving(false);
      return;
    }
    onSaved((isStatus ? "Đã đổi trạng thái của " : "Đã đổi showroom của ") + customer.name + ".");
  }

  const unchanged = !isStatus && (!showroomId || showroomId === customer.showroom_id);

  return (
    <Modal open onClose={() => { if (!saving) onClose(); }} titleId="edit-title" describedById="edit-desc" size="sm">
      <h2 id="edit-title" className="pr-8 text-lg font-bold">
        {isStatus ? "Đổi trạng thái" : "Sửa showroom"}
      </h2>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm text-muted">
        <b className="text-ink">{customer.name}</b>
        <span aria-hidden>·</span>
        <span>{customer.phone}</span>
      </p>
      {isStatus ? (
        <p id="edit-desc" className="mt-3 text-sm leading-6 text-muted">
          Chuyển từ <b className="text-ink">Chưa nhận</b> sang <b className="text-accent">Đã nhận</b>. Ngày nhận được ghi là bây giờ và mã QR của khách không dùng lại được.{" "}
          <b className="text-ink">Không thể chuyển ngược lại.</b>
        </p>
      ) : (
        <div id="edit-desc" className="mt-4">
          <label className="mb-2 block text-sm font-semibold text-ink">Showroom nhận quà</label>
          <ShowroomSelect variant="field" disabled={saving}
            showrooms={showrooms.map((s) => ({ code: s.id, name: s.name }))}
            value={showroomId} onChange={setShowroomId}
            placeholder={showrooms.length === 0 ? "Đang tải showroom..." : "Chọn showroom"} />
        </div>
      )}
      {error && (
        <p role="alert" className="alert alert-danger mt-4">
          <AlertCircle size={16} aria-hidden />
          <span>{error}</span>
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>Huỷ</button>
        <button type="button" className="btn-primary" onClick={save} disabled={saving || unchanged} data-autofocus>
          {saving ? "Đang lưu..." : isStatus ? "Xác nhận" : "Lưu thay đổi"}
        </button>
      </div>
    </Modal>
  );
}
