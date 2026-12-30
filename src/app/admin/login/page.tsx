"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { BrandSeal } from "@/components/Logo";
import { PageShell } from "@/components/PageShell";
import { browserSupabase } from "@/lib/supabase";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const supabase = browserSupabase();
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (authError) {
        console.error("[admin login]", authError.code, authError.status, authError.message);
        const code = authError.code || "";
        if (code === "invalid_credentials" || /invalid login credentials/i.test(authError.message))
          setError("Email hoặc mật khẩu không chính xác.");
        else if (code === "email_not_confirmed" || /email not confirmed/i.test(authError.message))
          setError("Email này chưa được xác nhận trong Supabase (Authentication → Users → Confirm user).");
        else if (authError.status === 429 || code === "over_request_rate_limit" || code === "over_email_send_rate_limit")
          setError("Thử đăng nhập quá nhiều lần. Vui lòng đợi vài phút rồi thử lại.");
        else if (/api key|apikey|jwt/i.test(authError.message))
          setError("Khóa Supabase (NEXT_PUBLIC_SUPABASE_ANON_KEY) không hợp lệ. Vui lòng kiểm tra cấu hình rồi deploy lại.");
        else setError("Không thể đăng nhập: " + authError.message);
        return;
      }
      const check = await fetch("/api/admin/customers", {
        headers: { Authorization: "Bearer " + data.session.access_token },
      });
      if (check.status === 401 || check.status === 403) {
        await supabase.auth.signOut();
        setError(
          "Đăng nhập đúng nhưng email này chưa nằm trong danh sách quản trị (biến ADMIN_EMAILS) hoặc máy chủ chưa cấu hình khóa service role.",
        );
        return;
      }
      router.push("/admin");
    } catch (err) {
      console.error("[admin login]", err);
      setError("Không kết nối được tới Supabase. Vui lòng kiểm tra NEXT_PUBLIC_SUPABASE_URL và mạng.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageShell width="narrow" showroomPicker={false} back={{ href: "/", label: "Trang chủ" }}>
      <section className="surface reveal mt-5 p-6 sm:p-9">
        <div className="flex items-center gap-3">
          <BrandSeal size={48} />
          <div className="min-w-0">
            <p className="eyebrow eyebrow-plain">Khu vực quản trị</p>
            <h1 className="display mt-1 text-3xl sm:text-[2.15rem]">Đăng nhập quản trị</h1>
          </div>
        </div>
        <p className="mt-4 text-[15px] leading-7 text-muted">
          Dành cho người quản lý chương trình tri ân khách hàng.
        </p>

        <form onSubmit={submit} className="mt-7 space-y-5">
          <label className="block">
            <span className="field-label mb-2">Email</span>
            <input
              className="field"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              autoFocus
              placeholder="ten@yensaont.com"
            />
          </label>
          <div>
            <label className="field-label mb-2" htmlFor="admin-password">
              Mật khẩu
            </label>
            <div className="relative">
              <input
                id="admin-password"
                className="field field-icon-right"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
              >
                {showPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="alert alert-danger">
              <AlertCircle size={16} aria-hidden />
              <span>{error}</span>
            </p>
          )}
          <button className="btn-primary btn-lg w-full" disabled={busy}>
            {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <LogIn size={18} aria-hidden />}
            {busy ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>
      </section>
    </PageShell>
  );
}
