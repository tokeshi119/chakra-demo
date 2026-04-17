import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import bcrypt from 'bcryptjs'
import { db } from '../db.js'
import { ErrorSchema } from '../schemas/common.js'
import { UpdateProfileRequestSchema, UserPublicSchema } from '../schemas/user.js'
import type { AuthVariables } from '../middleware/jwtAuth.js'

const Tag = 'Users'

export function registerUsersRoutes(app: OpenAPIHono<{ Variables: AuthVariables }>) {
  const route = createRoute({
    method: 'put',
    path: '/api/users/me',
    tags: [Tag],
    summary: 'プロフィール更新（完全置換・パスワードは空なら据え置き）',
    security: [{ bearerAuth: [] }],
    request: {
      body: {
        content: {
          'application/json': {
            schema: UpdateProfileRequestSchema,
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
            schema: UserPublicSchema,
          },
        },
      },
      400: {
        description: 'バリデーションまたは重複',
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

  app.openapi(route, async (c) => {
    const userId = c.get('userId')
    const body = c.req.valid('json')
    const other = db
      .prepare(`SELECT id FROM users WHERE login_id = ? AND id != ?`)
      .get(body.login_id, userId) as { id: number } | undefined
    if (other) {
      return c.json({ error: 'このログイン ID は既に使われています' }, 400)
    }

    const current = db
      .prepare(`SELECT password_hash FROM users WHERE id = ?`)
      .get(userId) as { password_hash: string } | undefined
    if (!current) {
      return c.json({ error: 'ユーザーが見つかりません' }, 401)
    }

    const password =
      body.password !== undefined && body.password.length > 0
        ? bcrypt.hashSync(body.password, 10)
        : current.password_hash

    db.prepare(
      `UPDATE users SET name = @name, login_id = @login_id, password_hash = @password_hash WHERE id = @id`
    ).run({
      id: userId,
      name: body.name,
      login_id: body.login_id,
      password_hash: password,
    })

    const updated = db
      .prepare(`SELECT id, login_id, name, created_at FROM users WHERE id = ?`)
      .get(userId) as { id: number; login_id: string; name: string; created_at: string }

    return c.json(updated, 200)
  })
}
