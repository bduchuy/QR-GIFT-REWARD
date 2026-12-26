import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Kết quả vòng quay được lưu trong cookie httpOnly có chữ ký, để người dùng
 * không thể tự đổi phần quà hoặc tải lại trang để quay lại.
 */
export const SPIN_COOKIE = "gift_spin";
export const SPIN_MAX_AGE = 60 * 60; // 1 giờ

function sign(payload: string) {
  return createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .update("gift-spin:" + payload)
    .digest("base64url");
}

export function createSpinToken(giftId: string) {
  const payload = giftId + "." + (Date.now() + SPIN_MAX_AGE * 1000);
  return payload + "." + sign(payload);
}

/** Trả về giftId nếu token hợp lệ và còn hạn, ngược lại trả về null. */
export function readSpinToken(token: string | undefined): string | null {
  const [giftId, expires, signature] = token?.split(".") ?? [];
  if (!giftId || !expires || !signature) return null;
  const actual = Buffer.from(signature);
  const expected = Buffer.from(sign(giftId + "." + expires));
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  return Number(expires) > Date.now() ? giftId : null;
}
