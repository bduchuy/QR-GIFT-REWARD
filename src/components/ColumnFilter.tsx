"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

export type FilterOption = { value: string; label: string };

/** Icon phễu cạnh tiêu đề cột; bấm để xổ các tiêu chí. Menu dùng position fixed nên không bị bảng cắt mất. */
export function ColumnFilter({ label, options, value, onChange, active = value !== "" }: {
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  active?: boolean;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    const outside = (e: Event) => {
      const target = e.target as Node;
      if (!menu.current?.contains(target) && !button.current?.contains(target)) close();
    };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", outside, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", outside, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function toggle() {
    if (open) return setPos(null);
    const rect = button.current!.getBoundingClientRect();
    setPos({ top: rect.bottom + 6, left: Math.max(8, Math.min(rect.left, window.innerWidth - 248)) });
  }

  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {label}
      <button ref={button} type="button" onClick={toggle} aria-expanded={open} aria-label={"Lọc / sắp xếp " + label}
        className={"rounded-md p-1 " + (active ? "bg-primary-soft text-primary" : "text-subtle hover:text-ink")}>
        {/* Icon funnel (Lucide) theo mẫu; bản lucide-react đang dùng chưa có. */}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z"/></svg>
      </button>
      {pos && (
        <div ref={menu} style={pos} className="surface fixed z-40 max-h-72 w-60 overflow-y-auto p-1 text-sm font-normal normal-case tracking-normal text-ink">
          {options.map((option) => (
            <button key={option.value} type="button" aria-pressed={value === option.value}
              onClick={() => { onChange(option.value); setPos(null); }}
              className={"flex w-full items-center justify-between gap-2 whitespace-normal rounded-lg px-3 py-2 text-left hover:bg-canvas " + (value === option.value ? "font-semibold text-primary" : "")}>
              {option.label}
              {value === option.value && <Check size={15} className="shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </span>
  );
}
