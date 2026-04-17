import { serve } from '@hono/node-server'
import { swaggerUI } from '@hono/swagger-ui'
import { OpenAPIHono } from '@hono/zod-openapi'
import { cors } from 'hono/cors'
import { migrate } from './db.js'
import { apiJwtGate, type AuthVariables } from './middleware/jwtAuth.js'
import { registerAuthRoutes } from './routes/auth.js'
import { registerBookingsRoutes } from './routes/bookings.js'
import { registerRoomsRoutes } from './routes/rooms.js'
import { registerUsersRoutes } from './routes/users.js'

const app = new OpenAPIHono<{ Variables: AuthVariables }>({
  defaultHook: (result, c) => {
    if (!result.success) {
      return c.json({ error: 'リクエストが不正です' }, 400)
    }
  },
})

app.use(
  '*',
  cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
)

app.use('/api/*', apiJwtGate)

registerAuthRoutes(app)
registerUsersRoutes(app)
registerRoomsRoutes(app)
registerBookingsRoutes(app)

app.openAPIRegistry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
  description: 'Authorization: Bearer <token>',
})

app.doc('/api/openapi.json', {
  openapi: '3.1.0',
  info: {
    title: '会議室予約 API',
    version: '1.0.0',
    description: '会議室予約管理システム MVP（PLAN.md 準拠）',
  },
})

app.get('/api/doc', swaggerUI({ url: '/api/openapi.json' }))

migrate()

const port = Number(process.env.PORT) || 3000
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Listening on http://localhost:${info.port}`)
})
