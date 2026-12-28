"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ShowroomSelect } from "@/components/ShowroomSelect";
import { LuckyWheel, SPIN_DURATION_MS, type WheelGift } from "@/components/LuckyWheel";
import { FIREWORKS_MS, launchFireworks } from "@/lib/fireworks";
import { currentShowroomCode, fetchShowrooms, saveShowroomCode, type Showroom } from "@/lib/showroom";
import { ArrowLeft, Gift, Lock, MapPin, RefreshCw } from "lucide-react";

export default function RegisterPage() {
  const [gifts, setGifts] = useState<WheelGift[]>([]);
  const [name, setName] = useState("");
  const [showrooms, setShowrooms] = useState<Showroom[]>([]);
  const [showroomCode, setShowroomCode] = useState("");
  const [showroomsLoading, setShowroomsLoading] = useState(true);
  /** Vào bằng mã QR của showroom (?cn=...) thì không cho đổi. */
  const [showroomLocked, setShowroomLocked] = useState(false);
  const [phone, setPhone] = useState("");
  const [giftId, setGiftId] = useState("");
  const [rotation, setRotation] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const wheelRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const stopFireworks = useRef<() => void>(undefined);

  const loadGifts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/gifts", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tải vòng quay. Vui lòng thử lại.");
      const items: (WheelGift & { remaining: number })[] = Array.isArray(data.gifts) ? data.gifts : [];
      const available = items.filter((item) => item.remaining > 0);
      setGifts(available);
      if (available.length === 0) setError("Hiện chưa có phần quà nào còn hàng. Vui lòng liên hệ ban tổ chức.");
    } catch (err) {
      setGifts([]);
      setError(err instanceof Error ? err.message : "Không thể tải vòng quay. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGifts();
    const pending = timers.current;
    return () => {
      pending.forEach((id) => window.clearTimeout(id));
      stopFireworks.current?.();
    };
  }, [loadGifts]);

  /** Tải danh sách và chọn sẵn showroom từ mã QR hoặc trang chủ (nếu còn hợp lệ). */
  const loadShowrooms = useCallback(async () => {
    setShowroomsLoading(true);
    const fromQr = new URLSearchParams(window.location.search).get("cn");
    const initial = currentShowroomCode();
    const list = await fetchShowrooms();
    setShowrooms(list);
    setShowroomCode(list.some((s) => s.code === initial) ? initial : "");
    setShowroomLocked(list.some((s) => s.code === fromQr));
    setShowroomsLoading(false);
  }, []);

  useEffect(() => { void loadShowrooms(); }, [loadShowrooms]);

  function chooseShowroom(code: string) {
    setShowroomCode(code);
    saveShowroomCode(code);
    setError("");
    // Bỏ ?cn không hợp lệ (nếu có) để tải lại trang không ghi đè lựa chọn mới.
    window.history.replaceState(null, "", window.location.pathname);
  }

  /** Quay tới đúng món máy chủ đã lưu, rồi chuyển sang trang mã QR. */
  function reveal(items: WheelGift[], wonId: string, token: string) {
    const index = items.findIndex((item) => item.id === wonId);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduceMotion ? 0 : SPIN_DURATION_MS;
    setGifts(items);
    setAnimate(!reduceMotion);
    setRotation(6 * 360 - (index + 0.5) * (360 / items.length));
    wheelRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    timers.current.push(
      window.setTimeout(() => {
        setGiftId(wonId);
        stopFireworks.current = launchFireworks();
      }, duration),
      window.setTimeout(() => {
        window.location.href = "/success?token=" + encodeURIComponent(token);
      }, duration + FIREWORKS_MS + 500),
    );
  }

  /** Form hợp lệ thì nhắc khách kiểm tra lại thông tin trước khi quay. */
  function review(e: React.FormEvent) {
    e.preventDefault();
    if (!showroomCode) {
      setError("Vui lòng chọn showroom.");
      return;
    }
    setError("");
    setConfirming(true);
  }

  async function spin() {
    setConfirming(false);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, showroom: showroomCode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Đăng ký chưa thành công.");
      // Giữ busy = true để không gửi lại trong lúc vòng quay đang chạy.
      reveal(data.gifts, data.giftId, data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
      setBusy(false);
    }
  }

  const prize = gifts.find((gift) => gift.id === giftId);

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted">
          <ArrowLeft size={16} /> Trang chủ
        </Link>
        <section className="surface mt-6 p-6 sm:p-9">
          <Logo className="mx-auto mb-6 block h-18 w-auto max-w-full object-contain" />
          <p className="eyebrow">Đăng ký tham gia</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Quay để nhận quà của bạn</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Điền thông tin rồi bấm “Tiến hành quay thưởng” để quay vòng quay may mắn.</p>

          <div ref={wheelRef} className="mt-8 space-y-4 text-center">
            {loading ? (
              <p className="text-sm text-muted">Đang tải vòng quay...</p>
            ) : gifts.length > 0 ? (
              <>
                <LuckyWheel gifts={gifts} rotation={rotation} animate={animate} />
                <div aria-live="polite">
                  {prize && (
                    <div className="rounded-2xl border border-primary bg-primary-soft p-4">
                      <Gift className="mx-auto text-primary" size={24} />
                      <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-muted">Bạn đã quay trúng</p>
                      <p className="mt-1 text-xl font-semibold text-primary">{prize.name}</p>
                      <p className="mt-1 text-xs leading-5 text-muted">Đang chuyển đến mã QR của bạn...</p>
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>

          <form onSubmit={review} className="mt-8 space-y-5">
            <div className="text-sm font-bold">
              <p className="mb-2">Showroom</p>
              {showroomLocked ? (
                <div className="flex items-center gap-2.5 rounded-[var(--radius-control)] border border-line bg-primary-soft px-3.5 py-3 text-base">
                  <MapPin size={18} className="shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 text-primary">{showrooms.find((x) => x.code === showroomCode)?.name}</span>
                  <Lock size={16} className="shrink-0 text-subtle" aria-label="Đã cố định theo mã QR" />
                </div>
              ) : (
                <ShowroomSelect variant="field" showrooms={showrooms} value={showroomCode} onChange={chooseShowroom}
                  placeholder={showroomsLoading ? "Đang tải showroom..." : "Chọn showroom"}
                  disabled={busy || showroomsLoading} />
              )}
            </div>
            {!showroomsLoading && showrooms.length === 0 && (
              <p className="alert alert-danger">
                Không tải được danh sách showroom.{" "}
                <button type="button" className="font-semibold underline" onClick={() => void loadShowrooms()}>Thử lại</button>
              </p>
            )}
            <label className="block text-sm font-bold">
              Họ và tên
              <input className="field mt-2" value={name} onChange={(e) => setName(e.target.value)}
                disabled={busy}
                placeholder="Nguyễn Văn A" required minLength={2} maxLength={100} />
            </label>
            <label className="block text-sm font-bold">
              Số điện thoại
              <input className="field mt-2" value={phone} onChange={(e) => setPhone(e.target.value)}
                disabled={busy}
                placeholder="09xxxxxxxx" inputMode="tel" autoComplete="tel" required pattern="(0|\+84|84|0084)[0-9\s.()-]{8,15}" title="Nhập số Việt Nam, có thể dùng +84, khoảng trắng, dấu chấm hoặc dấu gạch ngang." />
            </label>

            {error && (
              <div role="alert" className="alert alert-danger">
                <p>{error}</p>
                {!loading && gifts.length === 0 && (
                  <button type="button" onClick={() => void loadGifts()}
                    className="mt-2 inline-flex items-center gap-2 font-semibold underline underline-offset-2">
                    <RefreshCw size={14} /> Tải lại vòng quay
                  </button>
                )}
              </div>
            )}
            <button disabled={busy || loading || gifts.length === 0 || showrooms.length === 0} className="btn-primary w-full">
              {busy ? "Đang quay..." : "Tiến hành quay thưởng"}
            </button>
            <p className="text-center text-xs text-subtle">Mỗi số điện thoại chỉ được đăng ký một lần.</p>
          </form>
        </section>
      </div>

      {confirming && (
        <div role="dialog" aria-modal="true" aria-labelledby="confirm-title"
          onKeyDown={(e) => { if (e.key === "Escape") setConfirming(false); }}
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/50 p-4">
          <div className="surface w-full max-w-md p-6">
            <h2 id="confirm-title" className="text-lg font-bold">Thông tin đã chính xác chưa?</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Vui lòng kiểm tra lại trước khi quay. Mỗi số điện thoại chỉ được đăng ký một lần.</p>
            <dl className="mt-4 space-y-2 rounded-2xl bg-canvas p-4 text-sm">
              {[
                ["Họ và tên", name.trim()],
                ["Số điện thoại", phone.trim()],
                ["Showroom", showrooms.find((s) => s.code === showroomCode)?.name],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4">
                  <dt className="shrink-0 text-muted">{label}</dt>
                  <dd className="min-w-0 break-words text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setConfirming(false)} autoFocus>Sửa lại</button>
              <button type="button" className="btn-primary" onClick={() => void spin()}>Đúng, quay thưởng</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
