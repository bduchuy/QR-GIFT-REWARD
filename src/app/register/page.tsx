"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LuckyWheel, SPIN_DURATION_MS, type WheelGift } from "@/components/LuckyWheel";
import { ArrowLeft, Gift, RefreshCw } from "lucide-react";

export default function RegisterPage() {
  const [gifts, setGifts] = useState<WheelGift[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [giftId, setGiftId] = useState("");
  const [rotation, setRotation] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const timer = useRef<number | undefined>(undefined);

  /** Góc xoay để ô thứ `index` dừng đúng dưới kim, sau ít nhất `turns` vòng. */
  const angleFor = (from: number, index: number, count: number, turns: number) => {
    const target = 360 - (index + 0.5) * (360 / count);
    return from + turns * 360 + ((target - (from % 360) + 360) % 360);
  };

  const loadWheel = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/spin", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tải vòng quay. Vui lòng thử lại.");
      const items: WheelGift[] = Array.isArray(data.gifts) ? data.gifts : [];
      const index = items.findIndex((item) => item.id === data.giftId);
      setGifts(items);
      setAnimate(false);
      setRotation(index >= 0 ? angleFor(0, index, items.length, 0) : 0);
      setGiftId(index >= 0 ? items[index].id : "");
      if (items.length === 0) setError("Hiện chưa có phần quà nào còn hàng. Vui lòng liên hệ ban tổ chức.");
    } catch (err) {
      setGifts([]);
      setGiftId("");
      setError(err instanceof Error ? err.message : "Không thể tải vòng quay. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWheel();
    return () => window.clearTimeout(timer.current);
  }, [loadWheel]);

  async function spin() {
    setSpinning(true);
    setError("");
    try {
      const response = await fetch("/api/spin", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể quay lúc này. Vui lòng thử lại.");
      const items: WheelGift[] = data.gifts;
      const index = items.findIndex((item) => item.id === data.giftId);
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setGifts(items);
      setAnimate(!reduceMotion);
      setRotation((current) => angleFor(current, index, items.length, 6));
      timer.current = window.setTimeout(() => {
        setGiftId(data.giftId);
        setSpinning(false);
      }, reduceMotion ? 0 : SPIN_DURATION_MS);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
      setSpinning(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!giftId) {
      setError("Vui lòng quay vòng quay để nhận quà trước.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      const data = await response.json();
      if (!response.ok) {
        const message = data.error || "Đăng ký chưa thành công.";
        if (data.respin) await loadWheel();
        throw new Error(message);
      }
      window.location.href = "/success?token=" + encodeURIComponent(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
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
          <Logo className="mx-auto mb-6 block h-9 w-auto" />
          <p className="eyebrow">Đăng ký tham gia</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Quay để nhận quà của bạn</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Quay vòng quay may mắn, sau đó điền thông tin để lấy quà.</p>

          <div className="mt-8 space-y-4 text-center">
            {loading ? (
              <p className="text-sm text-muted">Đang tải vòng quay...</p>
            ) : gifts.length > 0 ? (
              <>
                <LuckyWheel gifts={gifts} rotation={rotation} animate={animate} />
                <div aria-live="polite">
                  {prize ? (
                    <div className="rounded-2xl border border-primary bg-primary-soft p-4">
                      <Gift className="mx-auto text-primary" size={24} />
                      <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-muted">Bạn đã quay trúng</p>
                      <p className="mt-1 text-xl font-semibold text-primary">{prize.name}</p>
                      <p className="mt-1 text-xs leading-5 text-muted">{prize.description}</p>
                    </div>
                  ) : (
                    <button type="button" onClick={() => void spin()} disabled={spinning} className="btn-primary w-full">
                      {spinning ? "Đang quay..." : "Quay ngay"}
                    </button>
                  )}
                </div>
              </>
            ) : null}
          </div>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-sm font-bold">
              Họ và tên
              <input className="field mt-2" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Văn A" required minLength={2} maxLength={100} />
            </label>
            <label className="block text-sm font-bold">
              Số điện thoại
              <input className="field mt-2" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="09xxxxxxxx" inputMode="tel" autoComplete="tel" required pattern="(0|\+84)[0-9\s.-]{9,14}" title="Nhập số Việt Nam, có thể dùng +84, khoảng trắng, dấu chấm hoặc dấu gạch ngang." />
            </label>

            {error && (
              <div role="alert" className="alert alert-danger">
                <p>{error}</p>
                {!loading && !spinning && !prize && (
                  <button type="button" onClick={() => void loadWheel()}
                    className="mt-2 inline-flex items-center gap-2 font-semibold underline underline-offset-2">
                    <RefreshCw size={14} /> Tải lại vòng quay
                  </button>
                )}
              </div>
            )}
            <button disabled={busy || loading || !prize} className="btn-primary w-full">
              {busy ? "Đang xác nhận..." : "Xác nhận lấy quà"}
            </button>
            <p className="text-center text-xs text-subtle">Mỗi số điện thoại chỉ được đăng ký một lần.</p>
          </form>
        </section>
      </div>
    </main>
  );
}
