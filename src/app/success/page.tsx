"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Home, QrCode } from "lucide-react";
import { BrandSeal } from "@/components/Logo";
import { PageShell } from "@/components/PageShell";
import { RewardVoucher, type RewardCustomer } from "@/components/RewardVoucher";

function SuccessContent() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [customer, setCustomer] = useState<RewardCustomer | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setError("Thiếu mã xác nhận.");
      setLoading(false);
      return;
    }
    let active = true;
    fetch("/api/customer?token=" + encodeURIComponent(token))
      .then((response) => response.json())
      .then((data) => {
        if (!active) return;
        if (!data.customer) throw new Error(data.error || "Không tìm thấy thông tin.");
        setCustomer(data.customer);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Không tìm thấy thông tin.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="surface mx-auto mt-6 max-w-xl p-8 text-center" aria-busy="true">
        <div className="mx-auto h-14 w-14 animate-pulse rounded-full bg-canvas" />
        <div className="mx-auto mt-4 h-5 w-48 animate-pulse rounded-full bg-canvas" />
        <div className="mx-auto mt-3 h-4 w-64 max-w-full animate-pulse rounded-full bg-canvas" />
        <p className="mt-5 text-sm text-muted">Đang tải xác nhận…</p>
      </div>
    );
  }

  if (error || !customer) {
    return (
      <section className="surface reveal mx-auto mt-6 max-w-xl p-6 text-center sm:p-9">
        <BrandSeal size={52} className="mx-auto" />
        <div className="mx-auto mt-5 grid h-12 w-12 place-items-center rounded-full bg-danger-soft text-danger">
          <AlertCircle size={24} aria-hidden />
        </div>
        <h1 className="display mt-4 text-3xl sm:text-[2.25rem]">Không tìm thấy mã QR</h1>
        <p role="alert" className="mx-auto mt-3 max-w-sm text-[15px] leading-7 text-muted">
          {error || "Không tìm thấy thông tin."} Hãy kiểm tra lại đường dẫn, hoặc tra cứu bằng số điện thoại đã đăng ký.
        </p>
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/lookup" className="btn-primary">
            <QrCode size={16} aria-hidden /> Tra cứu bằng số điện thoại
          </Link>
          <Link href="/" className="btn-secondary">
            <Home size={16} aria-hidden /> Về trang chủ
          </Link>
        </div>
      </section>
    );
  }

  return <RewardVoucher token={token} customer={customer} />;
}

export default function SuccessPage() {
  return (
    <PageShell width="default" back={{ href: "/", label: "Trang chủ" }}>
      <Suspense
        fallback={
          <div className="surface mx-auto mt-6 max-w-xl p-8 text-center text-sm text-muted">Đang tải xác nhận…</div>
        }
      >
        <SuccessContent />
      </Suspense>
    </PageShell>
  );
}
