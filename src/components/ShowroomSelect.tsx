"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";
import type { Showroom } from "@/lib/showroom";

type Props = {
  showrooms: Showroom[];
  value: string;
  onChange: (code: string) => void;
  /** "pill": nút gọn trên header; "field": ô chọn trong form. */
  variant: "pill" | "field";
  placeholder?: string;
  disabled?: boolean;
};

/** Danh sách chọn showroom dùng chung, thao tác được bằng chuột, cảm ứng và bàn phím. */
export function ShowroomSelect({
  showrooms,
  value,
  onChange,
  variant,
  placeholder = "Chọn showroom",
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const selected = showrooms.find((s) => s.code === value);
  const pill = variant === "pill";
  const unavailable = disabled || showrooms.length === 0;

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
    if (showrooms.length === 0) return;
    setActive(Math.max(0, showrooms.findIndex((s) => s.code === value)));
    setOpen(true);
  }

  function close(refocus = false) {
    setOpen(false);
    if (refocus) button.current?.focus();
  }

  function pick(index: number) {
    const item = showrooms[index];
    if (item) onChange(item.code);
    close(true);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        show();
      }
      return;
    }
    const last = showrooms.length - 1;
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(true);
      return;
    }
    if (e.key === "Tab") {
      close();
      return;
    }
    if (e.key === "ArrowDown") setActive((i) => Math.min(i + 1, last));
    else if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") pick(active);
    else return;
    e.preventDefault();
  }

  const label = selected ? selected.name : placeholder;

  return (
    <div ref={root} className={"relative text-left " + (pill ? "min-w-0 max-w-full" : "w-full")}>
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-label={selected ? "Showroom đang chọn: " + selected.name + ". Bấm để đổi showroom" : "Chọn showroom"}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open ? id + "-" + active : undefined}
        disabled={unavailable}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
        className={
          "flex w-full items-center border bg-surface transition-colors " +
          (open ? "border-primary shadow-[0_0_0_3px_rgb(216_30_38_/_0.13)] " : "border-line ") +
          (pill
            ? "min-h-10 max-w-full gap-2 rounded-full px-2.5 py-1.5 shadow-[var(--shadow-card)] hover:border-line-strong disabled:opacity-75 "
            : "min-h-12 gap-2.5 rounded-[var(--radius-control)] border-line-strong px-3.5 py-3 shadow-[var(--shadow-control)] hover:border-[#c5b1a4] disabled:opacity-60 ")
        }
      >
        {pill ? (
          <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-primary-soft text-primary">
            <MapPin size={13} aria-hidden />
          </span>
        ) : (
          <MapPin size={18} className="shrink-0 text-primary" aria-hidden />
        )}
        <span
          className={
            "min-w-0 flex-1 truncate text-left " +
            (pill ? "text-[13px] font-semibold " : "text-base font-normal ") +
            (selected ? "text-ink" : "text-muted")
          }
        >
          {label}
        </span>
        <ChevronDown
          size={pill ? 14 : 18}
          aria-hidden
          className={"shrink-0 text-subtle transition-transform " + (open ? "rotate-180" : "")}
        />
      </button>

      {open && (
        <ul
          ref={list}
          id={id}
          role="listbox"
          aria-label="Danh sách showroom"
          className={
            "surface fade-in absolute top-full z-30 mt-2 max-h-72 overflow-y-auto p-1.5 shadow-[var(--shadow-lift)] " +
            (pill ? "right-0 w-72 max-w-[calc(100vw-2rem)]" : "inset-x-0")
          }
        >
          {showrooms.map((s, i) => (
            <li
              key={s.code}
              id={id + "-" + i}
              role="option"
              aria-selected={s.code === value}
              onPointerMove={() => setActive(i)}
              onClick={(e) => {
                e.preventDefault();
                pick(i);
              }}
              className={
                "flex cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-control)] px-3 py-2.5 text-sm transition-colors " +
                (i === active ? "bg-canvas " : "") +
                (s.code === value ? "font-semibold text-primary" : "font-medium text-ink")
              }
            >
              <span>{s.name}</span>
              {s.code === value && <Check size={16} className="shrink-0" aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
