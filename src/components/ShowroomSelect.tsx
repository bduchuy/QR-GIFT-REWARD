"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";
import type { Showroom } from "@/lib/showroom";

type Props = {
  showrooms: Showroom[];
  value: string;
  onChange: (code: string) => void;
  /** "pill": nút nhỏ ở trang chủ; "field": ô trong form. */
  variant: "pill" | "field";
  placeholder?: string;
  disabled?: boolean;
};

/** Danh sách chọn showroom theo giao diện chung, dùng được bằng chuột, cảm ứng và bàn phím. */
export function ShowroomSelect({ showrooms, value, onChange, variant, placeholder = "Chọn showroom", disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const selected = showrooms.find((s) => s.code === value);
  const pill = variant === "pill";

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function show() {
    setActive(Math.max(0, showrooms.findIndex((s) => s.code === value)));
    setOpen(true);
  }

  function pick(index: number) {
    const item = showrooms[index];
    if (item) onChange(item.code);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); show(); }
      return;
    }
    const last = showrooms.length - 1;
    if (e.key === "Escape" || e.key === "Tab") { setOpen(false); return; }
    if (e.key === "ArrowDown") setActive((i) => Math.min(i + 1, last));
    else if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") pick(active);
    else return;
    e.preventDefault();
  }

  return (
    <div ref={root} className={"relative text-left " + (pill ? "inline-block max-w-full" : "w-full")}>
      <button
        type="button"
        role="combobox"
        aria-label="Showroom"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? id + "-" + active : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={"flex w-full items-center border bg-surface transition-colors " +
          (open ? "border-primary " : "border-line hover:border-subtle ") +
          (pill
            ? "gap-1.5 rounded-full px-3 py-1.5 shadow-[var(--shadow-card)]"
            : "gap-2.5 rounded-[var(--radius-control)] px-3.5 py-3")}
      >
        <MapPin size={pill ? 14 : 18} className="shrink-0 text-primary" />
        {/* Cỡ chữ đặt ở đây vì CSS chung `button { font: inherit }` ghi đè class trên nút. */}
        <span className={"min-w-0 flex-1 text-left " + (pill ? "truncate text-xs font-semibold " : "text-base font-normal ") +
          (selected ? "text-ink" : "text-muted")}>
          {selected ? selected.name : placeholder}
        </span>
        <ChevronDown size={pill ? 14 : 18} className={"shrink-0 text-subtle transition-transform " + (open ? "rotate-180" : "")} />
      </button>

      {open && (
        <ul
          ref={list}
          id={id}
          role="listbox"
          aria-label="Danh sách showroom"
          className={"surface absolute top-full z-30 mt-2 max-h-72 overflow-y-auto p-1.5 " +
            (pill ? "right-0 w-72 max-w-[calc(100vw-2rem)]" : "inset-x-0")}
        >
          {showrooms.map((s, i) => (
            <li
              key={s.code}
              id={id + "-" + i}
              role="option"
              aria-selected={s.code === value}
              onPointerMove={() => setActive(i)}
              onClick={(e) => { e.preventDefault(); pick(i); }}
              className={"flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm " +
                (i === active ? "bg-primary-soft " : "") +
                (s.code === value ? "font-semibold text-primary" : "font-medium text-ink")}
            >
              <span>{s.name}</span>
              {s.code === value && <Check size={16} className="shrink-0" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
