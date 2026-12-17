import Image from 'next/image';

export function Logo({ className = 'h-10 w-auto' }: { className?: string }) {
  return <Image src="/logo.png" alt="CTCP Yến Sào Nha Trang" width={1649} height={466} priority className={className} />;
}

export function LogoMark({ size = 48 }: { size?: number }) {
  return <Image src="/logo-mark.png" alt="" aria-hidden width={size} height={size} style={{ width: size, height: size }} />;
}
