import { MapPin } from "lucide-react";

/** Khối hiển thị showroom nhận quà: icon tách riêng, tên dài tự xuống dòng cân đối. */
export function ShowroomTag({ name, label = "Showroom", className = "" }: { name: string; label?: string; className?: string }) {
  return (
    <div className={"flex items-center gap-3 rounded-[var(--radius-control)] border border-primary-line bg-primary-soft px-4 py-3 " + className}>
      <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-surface text-primary shadow-[var(--shadow-control)]" aria-hidden>
        <MapPin size={17} />
      </span>
      <span className="min-w-0 text-left">
        <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-muted">{label}</span>
        <span className="mt-0.5 block text-balance text-[15px] font-semibold leading-snug text-ink">{name}</span>
      </span>
    </div>
  );
}
