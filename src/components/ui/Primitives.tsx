import React, { useEffect } from "react"
import { ArrowDownRight, ArrowUpRight, X } from "lucide-react"
import { cn } from "../../lib/format"

export type BadgeTone = "success" | "danger" | "warning" | "info" | "neutral" | "accent"

const TONE_STYLES: Record<BadgeTone, string> = {
  success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-500/20",
  danger: "bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-1 ring-inset ring-rose-500/20",
  warning: "bg-amber-500/12 text-amber-800 dark:text-amber-300 ring-1 ring-inset ring-amber-500/25",
  info: "bg-sky-500/10 text-sky-700 dark:text-sky-300 ring-1 ring-inset ring-sky-500/20",
  accent: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 ring-1 ring-inset ring-indigo-500/20",
  neutral: "bg-slate-500/10 text-slate-600 dark:text-slate-300 ring-1 ring-inset ring-slate-500/15",
}

const DOT_STYLES: Record<BadgeTone, string> = {
  success: "bg-emerald-500",
  danger: "bg-rose-500",
  warning: "bg-amber-500",
  info: "bg-sky-500",
  accent: "bg-indigo-500",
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
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap",
        TONE_STYLES[tone],
        className
      )}
    >
      {dot && (
        <span className="relative flex size-1.5 shrink-0">
          {pulse && (
            <span
              className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-70", DOT_STYLES[tone])}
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
  color = "#4F46E5",
  height = 36,
  width = 112,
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
  const padY = 4
  const pts = data.map((v, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - padY - ((v - min) / span) * (height - padY * 2),
  }))

  let path = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i]
    const p1 = pts[i + 1]
    const cx = ((p0.x + p1.x) / 2).toFixed(1)
    path += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`
  }

  const areaPath = `${path} L ${width} ${height} L 0 ${height} Z`
  const gradId = `sp-${color.replace(/[^a-zA-Z0-9]/g, "")}-${data.length}-${Math.round(min)}`

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible shrink-0">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle
        cx={pts[pts.length - 1].x}
        cy={pts[pts.length - 1].y}
        r="2.8"
        fill={color}
      />
    </svg>
  )
}

export function MetricCard({
  label,
  value,
  subtext,
  delta,
  deltaPositive = true,
  icon,
  sparkData,
  sparkColor = "#4F46E5",
  accent = false,
  onClick,
}: {
  label: string
  value: string
  subtext: string
  delta?: string
  deltaPositive?: boolean
  icon: React.ReactNode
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
        "relative overflow-hidden rounded-[18px] p-5 transition-all flex flex-col justify-between gap-4",
        accent
          ? "bg-gradient-to-br from-[#4F46E5] via-[#4338CA] to-[#3730A3] text-white shadow-lg shadow-indigo-600/20"
          : "surface-card",
        onClick && "cursor-pointer surface-card-interactive hover:-translate-y-0.5"
      )}
    >
      {accent && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-10 size-36 rounded-full bg-white/12 blur-2xl"
        />
      )}
      <div className="relative flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-[13px] font-semibold tracking-[-0.01em]",
            accent ? "text-indigo-100" : "text-[var(--text-secondary)]"
          )}
        >
          {label}
        </span>
        <div
          className={cn(
            "flex size-9 items-center justify-center rounded-xl",
            accent
              ? "bg-white/15 text-white"
              : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
          )}
        >
          {icon}
        </div>
      </div>

      <div className="relative flex items-end justify-between gap-3">
        <div>
          <div
            className={cn(
              "text-[28px] font-bold leading-none tracking-[-0.03em] tabular-nums",
              accent ? "text-white" : "text-[var(--text-primary)]"
            )}
          >
            {value}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {delta && (
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11.5px] font-semibold tabular-nums",
                  accent
                    ? "bg-white/18 text-white"
                    : deltaPositive
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                )}
              >
                {deltaPositive ? (
                  <ArrowUpRight className="size-3" />
                ) : (
                  <ArrowDownRight className="size-3" />
                )}
                {delta}
              </span>
            )}
            <span
              className={cn(
                "text-[12px]",
                accent ? "text-indigo-100/85" : "text-[var(--text-muted)]"
              )}
            >
              {subtext}
            </span>
          </div>
        </div>
        {sparkData && (
          <Sparkline
            data={sparkData}
            color={accent ? "#C7D2FE" : sparkColor}
            width={88}
            height={34}
          />
        )}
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
    <div className="inline-flex shrink-0 flex-wrap items-center gap-1 rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-hairline)]">
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-all cursor-pointer",
              active
                ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs ring-1 ring-[var(--border-hairline)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            {opt.label}
            {opt.badge !== undefined && opt.badge > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[11px] font-bold tabular-nums",
                  active
                    ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                    : "bg-slate-500/15 text-[var(--text-muted)]"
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
  colorClass = "bg-indigo-500",
  heightClass = "h-2",
}: {
  pct: number
  colorClass?: string
  heightClass?: string
}) {
  const safe = Math.min(100, Math.max(0, pct))
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]", heightClass)}>
      <div
        className={cn("h-full rounded-full transition-all duration-500", colorClass)}
        style={{ width: `${safe}%` }}
      />
    </div>
  )
}

export function AvatarDot({
  name,
  color = "#4F46E5",
  size = "md",
}: {
  name: string
  color?: string
  size?: "sm" | "md" | "lg"
}) {
  const initials = name.slice(0, 2)
  const sz =
    size === "sm"
      ? "size-7 text-[11px]"
      : size === "lg"
      ? "size-10 text-[13px]"
      : "size-8 text-[12px]"
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-xs",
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
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />
      <aside className="animate-drawer relative z-10 flex h-full w-full max-w-[560px] flex-col bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {badge}
              <h3 className="text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)] truncate">
                {title}
              </h3>
            </div>
            {subtitle && (
              <p className="mt-1 text-[13px] text-[var(--text-muted)] truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="닫기"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-6 py-4">
            {footer}
          </div>
        )}
      </aside>
    </div>
  )
}
