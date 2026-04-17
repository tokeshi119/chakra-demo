import { isValidCalendarDateYmd } from './bookingValidation.js'

/** YYYY-MM-DD の翌日 00:00:00（date が不正な場合は null） */
export function nextDayStartIso(dateYmd: string): string | null {
  if (!isValidCalendarDateYmd(dateYmd)) {
    return null
  }
  const m = dateYmd.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) {
    return null
  }
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const dt = new Date(y, mo - 1, d)
  dt.setDate(dt.getDate() + 1)
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}T00:00:00`
}

/** 現在時刻を API と同じ形式のローカル文字列で返す */
export function nowLocalIso(): string {
  const n = new Date()
  const y = n.getFullYear()
  const mo = String(n.getMonth() + 1).padStart(2, '0')
  const d = String(n.getDate()).padStart(2, '0')
  const h = String(n.getHours()).padStart(2, '0')
  const mi = String(n.getMinutes()).padStart(2, '0')
  const s = String(n.getSeconds()).padStart(2, '0')
  return `${y}-${mo}-${d}T${h}:${mi}:${s}`
}
