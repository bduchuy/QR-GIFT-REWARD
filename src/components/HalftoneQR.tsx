"use client";

import { useEffect, useRef } from "react";
import QRCode from "qrcode";

type Props = {
  value: string;
  /** Kích thước hiển thị (CSS px). Ảnh thật được vẽ ở độ phân giải cao để in rõ nét. */
  size?: number;
  logoSrc?: string;
  className?: string;
  onReady?: (canvas: HTMLCanvasElement) => void;
};

const BG = "#fff8ec";
const INK = "#1c0c0e";
const WHITE = "#ffffff";
const CELL = 40; // px mỗi module khi vẽ
const QUIET = 3; // viền trống (module)
const DOT = 0.27; // bán kính chấm (so với module)
const LOGO_ALPHA = 0.92;

function alignmentCenters(version: number, size: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.floor((version * 4 + count * 2 + 1) / (count * 2 - 2)) * 2;
  const result = [6];
  for (let i = count - 2; i >= 0; i--) result.push(size - 7 - i * step);
  return Array.from(new Set(result)).sort((a, b) => a - b);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Mã QR kiểu Halftone: logo làm nền, mỗi ô dữ liệu là một chấm nhỏ ở tâm. Mức sửa lỗi H. */
export function HalftoneQR({ value, size = 340, logoSrc = "/qr-logo.png", className, onReady }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const canvas = ref.current;
      if (!canvas || !value) return;
      const qr = QRCode.create(value, { errorCorrectionLevel: "H" });
      const n = qr.modules.size;
      const bit = (r: number, c: number) => qr.modules.get(r, c) === 1;
      const total = (n + QUIET * 2) * CELL;
      canvas.width = total;
      canvas.height = total;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      let logo: HTMLImageElement | null = null;
      try { logo = await loadImage(logoSrc); } catch { logo = null; }
      if (cancelled) return;

      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, total, total);
      if (logo) {
        const L = n * CELL;
        ctx.globalAlpha = LOGO_ALPHA;
        ctx.drawImage(logo, (total - L) / 2, (total - L) / 2, L, L);
        ctx.globalAlpha = 1;
      }

      const px = (v: number) => (v + QUIET) * CELL;
      const box = (r0: number, c0: number, sz: number, color: string, radius: number) => {
        ctx.fillStyle = color;
        roundRect(ctx, px(c0), px(r0), sz * CELL, sz * CELL, radius * CELL);
        ctx.fill();
      };

      // vùng "đặc": 3 ô tìm góc + ô căn chỉnh
      const solid = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
      const finders: Array<[number, number]> = [[0, 0], [0, n - 7], [n - 7, 0]];
      for (const [r0, c0] of finders) {
        for (let r = Math.max(r0 - 1, 0); r <= Math.min(r0 + 7, n - 1); r++)
          for (let c = Math.max(c0 - 1, 0); c <= Math.min(c0 + 7, n - 1); c++) solid[r][c] = true;
      }
      const aligns: Array<[number, number]> = [];
      const centers = alignmentCenters(qr.version, n);
      for (const r of centers) {
        for (const c of centers) {
          if ((r < 8 && c < 8) || (r < 8 && c > n - 9) || (r > n - 9 && c < 8)) continue;
          aligns.push([r, c]);
          for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) solid[r + dr][c + dc] = true;
        }
      }

      for (const [r0, c0] of finders) {
        box(r0 - 1, c0 - 1, 9, WHITE, 1.2);
        box(r0, c0, 7, INK, 1.6);
        box(r0 + 1, c0 + 1, 5, WHITE, 1.1);
        box(r0 + 2, c0 + 2, 3, INK, 0.8);
      }
      for (const [r, c] of aligns) {
        box(r - 2.1, c - 2.1, 5.2, WHITE, 1);
        box(r - 2, c - 2, 5, INK, 1);
        box(r - 1, c - 1, 3, WHITE, 0.6);
        box(r, c, 1, INK, 0.3);
      }

      // chấm dữ liệu
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (solid[r][c]) continue;
          ctx.fillStyle = bit(r, c) ? INK : WHITE;
          ctx.beginPath();
          ctx.arc(px(c) + CELL / 2, px(r) + CELL / 2, CELL * DOT, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      onReady?.(canvas);
    })();
    return () => { cancelled = true; };
  }, [value, logoSrc, onReady]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="Mã QR đăng ký nhận quà"
      className={className}
      style={{ width: size, maxWidth: "100%", height: "auto", aspectRatio: "1 / 1", display: "block" }}
    />
  );
}
