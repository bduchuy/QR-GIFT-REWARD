"use client";

import { useEffect, useRef, useState } from "react";
import { CircleEllipsis, type LucideIcon } from "lucide-react";

export type RowAction = { label: string; icon: LucideIcon; onSelect: () => void; danger?: boolean };

const WIDTH = 224;

/** Nút "..." ở cột Thao tác. Menu dùng position fixed nên không bị bảng cắt mất. */
export function RowActions({ label, actions }: { label: string; actions: RowAction[] }) {
  const [pos, setPos] = useState<{ top?: number; bottom?: number; left: number } | null>(null);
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
    const left = Math.max(8, Math.min(rect.right - WIDTH, window.innerWidth - WIDTH - 8));
    // Sát đáy màn hình thì xổ menu lên trên.
    const up = window.innerHeight - rect.bottom < actions.length * 44 + 24;
    setPos(up ? { bottom: window.innerHeight - rect.top + 6, left } : { top: rect.bottom + 6, left });
  }

  return (
    <>
      <button ref={button} type="button" onClick={toggle} aria-expanded={open} aria-label={label} title="Thao tác"
        className={"rounded-full p-1.5 " + (open ? "bg-primary-soft text-primary" : "text-muted hover:bg-canvas hover:text-ink")}>
        <CircleEllipsis size={22} aria-hidden />
      </button>
      {pos && (
        <div ref={menu} style={{ ...pos, width: WIDTH }} className="surface fixed z-40 p-1 text-sm">
          {actions.map(({ label: text, icon: Icon, onSelect, danger }) => (
            <button key={text} type="button" onClick={() => { setPos(null); onSelect(); }}
              className={"flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left font-medium hover:bg-canvas " + (danger ? "text-danger" : "text-ink")}>
              <Icon size={16} className="shrink-0" aria-hidden />
              {text}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
