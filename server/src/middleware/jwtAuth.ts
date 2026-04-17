import type { Context, Next } from 'hono'
import { verify } from 'hono/jwt'
import { getJwtSecret } from '../config.js'

export type AuthVariables = {
  userId: number
}

/** Authorization: Bearer の JWT を検証し userId をコンテキストにセットする */
export async function jwtAuth(c: Context<{ Variables: AuthVariables }>, next: Next) {
  const header = c.req.header('Authorization')
  if (!header?.startsWith('Bearer ')) {
    return c.json({ error: '認証が必要です' }, 401)
  }
  const token = header.slice('Bearer '.length)
  try {
    const payload = await verify(token, getJwtSecret(), 'HS256')
    const sub = payload.sub
    const id = typeof sub === 'string' ? Number.parseInt(sub, 10) : Number(sub)
    if (!Number.isFinite(id) || id < 1) {
      return c.json({ error: '認証が無効です' }, 401)
    }
    c.set('userId', id)
    await next()
  } catch {
    return c.json({ error: '認証が無効です' }, 401)
  }
}

/** ログインと OpenAPI 静的配信以外の /api/* で JWT を要求する */
export async function apiJwtGate(c: Context<{ Variables: AuthVariables }>, next: Next) {
  const p = c.req.path
  if (p === '/api/auth/login') {
    return next()
  }
  if (p === '/api/openapi.json' || p.startsWith('/api/doc')) {
    return next()
  }
  return jwtAuth(c, next)
}
