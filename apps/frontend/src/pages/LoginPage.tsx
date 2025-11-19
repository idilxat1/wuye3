import { FormEvent, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useAuthStore } from "../stores/auth";
import { NotificationDialog } from "../components/Notification";

type FeedbackTone = "error" | "info";

type FeedbackState = {
  title: string;
  message: string;
  tone: FeedbackTone;
};

const normalizeErrorMessage = (raw?: string): string => {
  if (!raw) return "系统繁忙，请稍后再试。";
  const normalized = raw.toLowerCase();
  if (normalized.includes("invalid") || normalized.includes("credential")) {
    return "用户名或密码不正确，请重新输入。";
  }
  if (normalized.includes("locked")) {
    return "该账号已被锁定，请联系管理员处理。";
  }
  return raw;
};

const LoginPage = () => {
  const router = useRouter();
  const search = router.state.location.search as { redirect?: string };
  const { login, isAuthenticating } = useAuthStore();
  const [form, setForm] = useState({ username: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const showFeedback = (message: string, title = "系统提示", tone: FeedbackTone = "info") => {
    setFeedback({ message, title, tone });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.username.trim() || !form.password.trim()) {
      showFeedback("请完整填写账号与密码。", "登录提醒");
      return;
    }

    try {
      await login(form);
      router.navigate({ to: search?.redirect ?? "/" });
    } catch (error: unknown) {
      const message = normalizeErrorMessage(
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message
      );
      showFeedback(message, "登录失败", "error");
    }
  };

  return (
    <>
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-white/10 bg-slate-900/80 p-10 shadow-2xl backdrop-blur">
            <div className="mb-10 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-slate-950">
                <svg className="h-8 w-8 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 7a2 2 0 012 2v6a2 2 0 01-2 2h-2a2 2 0 01-2-2V9a2 2 0 012-2h2zM9 7a2 2 0 012 2v6a2 2 0 01-2 2H7a2 2 0 01-2-2V9a2 2 0 012-2h2z"
                  />
                </svg>
              </div>
              <h2 className="text-3xl font-semibold tracking-wide text-white">物业管理系统</h2>
              <p className="mt-2 text-sm text-slate-400">用户登录</p>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit} autoComplete="off">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-300">用户名</label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                  </span>
                  <input
                    type="text"
                    autoComplete="username"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 py-3 pl-12 pr-4 text-white placeholder-slate-600 outline-none transition focus:border-brand focus:ring-1 focus:ring-brand"
                    placeholder="请输入用户名"
                    value={form.username}
                    onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-300">密码</label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-white/10 bg-slate-950/60 py-3 pl-12 pr-12 text-white placeholder-slate-600 outline-none transition focus:border-brand focus:ring-1 focus:ring-brand"
                    placeholder="请输入密码"
                    value={form.password}
                    onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "隐藏密码" : "显示密码"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-500 transition hover:text-white"
                  >
                    {showPassword ? (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878L3 3m6.878 6.878l7.778 7.778M12 12v.01"
                        />
                      </svg>
                    ) : (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268-2.943 9.542-7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isAuthenticating}
                className="w-full rounded-xl bg-brand py-3 text-center text-base font-semibold text-brand-foreground transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
              >
                {isAuthenticating ? "登录中..." : "登录"}
              </button>
            </form>
          </div>
          <p className="mt-8 text-center text-sm text-slate-500">物业管理系统 © 2024</p>
        </div>
      </div>

      <NotificationDialog
        open={Boolean(feedback)}
        tone={feedback?.tone ?? "info"}
        title={feedback?.title ?? ""}
        description={feedback?.message ?? ""}
        confirmText="我知道了"
        onClose={() => setFeedback(null)}
      />
    </>
  );
};

export default LoginPage;
