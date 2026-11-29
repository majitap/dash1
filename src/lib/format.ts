export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString("ko-KR")
}

export function fmtPct(n: number, digits = 1): string {
  return `${n.toFixed(digits)}%`
}

export function fmtDuration(sec: number): string {
  if (sec < 60) return `${Math.round(sec)}초`
  const m = Math.floor(sec / 60)
  const s = Math.round(sec % 60)
  if (m < 60) return s > 0 ? `${m}분 ${s}초` : `${m}분`
  const h = Math.floor(m / 60)
  const rm = m % 60
  return rm > 0 ? `${h}시간 ${rm}분` : `${h}시간`
}

export function fmtMinutes(min: number): string {
  if (min < 1) return `${Math.round(min * 60)}초`
  if (min < 60) return `${min.toFixed(1)}분`
  const h = Math.floor(min / 60)
  const m = Math.round(min % 60)
  return m > 0 ? `${h}시간 ${m}분` : `${h}시간`
}

export function fmtSizeMb(mb: number): string {
  if (mb >= 1024 * 1024) return `${(mb / (1024 * 1024)).toFixed(2)} TB`
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`
  return `${Math.round(mb)} MB`
}

export function fmtRelativeTime(minutesAgo: number): string {
  if (minutesAgo < 1) return "방금 전"
  if (minutesAgo < 60) return `${Math.floor(minutesAgo)}분 전`
  const hours = Math.floor(minutesAgo / 60)
  if (hours < 24) return `${hours}시간 전`
  const days = Math.floor(hours / 24)
  return `${days}일 전`
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ")
}
