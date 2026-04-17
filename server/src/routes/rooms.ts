import { createRoute, OpenAPIHono } from '@hono/zod-openapi'
import { db } from '../db.js'
import { ErrorSchema } from '../schemas/common.js'
import { RoomsListResponseSchema } from '../schemas/room.js'
import type { AuthVariables } from '../middleware/jwtAuth.js'

const Tag = 'Rooms'

export function registerRoomsRoutes(app: OpenAPIHono<{ Variables: AuthVariables }>) {
  const route = createRoute({
    method: 'get',
    path: '/api/rooms',
    tags: [Tag],
    summary: '会議室一覧',
    security: [{ bearerAuth: [] }],
    responses: {
      200: {
        description: '成功',
        content: {
          'application/json': {
            schema: RoomsListResponseSchema,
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
    const rows = db
      .prepare(`SELECT id, floor, name FROM rooms ORDER BY floor DESC, name ASC`)
      .all() as { id: number; floor: string; name: string }[]
    return c.json({ rooms: rows }, 200)
  })
}
