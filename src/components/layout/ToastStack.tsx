import React from "react"
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react"
import { cn } from "../../lib/format"
import { useDash } from "../../store/DashContext"

export function ToastStack() {
  const { toasts, dismissToast } = useDash()
  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "animate-toast flex items-start gap-2.5 rounded-[6px] border bg-[var(--bg-surface)] p-3.5 shadow-lg",
            t.tone === "success" && "border-emerald-700/30",
            t.tone === "warning" && "border-amber-700/30",
            t.tone === "danger" && "border-rose-700/30",
            (!t.tone || t.tone === "default") && "border-[var(--border-strong)]"
          )}
        >
          <div className="mt-0.5 shrink-0">
            {t.tone === "success" ? (
              <CheckCircle2 className="size-4 text-emerald-700 dark:text-emerald-400" />
            ) : t.tone === "warning" || t.tone === "danger" ? (
              <AlertTriangle className="size-4 text-amber-700 dark:text-amber-400" />
            ) : (
              <Info className="size-4 text-[var(--accent)]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-[var(--text-primary)]">{t.title}</div>
            {t.description && (
              <div className="mt-0.5 text-[12px] text-[var(--text-secondary)] leading-snug">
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
