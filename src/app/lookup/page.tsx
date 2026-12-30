"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Loader2, Search } from "lucide-react";
import { BrandSeal } from "@/components/Logo";
import { PageShell } from "@/components/PageShell";

export default function LookupPage() {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không thể tra cứu.");
      window.location.href = "/success?token=" + encodeURIComponent(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
      setBusy(false);
    }
  }

  return (
    <PageShell width="narrow" back={{ href: "/", label: "Trang chủ" }}>
      <section className="surface reveal mt-5 p-6 sm:p-9">
        <div className="flex items-center gap-3">
          <BrandSeal size={48} />
          <div className="min-w-0">
            <p className="eyebrow eyebrow-plain">Tra cứu mã QR</p>
            <h1 className="display mt-1 text-3xl sm:text-[2.3rem]">Tìm lại mã QR của bạn</h1>
          </div>
        </div>
        <p className="mt-5 text-[15px] leading-7 text-muted">
          Nhập số điện thoại đã đăng ký để xem lại mã QR nhận quà. Hãy lưu lại màn hình mã QR để xuất trình tại showroom.
        </p>

        <form onSubmit={submit} className="mt-7 space-y-5">
          <label className="block">
            <span className="field-label mb-2">Số điện thoại</span>
            <input
              className="field"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="09xx xxx xxx"
              inputMode="tel"
              autoComplete="tel"
              autoFocus
              required
              aria-describedby="lookup-hint"
            />
            <span id="lookup-hint" className="field-hint mt-2 block">
              Dùng đúng số điện thoại bạn đã đăng ký nhận quà.
            </span>
          </label>
          {error && (
            <p role="alert" className="alert alert-danger">
              <AlertCircle size={16} aria-hidden />
              <span>{error}</span>
            </p>
          )}
          <button className="btn-primary btn-lg w-full" disabled={busy || !phone.trim()}>
            {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Search size={17} aria-hidden />}
            {busy ? "Đang tra cứu..." : "Tra cứu mã QR"}
          </button>
        </form>

        <div className="voucher-rule mt-8 pt-6 text-center text-sm text-muted">
          Chưa đăng ký nhận quà?{" "}
          <Link href="/register" className="link">
            Đăng ký ngay <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
