import Database from 'better-sqlite3'
import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { db } from '../db.js'
import { bookingIntervalsOverlap, isValidCalendarDateYmd, parseLocalBookingDatetime } from '../lib/bookingValidation.js'
import { nextDayStartIso } from '../lib/time.js'
import { ErrorSchema } from '../schemas/common.js'
import {
  BookingMutationResponseSchema,
  BookingsListResponseSchema,
  CreateBookingRequestSchema,
  DeleteBookingResponseSchema,
  UpdateBookingRequestSchema,
} from '../schemas/booking.js'
import type { AuthVariables } from '../middleware/jwtAuth.js'

const Tag = 'Bookings'

type BookingRow = {
  id: number
  room_id: number
  user_id: number
  title: string
  start_at: string
  end_at: string
  created_at: string
}

function mapBookingWithRelations(row: {
  id: number
  room_id: number
  user_id: number
  title: string
  start_at: string
  end_at: string
  created_at: string
  uid: number
  login_id: string
  uname: string
  rid: number
  floor: string
  rname: string
}) {
  return {
    id: row.id,
    room_id: row.room_id,
    user_id: row.user_id,
    title: row.title,
    start_at: row.start_at,
    end_at: row.end_at,
    created_at: row.created_at,
    user: { id: row.uid, login_id: row.login_id, name: row.uname },
    room: { id: row.rid, floor: row.floor, name: row.rname },
  }
}

function roomExists(roomId: number): boolean {
  const row = db.prepare(`SELECT 1 AS x FROM rooms WHERE id = ?`).get(roomId) as { x: number } | undefined
  return row !== undefined
}

function isSqliteForeignKeyError(e: unknown): boolean {
  return e instanceof Database.SqliteError && e.code === 'SQLITE_CONSTRAINT_FOREIGNKEY'
}

function hasRoomOverlap(
  roomId: number,
  startAt: string,
  endAt: string,
  excludeBookingId: number | null
): boolean {
  const rows = (
    excludeBookingId !== null
      ? db
          .prepare(`SELECT id, start_at, end_at FROM bookings WHERE room_id = ? AND id != ?`)
          .all(roomId, excludeBookingId)
      : db.prepare(`SELECT id, start_at, end_at FROM bookings WHERE room_id = ?`).all(roomId)
  ) as BookingRow[]

  for (const r of rows) {
    if (bookingIntervalsOverlap(startAt, endAt, r.start_at, r.end_at)) {
      return true
    }
  }
  return false
}

