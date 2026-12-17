"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import { Logo } from "@/components/Logo";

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
    <main className="min-h-screen px-4 py-8">
      <div className="mx-auto max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted">
          <ArrowLeft size={16} /> Trang chủ
        </Link>
        <section className="surface mt-6 p-6 sm:p-9">
          <Logo className="mx-auto mb-6 block h-9 w-auto" />
          <p className="eyebrow">Tra cứu mã QR</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Tìm lại mã QR của bạn</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Nhập số điện thoại đã đăng ký để xem lại mã QR nhận quà.
          </p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-sm font-bold">
              Số điện thoại
              <input className="field mt-2" value={phone} onChange={(e) => setPhone(e.target.value)}
                placeholder="09xxxxxxxx" inputMode="tel" autoComplete="tel" required />
            </label>
            {error && <p role="alert" className="alert alert-danger">{error}</p>}
            <button className="btn-primary w-full" disabled={busy || !phone.trim()}>
              <Search size={17} /> {busy ? "Đang tra cứu..." : "Tra cứu mã QR"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
