import React, { useEffect } from "react"
import { X } from "lucide-react"
import { cn } from "../../lib/format"

export type BadgeTone = "success" | "danger" | "warning" | "info" | "neutral" | "accent"

/**
 * Quiet Stripe / Toss inline status label — NO pastel rectangle boxes!
 * Uses calm plain text + tiny 6px dot only when meaningful; red/amber stand out immediately on white.
 */
const TEXT_TONE: Record<BadgeTone, string> = {
  success: "text-[var(--text-secondary)]",
  danger: "text-[#e11d48] dark:text-[#fb7185] font-semibold",
  warning: "text-[#b45309] dark:text-[#fbbf24] font-medium",
  info: "text-[#2563eb] dark:text-[#60a5fa] font-medium",
  accent: "text-[#191f28] dark:text-[#f2f4f7] font-semibold",
  neutral: "text-[var(--text-muted)]",
}

const DOT_TONE: Record<BadgeTone, string> = {
  success: "bg-emerald-500",
  danger: "bg-[#e11d48] dark:bg-[#fb7185]",
  warning: "bg-amber-500",
  info: "bg-[#2563eb] dark:bg-[#60a5fa]",
  accent: "bg-[#191f28] dark:bg-[#f2f4f7]",
  neutral: "bg-slate-400",
}

export function StatusBadge({
  label,
  tone = "neutral",
  dot = true,
  pulse = false,
  className,
}: {
  label: string
  tone?: BadgeTone
  dot?: boolean
  pulse?: boolean
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-[12.5px] whitespace-nowrap leading-none",
        TEXT_TONE[tone],
        className
      )}
    >
      {dot && (
        <span className="relative flex size-1.5 shrink-0">
          {pulse && (
            <span
              className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-55", DOT_TONE[tone])}
            />
          )}
          <span className={cn("relative inline-flex size-1.5 rounded-full", DOT_TONE[tone])} />
        </span>
      )}
      {label}
    </span>
  )
}

export function Sparkline({
  data,
  color = "#2563EB",
  height = 24,
  width = 76,
}: {
  data: number[]
  color?: string
  height?: number
  width?: number
}) {
  if (data.length < 2) return null
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const padY = 3
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - padY - ((v - min) / span) * (height - padY * 2),
  }))
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ")

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible shrink-0">
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Unboxed Stripe / Toss Metric Block — pure typography, zero card border, zero icon clutter
 */
export function MetricCard({
  label,
  value,
  subtext,
  delta,
  deltaPositive = true,
  onClick,
}: {
  label: string
  value: string
  subtext: string
  delta?: string
  deltaPositive?: boolean
  icon?: React.ReactNode
  sparkData?: number[]
  sparkColor?: string
  accent?: boolean
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
      className={cn(
        "py-4 pr-4 flex flex-col justify-between gap-2 border-b border-[var(--border-hairline)]",
        onClick && "cursor-pointer group"
      )}
    >
      <span className="text-[13px] font-medium text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors">
        {label}
      </span>

      <div>
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="text-[30px] font-bold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
            {value}
          </span>
          {delta && (
            <span
              className={cn(
                "text-[12.5px] font-medium tabular-nums",
                deltaPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-[#e11d48] dark:text-[#fb7185]"
              )}
            >
              {delta}
            </span>
          )}
        </div>
        <div className="mt-2 text-[12.5px] text-[var(--text-muted)]">{subtext}</div>
      </div>
    </div>
  )
}

/**
 * Clean Stripe / Toss Underline Text Tabs — zero grey container box!
 */
export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; badge?: number }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="inline-flex shrink-0 flex-wrap items-center gap-4 border-b border-[var(--border-hairline)]">
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative -mb-px inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap pb-2 text-[13px] transition-colors cursor-pointer",
              active
                ? "font-semibold text-[var(--text-primary)] border-b-2 border-[var(--text-primary)]"
                : "font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] border-b-2 border-transparent"
            )}
          >
            {opt.label}
            {opt.badge !== undefined && opt.badge > 0 && (
              <span className="font-mono text-[11.5px] text-[var(--text-muted)] tabular-nums">
                {opt.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Ultra-thin 3px subtle progress track (used sparingly only for true quota/mix visuals) */
export function ProgressBar({
  pct,
  colorClass = "bg-[#191f28] dark:bg-[#e5e7eb]",
  heightClass = "h-[3px]",
}: {
  pct: number
  colorClass?: string
  heightClass?: string
}) {
  const safe = Math.min(100, Math.max(0, pct))
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-[var(--border-hairline)]", heightClass)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", colorClass)}
        style={{ width: `${safe}%` }}
      />
    </div>
  )
}

/** Minimal neutral monochrome initials — zero rainbow avatar soup */
export function AvatarDot({
  name,
  size = "md",
}: {
  name: string
  color?: string
  size?: "sm" | "md" | "lg"
}) {
  const initials = name.slice(0, 2)
  const sz =
    size === "sm"
      ? "size-6 text-[10.5px]"
      : size === "lg"
      ? "size-9 text-[12.5px]"
      : "size-7 text-[11px]"
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] font-semibold border border-[var(--border-hairline)]",
        sz
      )}
    >
      {initials}
    </span>
  )
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  badge,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  badge?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/25 transition-opacity" onClick={onClose} />
      <aside className="animate-drawer relative z-10 flex h-full w-full max-w-[520px] flex-col bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-7 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)] truncate">
                {title}
              </h3>
              {badge}
            </div>
            {subtitle && (
              <p className="mt-1 text-[13px] text-[var(--text-muted)] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-7 py-6">{children}</div>

        {footer && (
          <div className="border-t border-[var(--border-hairline)] px-7 py-4">
            {footer}
          </div>
        )}
      </aside>
    </div>
  )
}
