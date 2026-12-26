/** Showroom khách đang chọn: lấy từ mã QR (?cn=...) hoặc nút chọn ở trang chủ. */
export type Showroom = { code: string; name: string };

const KEY = "showroom";

/** Ưu tiên mã trên đường link, sau đó tới lựa chọn đã lưu trong tab. */
export function currentShowroomCode(): string {
  const fromUrl = new URLSearchParams(window.location.search).get("cn");
  if (fromUrl) {
    saveShowroomCode(fromUrl);
    return fromUrl;
  }
  try {
    return window.sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveShowroomCode(code: string) {
  try {
    if (code) window.sessionStorage.setItem(KEY, code);
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Trình duyệt chặn lưu trữ: bỏ qua.
  }
}

export async function fetchShowrooms(): Promise<Showroom[]> {
  try {
    const response = await fetch("/api/showrooms", { cache: "no-store" });
    const data = await response.json();
    return response.ok && Array.isArray(data.showrooms) ? data.showrooms : [];
  } catch {
    return [];
  }
}
