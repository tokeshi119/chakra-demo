/** タイムライン表示（8:00–20:00、30 分刻み） */
export const DAY_START_HOUR = 8
export const DAY_END_HOUR = 20
export const SLOT_MINUTES = 30

export const SLOT_COUNT = ((DAY_END_HOUR - DAY_START_HOUR) * 60) / SLOT_MINUTES

export function formatDateYmd(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 当日 0 時の Date */
export function parseYmdLocal(ymd: string): Date {
  const [y, mo, d] = ymd.split('-').map(Number)
  return new Date(y!, mo! - 1, d!)
}

export function addDaysYmd(ymd: string, delta: number): string {
  const d = parseYmdLocal(ymd)
  d.setDate(d.getDate() + delta)
  return formatDateYmd(d)
}

/** ローカル日付の ISO 風文字列（API と同形式） */
export function toLocalIso(ymd: string, hour: number, minute: number): string {
  const h = String(hour).padStart(2, '0')
  const mi = String(minute).padStart(2, '0')
  return `${ymd}T${h}:${mi}:00`
}

/** 予約の開始・終了からスロットインデックス [start, end) を求める（その日の表示範囲にクリップ） */
export function bookingSlotRange(
  dateYmd: string,
  startAt: string,
  endAt: string
): { start: number; end: number } | null {
  const dayStart = `${dateYmd}T${String(DAY_START_HOUR).padStart(2, '0')}:00:00`
  const dayEnd = `${dateYmd}T${String(DAY_END_HOUR).padStart(2, '0')}:00:00`
  if (startAt >= dayEnd || endAt <= dayStart) {
    return null
  }
  const effStart = startAt < dayStart ? dayStart : startAt
  const effEnd = endAt > dayEnd ? dayEnd : endAt

  const startM = parseLocalMinutes(effStart)
  const endM = parseLocalMinutes(effEnd)
  if (startM === null || endM === null || endM <= startM) {
    return null
  }
  const base = DAY_START_HOUR * 60
  const startSlot = Math.max(0, Math.floor((startM - base) / SLOT_MINUTES))
  const endSlot = Math.min(SLOT_COUNT, Math.ceil((endM - base) / SLOT_MINUTES))
  if (endSlot <= startSlot) {
    return null
  }
  return { start: startSlot, end: endSlot }
}

function parseLocalMinutes(iso: string): number | null {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/)
  if (!m) {
    return null
  }
  const hh = Number(m[4])
  const mi = Number(m[5])
  return hh * 60 + mi
}

export function slotLabel(slotIndex: number): string {
  const base = DAY_START_HOUR * 60 + slotIndex * SLOT_MINUTES
  const h = Math.floor(base / 60)
  const mi = base % 60
  return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`
}

/** API の start_at からスロット番号（開始） */
export function slotIndexFromIso(iso: string): number {
  const m = iso.match(/T(\d{2}):(\d{2}):/)
  if (!m) {
    return 0
  }
  const mins = Number(m[1]) * 60 + Number(m[2])
  return Math.floor((mins - DAY_START_HOUR * 60) / SLOT_MINUTES)
}

/** API の end_at（区間終端）から排他的終了スロット番号 */
export function endExclusiveSlotFromIso(iso: string): number {
  const m = iso.match(/T(\d{2}):(\d{2}):/)
  if (!m) {
    return 1
  }
  const mins = Number(m[1]) * 60 + Number(m[2])
  return Math.round((mins - DAY_START_HOUR * 60) / SLOT_MINUTES)
}
