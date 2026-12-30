"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Gift, Loader2, Lock, MapPin, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { BrandSeal } from "@/components/Logo";
import { Modal } from "@/components/Modal";
import { PageShell } from "@/components/PageShell";
import { ShowroomSelect } from "@/components/ShowroomSelect";
import { LuckyWheel, SPIN_DURATION_MS, type WheelGift } from "@/components/LuckyWheel";
import { FIREWORKS_MS, launchFireworks } from "@/lib/fireworks";
import { currentShowroomCode, fetchShowrooms, saveShowroomCode, type Showroom } from "@/lib/showroom";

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
  const [giftError, setGiftError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(true);
  const wheelRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const stopFireworks = useRef<() => void>(undefined);

  const loadGifts = useCallback(async () => {
    setLoading(true);
    setGiftError("");
    try {
      const response = await fetch("/api/gifts", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tải vòng quay. Vui lòng thử lại.");
      const items: (WheelGift & { remaining: number })[] = Array.isArray(data.gifts) ? data.gifts : [];
      const available = items.filter((item) => item.remaining > 0);
      setGifts(available);
      if (available.length === 0) setGiftError("Hiện chưa có phần quà nào còn hàng. Vui lòng liên hệ ban tổ chức.");
    } catch (err) {
      setGifts([]);
      setGiftError(err instanceof Error ? err.message : "Không thể tải vòng quay. Vui lòng thử lại.");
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

  useEffect(() => {
    void loadShowrooms();
  }, [loadShowrooms]);

  function chooseShowroom(code: string) {
    setShowroomCode(code);
    saveShowroomCode(code);
    setFormError("");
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
      setFormError("Vui lòng chọn showroom nhận quà.");
      return;
    }
    setFormError("");
    setConfirming(true);
  }

  async function spin() {
    setConfirming(false);
    setBusy(true);
    setFormError("");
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
      setFormError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
      setBusy(false);
    }
  }

  const prize = gifts.find((gift) => gift.id === giftId);
  const lockedShowroomName = showrooms.find((x) => x.code === showroomCode)?.name ?? "Showroom theo mã QR";
  const showroomsUnavailable = !showroomsLoading && showrooms.length === 0;
  const canSpin = !busy && !loading && gifts.length > 0 && !showroomsLoading && showrooms.length > 0;

  return (
    <PageShell width="wide" showroomPicker={false} back={{ href: "/", label: "Trang chủ" }}>
      <section className="reveal mt-4 max-w-3xl sm:mt-6">
        <span className="eyebrow">Đăng ký tham gia</span>
        <h1 className="display mt-4 text-4xl sm:text-5xl">Quay để nhận quà của bạn</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          Điền thông tin, kiểm tra lại một lần rồi quay vòng may mắn. Mã QR xác nhận sẽ hiện ngay sau khi quay.
        </p>
      </section>

      <div className="mt-8 grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_21.5rem]">
        <div className="order-2 md:order-1">
          <div ref={wheelRef} className="surface p-5 text-center sm:p-8">
            <div className="flex flex-col items-center gap-2">
              <span className="eyebrow eyebrow-plain">
                <Sparkles size={14} aria-hidden /> Vòng quay may mắn
              </span>
              <h2 className="display text-2xl sm:text-[1.75rem]">Phần quà đang chờ bạn</h2>
            </div>

            <div className="mt-6" aria-live="polite">
              {loading ? (
                <div className="mx-auto w-full max-w-[19rem]">
                  <div className="aspect-square w-full animate-pulse rounded-full border border-line bg-canvas" />
                  <p className="mt-5 text-sm text-muted">Đang chuẩn bị vòng quay…</p>
                </div>
              ) : gifts.length > 0 ? (
                <LuckyWheel gifts={gifts} rotation={rotation} animate={animate} />
              ) : (
                <div className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-line bg-canvas/60 px-6 py-10">
                  <span className="icon-tile">
                    <Gift size={22} aria-hidden />
                  </span>
                  <p className="text-sm font-semibold text-ink">Vòng quay chưa sẵn sàng</p>
                  {giftError && (
                    <p role="alert" className="alert alert-danger w-full text-left">
                      <AlertCircle size={16} aria-hidden />
                      <span className="min-w-0 flex-1">{giftError}</span>
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void loadGifts()}
                    className="btn-secondary btn-sm"
                  >
                    <RefreshCw size={14} aria-hidden /> Tải lại vòng quay
                  </button>
                </div>
              )}
            </div>

            {prize && (
              <div className="mx-auto mt-6 max-w-sm rounded-[var(--radius-card)] border border-primary-line bg-primary-soft p-4">
                <Gift className="mx-auto text-primary" size={24} aria-hidden />
                <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Bạn đã quay trúng</p>
                <p className="display mt-1 text-2xl text-primary">{prize.name}</p>
                <p className="mt-1 text-[13px] leading-5 text-muted">Đang chuyển đến mã QR của bạn…</p>
              </div>
            )}

            {!prize && !loading && gifts.length > 0 && (
              <p className="mx-auto mt-5 max-w-sm text-[13px] leading-5 text-muted">
                Kết quả quay sẽ được ghi nhận ngay khi bạn bấm “Đúng, quay thưởng”.
              </p>
            )}
          </div>
        </div>

        <form onSubmit={review} className="surface order-1 p-6 md:order-2 md:sticky md:top-6">
          <div className="flex items-center gap-3">
            <BrandSeal size={40} />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Thông tin nhận quà</p>
              <h2 className="text-lg font-bold leading-tight">Thông tin của bạn</h2>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <span className="field-label mb-2">Showroom nhận quà</span>
              {showroomLocked ? (
                <div className="flex items-center gap-2.5 rounded-[var(--radius-control)] border border-primary-line bg-primary-soft px-3.5 py-3">
                  <MapPin size={18} className="shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0 flex-1 text-base font-medium text-ink">{lockedShowroomName}</span>
                  <Lock size={15} className="shrink-0 text-muted" aria-hidden />
                  <span className="sr-only">Showroom được cố định theo mã QR</span>
                </div>
              ) : (
                <ShowroomSelect
                  variant="field"
                  showrooms={showrooms}
                  value={showroomCode}
                  onChange={chooseShowroom}
                  placeholder={showroomsLoading ? "Đang tải showroom…" : "Chọn showroom"}
                  disabled={busy || showroomsLoading}
                />
              )}
              {showroomLocked && (
                <p className="field-hint mt-2">Showroom được chọn sẵn theo mã QR bạn vừa quét.</p>
              )}
              {showroomsUnavailable && (
                <div role="alert" className="alert alert-danger mt-3">
                  <AlertCircle size={16} aria-hidden />
                  <span className="min-w-0 flex-1">
                    Không tải được danh sách showroom.{" "}
                    <button
                      type="button"
                      className="font-semibold underline underline-offset-2"
                      onClick={() => void loadShowrooms()}
                    >
                      Thử lại
                    </button>
                  </span>
                </div>
              )}
            </div>

            <label className="block">
              <span className="field-label mb-2">Họ và tên</span>
              <input
                className="field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={busy}
                placeholder="Ví dụ: Nguyễn Văn A"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
              />
            </label>

            <label className="block">
              <span className="field-label mb-2">Số điện thoại</span>
              <input
                className="field"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={busy}
                placeholder="09xx xxx xxx"
                inputMode="tel"
                autoComplete="tel"
                required
                pattern="(0|\+84|84|0084)[0-9\s.()-]{8,15}"
                title="Nhập số Việt Nam, có thể dùng +84, khoảng trắng, dấu chấm hoặc dấu gạch ngang."
                aria-describedby="phone-hint"
              />
              <span id="phone-hint" className="field-hint mt-2 block">
                Dùng để tra cứu mã QR về sau. Mỗi số điện thoại chỉ đăng ký một lần.
              </span>
            </label>
          </div>

          {formError && (
            <p role="alert" className="alert alert-danger mt-5">
              <AlertCircle size={16} aria-hidden />
              <span className="min-w-0 flex-1">{formError}</span>
            </p>
          )}

          <button type="submit" disabled={!canSpin} className="btn-primary btn-lg mt-6 w-full">
            {busy ? (
              <>
                <Loader2 size={18} className="animate-spin" aria-hidden /> Đang quay...
              </>
            ) : (
              "Tiến hành quay thưởng"
            )}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[13px] text-muted">
            <ShieldCheck size={14} className="text-accent" aria-hidden />
            Thông tin chỉ dùng để xác nhận phần quà.
          </p>
        </form>
      </div>

      <Modal
        open={confirming}
        onClose={() => setConfirming(false)}
        titleId="confirm-title"
        describedById="confirm-desc"
        size="sm"
      >
        <span className="eyebrow eyebrow-plain">Xác nhận thông tin</span>
        <h2 id="confirm-title" className="pr-8 mt-2 text-xl font-bold">
          Thông tin đã chính xác chưa?
        </h2>
        <p id="confirm-desc" className="mt-2 text-sm leading-6 text-muted">
          Vui lòng kiểm tra lại trước khi quay. Mỗi số điện thoại chỉ được đăng ký một lần.
        </p>
        <dl className="mt-5 divide-y divide-dashed divide-line rounded-[var(--radius-control)] border border-line bg-canvas/70 px-4 text-sm">
          {[
            ["Họ và tên", name.trim()],
            ["Số điện thoại", phone.trim()],
            ["Showroom", lockedShowroomName],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 break-words text-right font-semibold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" onClick={() => setConfirming(false)} data-autofocus>
            Sửa lại
          </button>
          <button type="button" className="btn-primary" onClick={() => void spin()}>
            Đúng, quay thưởng
          </button>
        </div>
      </Modal>
    </PageShell>
  );
}
