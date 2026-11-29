import React, { useEffect } from "react"
import { ArrowDownRight, ArrowUpRight, X } from "lucide-react"
import { cn } from "../../lib/format"

export type BadgeTone = "success" | "danger" | "warning" | "info" | "neutral" | "accent"

const TONE_STYLES: Record<BadgeTone, string> = {
  success: "bg-emerald-700/10 text-emerald-800 dark:bg-emerald-400/12 dark:text-emerald-300 border border-emerald-700/18 dark:border-emerald-400/20",
  danger: "bg-rose-700/10 text-rose-800 dark:bg-rose-400/14 dark:text-rose-300 border border-rose-700/20 dark:border-rose-400/22",
  warning: "bg-amber-700/10 text-amber-900 dark:bg-amber-400/14 dark:text-amber-300 border border-amber-700/20 dark:border-amber-400/22",
  info: "bg-[#1e4b7a]/10 text-[#1e4b7a] dark:bg-[#5d95ce]/14 dark:text-[#93c0ee] border border-[#1e4b7a]/18 dark:border-[#5d95ce]/25",
  accent: "bg-[#d94e1f]/10 text-[#b83f16] dark:bg-[#e86335]/14 dark:text-[#f59c7d] border border-[#d94e1f]/20 dark:border-[#e86335]/25",
  neutral: "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)]",
}

const DOT_STYLES: Record<BadgeTone, string> = {
  success: "bg-emerald-600 dark:bg-emerald-400",
  danger: "bg-rose-600 dark:bg-rose-400",
  warning: "bg-amber-600 dark:bg-amber-400",
  info: "bg-[#1e4b7a] dark:bg-[#5d95ce]",
  accent: "bg-[#d94e1f] dark:bg-[#e86335]",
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
        "inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap leading-snug",
        TONE_STYLES[tone],
        className
      )}
    >
      {dot && (
        <span className="relative flex size-1.5 shrink-0">
          {pulse && (
            <span
              className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", DOT_STYLES[tone])}
            />
          )}
          <span className={cn("relative inline-flex size-1.5 rounded-full", DOT_STYLES[tone])} />
        </span>
      )}
      {label}
    </span>
  )
}

export function Sparkline({
  data,
  color = "#1E4B7A",
  height = 28,
  width = 88,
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
      <path d={d} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="2.2" fill={color} />
    </svg>
  )
}

/** Flat, restrained operational KPI cell — zero purple gradients, zero decorative icon boxes */
export function MetricCard({
  label,
  value,
  subtext,
  delta,
  deltaPositive = true,
  icon,
  accent = false,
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
        "surface-card p-4 sm:p-5 flex flex-col justify-between gap-3",
        accent && "border-t-2 border-t-[var(--brand-ember)]",
        onClick && "cursor-pointer surface-card-interactive"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-[var(--text-secondary)] truncate">
          {label}
        </span>
        {icon && <span className="text-[var(--text-muted)] shrink-0">{icon}</span>}
      </div>

      <div>
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="text-[26px] font-semibold leading-none tracking-[-0.025em] text-[var(--text-primary)] tabular-nums">
            {value}
          </span>
          {delta && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 text-[12px] font-medium tabular-nums",
                deltaPositive
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-rose-700 dark:text-rose-400"
              )}
            >
              {deltaPositive ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
              {delta}
            </span>
          )}
        </div>
        <div className="mt-1.5 text-[12px] text-[var(--text-muted)] truncate">{subtext}</div>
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
    <div className="inline-flex shrink-0 flex-wrap items-center gap-0.5 rounded-[6px] bg-[var(--bg-subtle)] p-0.5 border border-[var(--border-hairline)]">
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[4px] px-2.5 py-1 text-[12.5px] font-medium transition-colors cursor-pointer",
              active
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            {opt.label}
            {opt.badge !== undefined && opt.badge > 0 && (
              <span
                className={cn(
                  "rounded-[3px] px-1 text-[11px] font-mono font-semibold tabular-nums",
                  active
                    ? "bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                    : "text-[var(--text-muted)]"
                )}
              >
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
  colorClass = "bg-[#1e4b7a] dark:bg-[#5d95ce]",
  heightClass = "h-1.5",
}: {
  pct: number
  colorClass?: string
  heightClass?: string
}) {
  const safe = Math.min(100, Math.max(0, pct))
  return (
    <div className={cn("w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]", heightClass)}>
      <div
        className={cn("h-full rounded-[2px] transition-all duration-500", colorClass)}
        style={{ width: `${safe}%` }}
      />
    </div>
  )
}

export function AvatarDot({
  name,
  color = "#1E4B7A",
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
        "inline-flex shrink-0 items-center justify-center rounded-[5px] font-semibold text-white",
        sz
      )}
      style={{ backgroundColor: color }}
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
      <div
        className="fixed inset-0 bg-black/35 transition-opacity"
        onClick={onClose}
      />
      <aside className="animate-drawer relative z-10 flex h-full w-full max-w-[540px] flex-col bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {badge}
              <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--text-primary)] truncate">
                {title}
              </h3>
            </div>
            {subtitle && (
              <p className="mt-1 text-[12.5px] text-[var(--text-muted)] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-7 shrink-0 items-center justify-center rounded-[5px] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 px-6 py-3.5">
            {footer}
          </div>
        )}
      </aside>
    </div>
  )
}
