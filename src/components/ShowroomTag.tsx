import { MapPin } from "lucide-react";

/** Tên showroom trong một khối gọn: icon luôn đi liền nhãn, tên dài tự xuống dòng cân đối. */
export function ShowroomTag({ name, label = "Showroom", className = "" }: { name: string; label?: string; className?: string }) {
  return (
    <div className={"rounded-2xl bg-primary-soft px-4 py-3 text-center " + className}>
      <p className="flex items-center justify-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-wider text-muted">
        <MapPin size={13} className="shrink-0 text-primary" aria-hidden /> {label}
      </p>
      <p className="mt-0.5 text-balance text-base font-bold leading-snug text-primary sm:text-lg">{name}</p>
    </div>
  );
}
