"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ArrowLeft, CheckCircle2, Gift, RefreshCw } from "lucide-react";

type GiftItem = { id: string; name: string; description: string; remaining: number };

export default function RegisterPage() {
  const [gifts, setGifts] = useState<GiftItem[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [giftId, setGiftId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadGifts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/gifts", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tải danh sách quà. Vui lòng thử lại.");
      const items: GiftItem[] = Array.isArray(data.gifts) ? data.gifts : [];
      setGifts(items);
      setGiftId((current) => items.some((item) => item.id === current && item.remaining > 0)
        ? current
        : (items.find((item) => item.remaining > 0)?.id ?? ""));
      if (data.setupRequired) {
        setError("Hệ thống chưa được kết nối Supabase. Vui lòng liên hệ ban tổ chức.");
      } else if (items.length === 0) {
        setError("Hiện chưa có phần quà nào được cấu hình. Vui lòng liên hệ ban tổ chức.");
      }
    } catch (err) {
      setGifts([]);
      setError(err instanceof Error ? err.message : "Không tải được danh sách quà. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadGifts(); }, [loadGifts]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!giftId) {
      setError("Vui lòng chọn một phần quà còn hàng.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, giftId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Đăng ký chưa thành công.");
      window.location.href = "/success?token=" + encodeURIComponent(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setBusy(false);
    }
  }

  const hasAvailableGift = gifts.some((gift) => gift.remaining > 0);

  return (
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted">
          <ArrowLeft size={16} /> Trang chủ
        </Link>
        <section className="surface mt-6 p-6 sm:p-9">
          <Logo className="mx-auto mb-6 block h-9 w-auto" />
          <p className="eyebrow">Đăng ký tham gia</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Chọn món quà của bạn</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Điền thông tin và chọn một phần quà yêu thích.</p>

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

            <fieldset>
              <legend className="mb-3 text-sm font-bold">Chọn một phần quà</legend>
              {loading ? (
                <p className="text-sm text-muted">Đang tải danh sách quà...</p>
              ) : gifts.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {gifts.map((gift) => (
                    <label key={gift.id}
                      className={"cursor-pointer rounded-2xl border p-4 transition " +
                        (giftId === gift.id ? "border-primary bg-primary-soft ring-1 ring-primary" : "border-line hover:border-subtle") +
                        (gift.remaining === 0 ? " opacity-50" : "")}>
                      <input className="sr-only" type="radio" name="gift" checked={giftId === gift.id}
                        disabled={gift.remaining === 0} onChange={() => setGiftId(gift.id)} />
                      <div className="flex justify-between">
                        <Gift className="text-primary" size={21} />
                        {giftId === gift.id && <CheckCircle2 className="text-primary" size={19} />}
                      </div>
                      <p className="mt-3 font-bold">{gift.name}</p>
                      <p className="mt-1 text-xs leading-5 text-muted">{gift.description}</p>
                      <p className="mt-2 text-xs font-semibold text-subtle">
                        {gift.remaining <= 0 ? "Đã hết quà" : "Còn " + gift.remaining + " phần"}
                      </p>
                    </label>
                  ))}
                </div>
              ) : null}
            </fieldset>

            {error && (
              <div role="alert" className="alert alert-danger">
                <p>{error}</p>
                {!loading && (
                  <button type="button" onClick={() => void loadGifts()}
                    className="mt-2 inline-flex items-center gap-2 font-semibold underline underline-offset-2">
                    <RefreshCw size={14} /> Tải lại danh sách quà
                  </button>
                )}
              </div>
            )}
            {!loading && gifts.length > 0 && !hasAvailableGift && (
              <p className="alert alert-warning">
                Tất cả phần quà hiện đã hết. Vui lòng liên hệ ban tổ chức.
              </p>
            )}
            <button disabled={busy || loading || !hasAvailableGift || !giftId} className="btn-primary w-full">
              {busy ? "Đang đăng ký..." : "Xác nhận đăng ký"}
            </button>
            <p className="text-center text-xs text-subtle">Mỗi số điện thoại chỉ được đăng ký một lần.</p>
          </form>
        </section>
      </div>
    </main>
  );
}
