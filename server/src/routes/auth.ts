import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import bcrypt from 'bcryptjs'
import { sign } from 'hono/jwt'
import { db } from '../db.js'
import { JWT_EXPIRES_SEC, getJwtSecret } from '../config.js'
import { nowLocalIso } from '../lib/time.js'
import {
  AuthMeResponseSchema,
  LoginRequestSchema,
  LoginResponseSchema,
} from '../schemas/user.js'
import { ErrorSchema } from '../schemas/common.js'
import type { AuthVariables } from '../middleware/jwtAuth.js'

const Tag = 'Auth'

export function registerAuthRoutes(app: OpenAPIHono<{ Variables: AuthVariables }>) {
  const loginRoute = createRoute({
    method: 'post',
    path: '/api/auth/login',
    tags: [Tag],
    summary: 'ログイン',
    request: {
      body: {
        content: {
          'application/json': {
            schema: LoginRequestSchema,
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
            schema: LoginResponseSchema,
          },
        },
      },
      401: {
        description: '認証失敗',
        content: {
          'application/json': {
            schema: ErrorSchema,
          },
        },
      },
    },
  })

  app.openapi(loginRoute, async (c) => {
    const { login_id, password } = c.req.valid('json')
    const row = db
      .prepare(`SELECT id, login_id, name, password_hash, created_at FROM users WHERE login_id = ?`)
      .get(login_id) as
      | { id: number; login_id: string; name: string; password_hash: string; created_at: string }
      | undefined
    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      return c.json({ error: 'ログイン ID またはパスワードが正しくありません' }, 401)
    }
    const token = await sign(
      {
        sub: String(row.id),
        exp: Math.floor(Date.now() / 1000) + JWT_EXPIRES_SEC,
      },
      getJwtSecret(),
      'HS256'
    )
    return c.json(
      {
        token,
        user: {
          id: row.id,
          login_id: row.login_id,
          name: row.name,
          created_at: row.created_at,
        },
      },
      200
    )
  })

  const meRoute = createRoute({
    method: 'get',
    path: '/api/auth/me',
    tags: [Tag],
    summary: '自分の情報と現在地',
    security: [{ bearerAuth: [] }],
    responses: {
      200: {
        description: '成功',
        content: {
          'application/json': {
            schema: AuthMeResponseSchema,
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

  app.openapi(meRoute, async (c) => {
    const userId = c.get('userId')
    const user = db
      .prepare(`SELECT id, login_id, name, created_at FROM users WHERE id = ?`)
      .get(userId) as { id: number; login_id: string; name: string; created_at: string } | undefined
    if (!user) {
      return c.json({ error: 'ユーザーが見つかりません' }, 401)
    }
    const now = nowLocalIso()
    const loc = db
      .prepare(
        `SELECT r.id as room_id, r.floor, r.name
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.user_id = ? AND b.start_at <= ? AND b.end_at > ?
         ORDER BY b.start_at DESC
         LIMIT 1`
      )
      .get(userId, now, now) as { room_id: number; floor: string; name: string } | undefined

    return c.json(
      {
        user,
        current_location: loc
          ? { room_id: loc.room_id, floor: loc.floor, name: loc.name }
          : null,
      },
      200
    )
  })
}
