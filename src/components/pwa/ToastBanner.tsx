import { CheckCircle2, Info, AlertTriangle, X, XCircle } from "lucide-react";
import type { ToastNotice } from "../../hooks/useSignalDeskStore.ts";

interface ToastBannerProps {
  toast: ToastNotice | null;
  onDismiss: () => void;
}

const TONE_STYLES: Record<
  ToastNotice["tone"],
  { icon: typeof CheckCircle2; ring: string; iconColor: string }
> = {
  emerald: {
    icon: CheckCircle2,
    ring: "border-emerald-500/30 bg-[#101B18]",
    iconColor: "text-emerald-400",
  },
  rose: {
    icon: XCircle,
    ring: "border-rose-500/30 bg-[#1D1216]",
    iconColor: "text-rose-400",
  },
  amber: {
    icon: AlertTriangle,
    ring: "border-amber-500/30 bg-[#1C1810]",
    iconColor: "text-amber-400",
  },
  slate: {
    icon: Info,
    ring: "border-white/12 bg-[#141A23]",
    iconColor: "text-slate-300",
  },
};

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;
  const style = TONE_STYLES[toast.tone];
  const Icon = style.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-40 flex justify-center lg:bottom-6 lg:left-72 lg:right-6 lg:justify-end"
    >
      <div
        className={`animate-sheet-up pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl ${style.ring}`}
      >
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconColor}`} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-slate-100">
            {toast.title}
          </div>
          {toast.body && (
            <p className="mt-0.5 text-xs text-slate-400">{toast.body}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="rounded p-0.5 text-slate-500 hover:bg-white/[0.06] hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
