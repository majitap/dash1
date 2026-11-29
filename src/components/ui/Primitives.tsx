import React, { useEffect } from "react"
import { X } from "lucide-react"
import { cn } from "../../lib/format"

export type BadgeTone = "success" | "danger" | "warning" | "info" | "neutral" | "accent"

const TEXT_TONE: Record<BadgeTone, string> = {
  success: "text-[var(--text-secondary)]",
  danger: "text-[#dc2626] dark:text-[#f87171] font-semibold",
  warning: "text-[#d97706] dark:text-[#fbbf24] font-medium",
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
        "inline-flex items-center gap-2 text-[13px] whitespace-nowrap leading-none",
        TEXT_TONE[tone],
        className
      )}
    >
      {dot && (
        <span className="relative flex size-2 shrink-0">
          {pulse && (
            <span
              className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-55", DOT_TONE[tone])}
            />
          )}
          <span className={cn("relative inline-flex size-2 rounded-full", DOT_TONE[tone])} />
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
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible shrink-0 text-[var(--text-secondary)]">
      <path d={d} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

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
        "surface-card p-5 flex flex-col justify-between gap-3",
        onClick && "cursor-pointer surface-card-interactive hover:bg-[var(--bg-hover)]/60"
      )}
    >
      <span className="text-[13.5px] font-medium text-[var(--text-secondary)]">{label}</span>
      <div>
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
            {value}
          </span>
          {delta && (
            <span
              className={cn(
                "font-mono text-[13px] font-medium tabular-nums",
                deltaPositive
                  ? "text-[#16a34a] dark:text-[#22c55e]"
                  : "text-[#dc2626] dark:text-[#f87171]"
              )}
            >
              {delta}
            </span>
          )}
        </div>
        <div className="mt-2 text-[13px] text-[var(--text-muted)] truncate">{subtext}</div>
      </div>
    </div>
  )
}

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
    <div className="inline-flex shrink-0 flex-wrap items-center rounded-[7px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 gap-0.5">
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[5px] px-3 py-1.5 text-[13px] transition-colors cursor-pointer",
              active
                ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold shadow-[0_0_0_1px_var(--border-hairline)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-normal"
            )}
          >
            {opt.label}
            {opt.badge !== undefined && opt.badge > 0 && (
              <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                {opt.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Clean full-width top-level hub tab bar (Linear / Vercel style underline tabs) */
export function HubTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: T; label: string; count?: number }[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-[var(--border-hairline)]">
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={cn(
              "relative -mb-px inline-flex shrink-0 items-center gap-2 whitespace-nowrap pb-3 text-[14.5px] transition-colors cursor-pointer border-b-2",
              active
                ? "border-[var(--text-primary)] text-[var(--text-primary)] font-semibold"
                : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)] font-medium"
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                {tab.count}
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
  heightClass = "h-[4px]",
}: {
  pct: number
  colorClass?: string
  heightClass?: string
}) {
  const safe = Math.min(100, Math.max(0, pct))
  return (
    <div className={cn("w-full overflow-hidden rounded-[2px] bg-[var(--border-hairline)]", heightClass)}>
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
      ? "size-6 text-[11px]"
      : size === "lg"
      ? "size-9 text-[13px]"
      : "size-7 text-[11.5px]"
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[5px] bg-[var(--bg-subtle)] text-[var(--text-secondary)] font-medium border border-[var(--border-hairline)]",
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
      <aside className="animate-drawer relative z-10 flex h-full w-full max-w-[540px] flex-col bg-[var(--bg-surface)] border-l border-[var(--border-hairline)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)] truncate">
                {title}
              </h3>
              {badge}
            </div>
            {subtitle && (
              <p className="mt-1 font-mono text-[13px] text-[var(--text-muted)] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-6 py-4">
            {footer}
          </div>
        )}
      </aside>
    </div>
  )
}
