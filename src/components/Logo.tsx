import Image from 'next/image';

export function Logo({ className = 'h-10 w-auto', priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/logo.png"
      alt="CTCP Yến Sào Nha Trang"
      width={1649}
      height={466}
      priority={priority}
      sizes="(max-width: 640px) 180px, 240px"
      className={className}
    />
  );
}

export function LogoMark({ size = 48, className = '' }: { size?: number; className?: string }) {
  return (
    <Image
      src="/logo-mark.png"
      alt=""
      aria-hidden
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={className}
    />
  );
}

/** Con dấu tròn mang biểu tượng yến — điểm nhấn thương hiệu dùng trên thẻ và trang chủ. */
export function BrandSeal({ size = 56, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={
        'inline-grid flex-none place-items-center rounded-full border border-primary-line bg-primary-soft shadow-[inset_0_0_0_4px_rgb(255_253_251_/_0.75)] ' +
        className
      }
      style={{ width: size, height: size }}
    >
      <LogoMark size={Math.round(size * 0.56)} />
    </span>
  );
}
