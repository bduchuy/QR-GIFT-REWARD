/**
 * Đưa số Việt Nam về một dạng duy nhất 0xxxxxxxxx, để cùng một số không thể
 * đăng ký hai lần bằng cách viết khác (+84, 84, 0084, +84 0..., dấu cách, ngoặc).
 */
export function canonicalVietnamPhone(raw: string): string {
  const phone = raw.replace(/[\s.()-]/g, "");
  const prefixed = /^(?:\+84|0084|84(?=0?\d{9,10}$))(\d+)$/.exec(phone);
  return prefixed ? "0" + prefixed[1].replace(/^0/, "") : phone;
}

/** Di động 10 số (03/05/07/08/09) hoặc cố định 11 số (02). */
export function normalizeVietnamPhone(raw: string): string | null {
  const phone = canonicalVietnamPhone(raw);
  return /^0(?:[35789]\d{8}|2\d{9})$/.test(phone) ? phone : null;
}
