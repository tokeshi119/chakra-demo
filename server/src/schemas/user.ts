import { z } from '@hono/zod-openapi'

export const UserPublicSchema = z
  .object({
    id: z.number().int(),
    login_id: z.string(),
    name: z.string(),
    created_at: z.string(),
  })
  .openapi('UserPublic')

export const CurrentLocationSchema = z
  .object({
    room_id: z.number().int(),
    floor: z.string(),
    name: z.string(),
  })
  .nullable()
  .openapi('CurrentLocation')

export const AuthMeResponseSchema = z
  .object({
    user: UserPublicSchema,
    current_location: CurrentLocationSchema,
  })
  .openapi('AuthMeResponse')

export const LoginRequestSchema = z
  .object({
    login_id: z.string().min(1),
    password: z.string().min(1),
  })
  .openapi('LoginRequest')

export const LoginResponseSchema = z
  .object({
    token: z.string(),
    user: UserPublicSchema,
  })
  .openapi('LoginResponse')

export const UpdateProfileRequestSchema = z
  .object({
    name: z.string().min(1),
    login_id: z.string().min(1),
    /** 空文字または未指定のときはパスワードを変更しない */
    password: z.string().optional(),
  })
  .openapi('UpdateProfileRequest')
