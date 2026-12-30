"use client";

import { useEffect, useState } from "react";
import { ShowroomSelect } from "@/components/ShowroomSelect";
import { currentShowroomCode, fetchShowrooms, saveShowroomCode, type Showroom } from "@/lib/showroom";

/** Nút chọn showroom trên header: lưu lựa chọn để trang đăng ký dùng lại. */
export function ShowroomPicker() {
  const [showrooms, setShowrooms] = useState<Showroom[]>([]);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const initial = currentShowroomCode();
    void fetchShowrooms().then((list) => {
      if (!active) return;
      setShowrooms(list);
      setCode(list.some((s) => s.code === initial) ? initial : "");
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <ShowroomSelect
      variant="pill"
      showrooms={showrooms}
      value={code}
      placeholder={loading ? "Đang tải showroom…" : "Chọn showroom"}
      disabled={loading}
      onChange={(next) => {
        setCode(next);
        saveShowroomCode(next);
        // Bỏ ?cn cũ để lựa chọn mới không bị đường link ghi đè.
        window.history.replaceState(null, "", window.location.pathname);
      }}
    />
  );
}
