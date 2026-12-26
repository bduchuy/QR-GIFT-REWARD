"use client";

import { useEffect, useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { currentShowroomCode, fetchShowrooms, saveShowroomCode, type Showroom } from "@/lib/showroom";

/** Nút nhỏ chọn showroom; dùng <select> thật để thân thiện với điện thoại. */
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

  const selected = showrooms.find((s) => s.code === code);

  return (
    <label className="relative inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold shadow-[var(--shadow-card)] focus-within:ring-2 focus-within:ring-primary">
      <MapPin size={14} className="shrink-0 text-primary" />
      <span className="truncate">{selected ? selected.name : "Chọn showroom"}</span>
      <ChevronDown size={14} className="shrink-0 text-subtle" />
      <select
        aria-label="Chọn showroom"
        className="absolute inset-0 h-full w-full cursor-pointer text-base opacity-0"
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          saveShowroomCode(e.target.value);
          // Bỏ ?cn cũ để lựa chọn mới không bị đường link ghi đè.
          window.history.replaceState(null, "", window.location.pathname);
        }}
      >
        <option value="">Chọn showroom</option>
        {showrooms.map((s) => (
          <option key={s.code} value={s.code}>{s.name}</option>
        ))}
      </select>
    </label>
  );
}