export function registerBookingsRoutes(app: OpenAPIHono<{ Variables: AuthVariables }>) {
  const listRoute = createRoute({
    method: 'get',
    path: '/api/bookings',
    tags: [Tag],
    summary: '指定日の予約一覧',
    security: [{ bearerAuth: [] }],
    request: {
      query: z.object({
        date: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .refine(isValidCalendarDateYmd, {
            message: '日付が不正です（存在しない日付です）',
          }),
      }),
    },
    responses: {
      200: {
        description: '成功',
        content: {
          'application/json': {
            schema: BookingsListResponseSchema,
          },
        },
      },
      400: {
        description: 'クエリ不正',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
      401: {
        description: '未認証',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
    },
  })

  app.openapi(listRoute, async (c) => {
    const { date } = c.req.valid('query')
    const dayStart = `${date}T00:00:00`
    const dayEndEx = nextDayStartIso(date)
    if (dayEndEx === null) {
      return c.json({ error: '日付が不正です' }, 400)
    }
    const rows = db
      .prepare(
         `SELECT b.id, b.room_id, b.user_id, b.title, b.start_at, b.end_at, b.created_at,
                u.id as uid, u.login_id, u.name as uname,
                r.id as rid, r.floor, r.name as rname
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.start_at < ? AND b.end_at > ?
         ORDER BY b.start_at ASC`
      )
      .all(dayEndEx, dayStart) as {
      id: number
      room_id: number
      user_id: number
      title: string
      start_at: string
      end_at: string
      created_at: string
      uid: number
      login_id: string
      uname: string
      rid: number
      floor: string
      rname: string
    }[]

    // SQLite のカラムエイリアス: u.name は r.name と衝突しうるので uid 側は login_id のみにしたが uname を使う
    const bookings = rows.map((row) => mapBookingWithRelations(row))
    return c.json({ bookings }, 200)
  })

  const createRouteDef = createRoute({
    method: 'post',
    path: '/api/bookings',
    tags: [Tag],
    summary: '予約作成',
    security: [{ bearerAuth: [] }],
    request: {
      body: {
        content: {
          'application/json': {
            schema: CreateBookingRequestSchema,
          },
        },
        required: true,
      },
    },
    responses: {
      201: {
        description: '作成',
        content: {
          'application/json': {
            schema: BookingMutationResponseSchema,
          },
        },
      },
      400: {
        description: '重複など',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
      401: {
        description: '未認証',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
    },
  })

  app.openapi(createRouteDef, async (c) => {
    const userId = c.get('userId')
    const body = c.req.valid('json')
    const startDt = parseLocalBookingDatetime(body.start_at)
    const endDt = parseLocalBookingDatetime(body.end_at)
    if (!startDt || !endDt || startDt.getTime() >= endDt.getTime()) {
      return c.json({ error: '終了時刻は開始時刻より後である必要があります' }, 400)
    }
    if (!roomExists(body.room_id)) {
      return c.json({ error: '指定された会議室が見つかりません' }, 400)
    }
    if (hasRoomOverlap(body.room_id, body.start_at, body.end_at, null)) {
      return c.json({ error: 'この時間帯は既に予約が入っています' }, 400)
    }
    let newId: number
    try {
      const info = db
        .prepare(
          `INSERT INTO bookings (room_id, user_id, title, start_at, end_at)
           VALUES (@room_id, @user_id, @title, @start_at, @end_at)`
        )
        .run({
          room_id: body.room_id,
          user_id: userId,
          title: body.title,
          start_at: body.start_at,
          end_at: body.end_at,
        })
      newId = Number(info.lastInsertRowid)
    } catch (e) {
      if (isSqliteForeignKeyError(e)) {
        return c.json({ error: '会議室またはユーザー情報が無効です' }, 400)
      }
      throw e
    }
    const row = db
      .prepare(
        `SELECT b.id, b.room_id, b.user_id, b.title, b.start_at, b.end_at, b.created_at,
                u.id as uid, u.login_id, u.name as uname,
                r.id as rid, r.floor, r.name as rname
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.id = ?`
      )
      .get(newId) as {
      id: number
      room_id: number
      user_id: number
      title: string
      start_at: string
      end_at: string
      created_at: string
      uid: number
      login_id: string
      uname: string
      rid: number
      floor: string
      rname: string
    }
    return c.json({ booking: mapBookingWithRelations(row) }, 201)
  })

  const bookingIdParam = z.object({
    id: z.coerce.number().int().positive().openapi({
      param: {
        name: 'id',
        in: 'path',
      },
      example: 1,
    }),
  })

  const updateRouteDef = createRoute({
    method: 'put',
    path: '/api/bookings/{id}',
    tags: [Tag],
    summary: '予約更新（本人のみ）',
    security: [{ bearerAuth: [] }],
    request: {
      params: bookingIdParam,
      body: {
        content: {
          'application/json': {
            schema: UpdateBookingRequestSchema,
          },
        },
        required: true,
      },
    },
    responses: {
      200: {
        description: '成功',
        content: {
          'application/json': {
            schema: BookingMutationResponseSchema,
          },
        },
      },
      400: {
        description: '重複など',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
      401: {
        description: '未認証',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
      404: {
        description: '見つからない・権限なし',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
    },
  })

  app.openapi(updateRouteDef, async (c) => {
    const userId = c.get('userId')
    const { id } = c.req.valid('param')
    const body = c.req.valid('json')
    const startDt = parseLocalBookingDatetime(body.start_at)
    const endDt = parseLocalBookingDatetime(body.end_at)
    if (!startDt || !endDt || startDt.getTime() >= endDt.getTime()) {
      return c.json({ error: '終了時刻は開始時刻より後である必要があります' }, 400)
    }
    const existing = db
      .prepare(`SELECT id, user_id FROM bookings WHERE id = ?`)
      .get(id) as { id: number; user_id: number } | undefined
    if (!existing || existing.user_id !== userId) {
      return c.json({ error: '予約が見つからないか、更新する権限がありません' }, 404)
    }
    if (!roomExists(body.room_id)) {
      return c.json({ error: '指定された会議室が見つかりません' }, 400)
    }
    if (hasRoomOverlap(body.room_id, body.start_at, body.end_at, id)) {
      return c.json({ error: 'この時間帯は既に予約が入っています' }, 400)
    }
    try {
      db.prepare(
        `UPDATE bookings SET room_id = @room_id, title = @title, start_at = @start_at, end_at = @end_at
         WHERE id = @id AND user_id = @user_id`
      ).run({
        id,
        user_id: userId,
        room_id: body.room_id,
        title: body.title,
        start_at: body.start_at,
        end_at: body.end_at,
      })
    } catch (e) {
      if (isSqliteForeignKeyError(e)) {
        return c.json({ error: '会議室またはユーザー情報が無効です' }, 400)
      }
      throw e
    }
    const row = db
      .prepare(
        `SELECT b.id, b.room_id, b.user_id, b.title, b.start_at, b.end_at, b.created_at,
                u.id as uid, u.login_id, u.name as uname,
                r.id as rid, r.floor, r.name as rname
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         JOIN rooms r ON r.id = b.room_id
         WHERE b.id = ?`
      )
      .get(id) as {
      id: number
      room_id: number
      user_id: number
      title: string
      start_at: string
      end_at: string
      created_at: string
      uid: number
      login_id: string
      uname: string
      rid: number
      floor: string
      rname: string
    }
    return c.json({ booking: mapBookingWithRelations(row) }, 200)
  })

  const deleteRouteDef = createRoute({
    method: 'delete',
    path: '/api/bookings/{id}',
    tags: [Tag],
    summary: '予約削除（本人のみ）',
    security: [{ bearerAuth: [] }],
    request: {
      params: bookingIdParam,
    },
    responses: {
      200: {
        description: '成功',
        content: {
          'application/json': {
            schema: DeleteBookingResponseSchema,
          },
        },
      },
      401: {
        description: '未認証',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
      404: {
        description: '見つからない・権限なし',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
    },
  })

  app.openapi(deleteRouteDef, async (c) => {
    const userId = c.get('userId')
    const { id } = c.req.valid('param')
    const existing = db
      .prepare(`SELECT id, user_id FROM bookings WHERE id = ?`)
      .get(id) as { id: number; user_id: number } | undefined
    if (!existing || existing.user_id !== userId) {
      return c.json({ error: '予約が見つからないか、削除する権限がありません' }, 404)
    }
    db.prepare(`DELETE FROM bookings WHERE id = ? AND user_id = ?`).run(id, userId)
    return c.json({ ok: true as const }, 200)
  })
}
