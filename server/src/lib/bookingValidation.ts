/**
 * 予約 API 用: ローカル日時文字列の検証と比較（YYYY-MM-DDTHH:mm:ss）
 */

const LOCAL_DATETIME_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/

/** カレンダー上実在する日付か（クエリ date=YYYY-MM-DD 用） */
export function isValidCalendarDateYmd(ymd: string): boolean {
  const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!m) {
    return false
  }
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const dt = new Date(y, mo - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d
}

/**
 * YYYY-MM-DDTHH:mm:ss をパースし、不正日時（例: 2/31）や範囲外時刻は null
 */
export function parseLocalBookingDatetime(s: string): Date | null {
  const m = s.match(LOCAL_DATETIME_RE)
  if (!m) {
    return null
  }
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  const hh = Number(m[4])
  const mi = Number(m[5])
  const ss = Number(m[6])
  if (hh > 23 || mi > 59 || ss > 59) {
    return null
  }
  const dt = new Date(y, mo - 1, d, hh, mi, ss)
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) {
    return null
  }
  if (dt.getHours() !== hh || dt.getMinutes() !== mi || dt.getSeconds() !== ss) {
    return null
  }
  return dt
}

/** 同一部屋の予約区間が重なるか（半開区間 [start, end)） */
export function bookingIntervalsOverlap(
  newStart: string,
  newEnd: string,
  existingStart: string,
  existingEnd: string
): boolean {
  const a = parseLocalBookingDatetime(newStart)
  const b = parseLocalBookingDatetime(newEnd)
  const c = parseLocalBookingDatetime(existingStart)
  const d = parseLocalBookingDatetime(existingEnd)
  if (!a || !b || !c || !d) {
    return false
  }
  const ns = a.getTime()
  const ne = b.getTime()
  const os = c.getTime()
  const oe = d.getTime()
  return ns < oe && os < ne
}
