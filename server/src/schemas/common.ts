import { z } from '@hono/zod-openapi'

/** API 共通エラーレスポンス */
export const ErrorSchema = z
  .object({
    error: z.string(),
  })
  .openapi('Error')

export type ErrorBody = z.infer<typeof ErrorSchema>
