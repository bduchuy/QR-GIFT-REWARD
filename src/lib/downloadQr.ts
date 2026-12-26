/** Ảnh PNG gồm mã QR và tên showroom bên dưới, để không phát nhầm mã. */
export function downloadQr(qr: HTMLCanvasElement, row: { code: string; name: string }) {
  const label = Math.round(qr.width * 0.12);
  const out = document.createElement("canvas");
  out.width = qr.width;
  out.height = qr.height + label;
  const ctx = out.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(qr, 0, 0);
  ctx.fillStyle = "#1c0c0e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${Math.round(label * 0.45)}px sans-serif`;
  ctx.fillText(row.name, out.width / 2, qr.height + label / 2, out.width * 0.94);
  out.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "qr-" + row.code + ".png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
}
