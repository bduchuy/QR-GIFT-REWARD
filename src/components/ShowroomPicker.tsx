"use client";

import { useEffect, useState } from "react";
import { ShowroomSelect } from "@/components/ShowroomSelect";
import { currentShowroomCode, fetchShowrooms, saveShowroomCode, type Showroom } from "@/lib/showroom";

/** Nút nhỏ chọn showroom ở trang chủ. */
export function ShowroomPicker() {
  const [showrooms, setShowrooms] = useState<Showroom[]>([]);
  const [code, setCode] = useState("");

  useEffect(() => {
    const initial = currentShowroomCode();
    void fetchShowrooms().then((list) => {
      setShowrooms(list);
      setCode(list.some((s) => s.code === initial) ? initial : "");
    });
  }, []);

  return (
    <ShowroomSelect
      variant="pill"
      showrooms={showrooms}
      value={code}
      onChange={(next) => {
        setCode(next);
        saveShowroomCode(next);
        // Bỏ ?cn cũ để lựa chọn mới không bị đường link ghi đè.
        window.history.replaceState(null, "", window.location.pathname);
      }}
    />
  );
}
