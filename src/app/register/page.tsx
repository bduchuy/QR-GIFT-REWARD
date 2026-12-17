"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500">
          <ArrowLeft size={16} /> Trang chủ
        </Link>
        <section className="surface mt-6 p-6 sm:p-9">
          <div className="mb-6 grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-[#d92735]">
            <Gift size={25} />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#d92735]">Đăng ký tham gia</p>
          <h1 className="mt-2 text-3xl font-black">Chọn món quà của bạn</h1>
          <p className="mt-2 text-sm leading-6 text-gray-500">Điền thông tin và chọn một phần quà yêu thích.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-sm font-bold">
              Họ và tên
              <input className="field mt-2" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Văn A" required minLength={2} maxLength={100} />
            </label>
            <label className="block text-sm font-bold">
              Số điện thoại
              <input className="field mt-2" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="09xxxxxxxx" inputMode="tel" autoComplete="tel" required pattern="(0|\\+84)[0-9]{9,10}" />
            </label>

            <fieldset>
              <legend className="mb-3 text-sm font-bold">Chọn một phần quà</legend>
              {loading ? (
                <p className="text-sm text-gray-500">Đang tải danh sách quà...</p>
              ) : gifts.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {gifts.map((gift) => (
                    <label key={gift.id}
                      className={"cursor-pointer rounded-2xl border p-4 transition " +
                        (giftId === gift.id ? "border-[#d92735] bg-red-50 ring-1 ring-[#d92735]" : "border-gray-200 hover:border-gray-300") +
                        (gift.remaining === 0 ? " opacity-50" : "")}>
                      <input className="sr-only" type="radio" name="gift" checked={giftId === gift.id}
                        disabled={gift.remaining === 0} onChange={() => setGiftId(gift.id)} />
                      <div className="flex justify-between">
                        <Gift className="text-[#d92735]" size={21} />
                        {giftId === gift.id && <CheckCircle2 className="text-[#d92735]" size={19} />}
                      </div>
                      <p className="mt-3 font-bold">{gift.name}</p>
                      <p className="mt-1 text-xs leading-5 text-gray-500">{gift.description}</p>
                      <p className="mt-2 text-xs font-semibold text-gray-400">
                        {gift.remaining <= 0 ? "Đã hết quà" : "Còn " + gift.remaining + " phần"}
                      </p>
                    </label>
                  ))}
                </div>
              ) : null}
            </fieldset>

            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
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
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                Tất cả phần quà hiện đã hết. Vui lòng liên hệ ban tổ chức.
              </p>
            )}
            <button disabled={busy || loading || !hasAvailableGift || !giftId} className="btn-primary w-full">
              {busy ? "Đang đăng ký..." : "Xác nhận đăng ký"}
            </button>
            <p className="text-center text-xs text-gray-400">Mỗi số điện thoại chỉ được đăng ký một lần.</p>
          </form>
        </section>
      </div>
    </main>
  );
}
