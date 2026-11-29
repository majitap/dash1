import React from "react"
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react"
import { cn } from "../../lib/format"
import { useDash } from "../../store/DashContext"

export function ToastStack() {
  const { toasts, dismissToast } = useDash()
  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-[350px] max-w-[calc(100vw-2.5rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "animate-toast flex items-start gap-3 rounded-2xl border bg-[var(--bg-surface)] p-4 shadow-xl",
            t.tone === "success" && "border-emerald-500/30",
            t.tone === "warning" && "border-amber-500/30",
            t.tone === "danger" && "border-rose-500/30",
            (!t.tone || t.tone === "default") && "border-[var(--border-hairline)]"
          )}
        >
          <div className="mt-0.5 shrink-0">
            {t.tone === "success" ? (
              <CheckCircle2 className="size-4 text-emerald-500" />
            ) : t.tone === "warning" || t.tone === "danger" ? (
              <AlertTriangle className="size-4 text-amber-500" />
            ) : (
              <Info className="size-4 text-indigo-500" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-bold text-[var(--text-primary)]">{t.title}</div>
            {t.description && (
              <div className="mt-0.5 text-[12.5px] text-[var(--text-secondary)] leading-snug">
                {t.description}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="닫기"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
