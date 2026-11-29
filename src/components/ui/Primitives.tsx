import React, { useEffect } from "react"
import { X } from "lucide-react"
import { cn } from "../../lib/format"

export type BadgeTone = "success" | "danger" | "warning" | "info" | "neutral" | "accent"

/**
 * Pure Linear / Vercel inline semantic status — zero pastel pill boxes.
 */
const TEXT_TONE: Record<BadgeTone, string> = {
  success: "text-[var(--text-secondary)]",
  danger: "text-[#dc2626] dark:text-[#ef4444] font-medium",
  warning: "text-[#d97706] dark:text-[#f59e0b] font-medium",
  info: "text-[var(--text-primary)] font-medium",
  accent: "text-[var(--text-primary)] font-medium",
  neutral: "text-[var(--text-muted)]",
}

const DOT_TONE: Record<BadgeTone, string> = {
  success: "bg-[#16a34a] dark:bg-[#22c55e]",
  danger: "bg-[#dc2626] dark:bg-[#ef4444]",
  warning: "bg-[#d97706] dark:bg-[#f59e0b]",
  info: "bg-[var(--text-primary)]",
  accent: "bg-[var(--text-primary)]",
  neutral: "bg-[var(--text-muted)]",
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
        "inline-flex items-center gap-1.5 text-[12px] whitespace-nowrap leading-none",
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
  color = "currentColor",
  height = 24,
  width = 74,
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
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible shrink-0 text-[var(--text-secondary)]">
      <path d={d} fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Vercel Observability Metric Cell — flat monochrome bordered panel, zero icons/gradients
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
        "surface-card p-4 flex flex-col justify-between gap-2.5",
        onClick && "cursor-pointer surface-card-interactive hover:bg-[var(--bg-hover)]/60"
      )}
    >
      <span className="text-[12px] font-medium text-[var(--text-muted)]">{label}</span>
      <div>
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="font-mono text-[24px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
            {value}
          </span>
          {delta && (
            <span
              className={cn(
                "font-mono text-[11.5px] font-medium tabular-nums",
                deltaPositive
                  ? "text-[#16a34a] dark:text-[#22c55e]"
                  : "text-[#dc2626] dark:text-[#ef4444]"
              )}
            >
              {delta}
            </span>
          )}
        </div>
        <div className="mt-1.5 text-[12px] text-[var(--text-muted)] truncate">{subtext}</div>
      </div>
    </div>
  )
}

/**
 * Vercel / Linear Hairline Segmented Switch — monochrome crisp 1px border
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
    <div className="inline-flex shrink-0 flex-wrap items-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5">
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] px-2.5 py-1 text-[12px] transition-colors cursor-pointer",
              active
                ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium shadow-[0_0_0_1px_var(--border-hairline)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)] font-normal"
            )}
          >
            {opt.label}
            {opt.badge !== undefined && opt.badge > 0 && (
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {opt.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function ProgressBar({
  pct,
  colorClass = "bg-[var(--text-primary)]",
  heightClass = "h-[3px]",
}: {
  pct: number
  colorClass?: string
  heightClass?: string
}) {
  const safe = Math.min(100, Math.max(0, pct))
  return (
    <div className={cn("w-full overflow-hidden rounded-[1px] bg-[var(--border-hairline)]", heightClass)}>
      <div
        className={cn("h-full transition-all duration-500", colorClass)}
        style={{ width: `${safe}%` }}
      />
    </div>
  )
}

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
      ? "size-5 text-[10px]"
      : size === "lg"
      ? "size-8 text-[12px]"
      : "size-6 text-[10.5px]"
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[4px] bg-[var(--bg-subtle)] text-[var(--text-secondary)] font-medium border border-[var(--border-hairline)]",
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
      <div className="fixed inset-0 bg-black/50 transition-opacity" onClick={onClose} />
      <aside className="animate-drawer relative z-10 flex h-full w-full max-w-[520px] flex-col bg-[var(--bg-surface)] border-l border-[var(--border-hairline)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--text-primary)] truncate">
                {title}
              </h3>
              {badge}
            </div>
            {subtitle && (
              <p className="mt-1 font-mono text-[12px] text-[var(--text-muted)] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 shrink-0 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-6 py-3.5">
            {footer}
          </div>
        )}
      </aside>
    </div>
  )
}
