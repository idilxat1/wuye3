import { ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";

export type NotificationTone = "success" | "error" | "info";

type ToastOptions = {
  description: string;
  title?: string;
  tone?: NotificationTone;
  persist?: boolean;
  confirmText?: string;
  duration?: number;
  action?: ReactNode;
};

const TOAST_STYLES: Record<NotificationTone, string> = {
  success: "border-emerald-400/60 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white",
  error: "border-rose-400/70 bg-gradient-to-br from-rose-600 to-rose-700 text-white",
  info: "border-sky-400/50 bg-gradient-to-br from-slate-800 to-slate-900 text-white"
};

const TOAST_ICONS: Record<NotificationTone, ReactNode> = {
  success: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M4.93 4.93l14.14 14.14" />
      <circle cx="12" cy="12" r="9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8h.01M11 12h1v4h1" />
      <circle cx="12" cy="12" r="9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
};

const DEFAULT_TITLES: Record<NotificationTone, string> = {
  success: "操作成功",
  error: "错误提示",
  info: "系统提示"
};

export const showNotification = ({
  description,
  title,
  tone = "info",
  persist = false,
  confirmText = "我知道了",
  duration = 4500,
  action
}: ToastOptions) => {
  const resolvedTitle = title ?? DEFAULT_TITLES[tone];
  return toast.custom(
    (instance) => (
      <div
        className={`w-[360px] rounded-3xl border px-5 py-4 text-white shadow-[0_20px_60px_rgba(0,0,0,0.35)] ${TOAST_STYLES[tone]}`}
      >
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black/15 text-white">
            {TOAST_ICONS[tone]}
          </span>
          <div className="flex-1">
            {resolvedTitle && <p className="text-xs font-semibold tracking-[0.3em] text-white/70">{resolvedTitle}</p>}
            <p className="mt-2 text-base leading-relaxed text-white/95">{description}</p>
            {action && <div className="mt-3">{action}</div>}
          </div>
          {!persist && (
            <button
              type="button"
              onClick={() => toast.dismiss(instance.id)}
              className="rounded-full bg-white/10 px-2 py-1 text-sm font-semibold text-white/80 transition hover:bg-white/20"
            >
              关闭
            </button>
          )}
        </div>
        {persist && (
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => toast.dismiss(instance.id)}
              className="rounded-full bg-white px-6 py-2 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
            >
              {confirmText}
            </button>
          </div>
        )}
      </div>
    ),
    {
      duration: persist ? Infinity : duration,
      position: "top-center"
    }
  );
};

type BasicNotificationOptions = Omit<ToastOptions, "description" | "tone">;

export const notifySuccess = (description: string, options: BasicNotificationOptions = {}) =>
  showNotification({
    description,
    tone: "success",
    ...options
  });

export const notifyError = (description: string, options: BasicNotificationOptions = {}) => {
  const persist = options.persist ?? true;
  return showNotification({
    description,
    tone: "error",
    ...options,
    persist
  });
};

export const notifyInfo = (description: string, options: BasicNotificationOptions = {}) =>
  showNotification({
    description,
    tone: "info",
    ...options
  });

type NotificationDialogProps = {
  open: boolean;
  title: string;
  description: string;
  tone?: NotificationTone;
  confirmText?: string;
  onClose: () => void;
};

const DIALOG_STYLES: Record<NotificationTone, string> = {
  success: "border-emerald-400/50 bg-gradient-to-b from-emerald-600/95 to-emerald-900/95",
  error: "border-rose-500/60 bg-gradient-to-b from-rose-600/95 to-rose-900/95",
  info: "border-slate-500/40 bg-gradient-to-b from-slate-700/95 to-slate-950/95"
};

export const NotificationDialog = ({
  open,
  title,
  description,
  tone = "info",
  confirmText = "我知道了",
  onClose
}: NotificationDialogProps) => {
  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
      <div
        className={`w-full max-w-md rounded-[32px] border px-6 py-6 text-white shadow-[0_30px_90px_rgba(0,0,0,0.7)] ${DIALOG_STYLES[tone]}`}
      >
        <div className="mb-6 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white">
            {TOAST_ICONS[tone]}
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.5em] text-white/70">
              {tone === "error" ? "错误提醒" : tone === "success" ? "成功提示" : "系统提示"}
            </p>
            <h3 className="mt-1 text-2xl font-semibold">{title}</h3>
          </div>
        </div>
        <p className="text-base leading-relaxed text-white/90">{description}</p>
        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white px-7 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-white/90"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
