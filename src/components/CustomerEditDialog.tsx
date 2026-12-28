"use client";

import { useEffect, useState } from "react";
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

/** Hộp thoại sửa showroom hoặc đổi trạng thái nhận quà của một khách. */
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
    const change = isStatus ? { redeemed: !customer.redeemed } : { showroomId };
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
    <div role="dialog" aria-modal="true" aria-labelledby="edit-title" className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
      <div className="surface w-full max-w-md p-6">
        <h2 id="edit-title" className="text-lg font-bold">{isStatus ? "Đổi trạng thái" : "Sửa showroom"}</h2>
        <p className="mt-3 text-sm leading-6 text-muted"><b>{customer.name}</b> · {customer.phone}</p>
        {isStatus ? (
          <p className="mt-2 text-sm leading-6 text-muted">
            Chuyển từ <b>{customer.redeemed ? "Đã nhận" : "Chưa nhận"}</b> sang <b>{customer.redeemed ? "Chưa nhận" : "Đã nhận"}</b>.{" "}
            {customer.redeemed
              ? "Ngày nhận sẽ bị xoá và mã QR của khách dùng lại được."
              : "Ngày nhận được ghi là bây giờ và mã QR của khách không dùng lại được."}
          </p>
        ) : (
          <div className="mt-4">
            <ShowroomSelect variant="field" disabled={saving}
              showrooms={showrooms.map((s) => ({ code: s.id, name: s.name }))}
              value={showroomId} onChange={setShowroomId} />
          </div>
        )}
        {error && <p className="mt-3 alert alert-danger">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-secondary" onClick={onClose} disabled={saving}>Huỷ</button>
          <button className="btn-primary" onClick={save} disabled={saving || unchanged}>
            {saving ? "Đang lưu..." : isStatus ? "Xác nhận" : "Lưu"}
          </button>
        </div>
      </div>
    </div>
  );
}
