/** JWT 署名用シークレット（本番では環境変数 JWT_SECRET を必ず設定すること） */
export function getJwtSecret(): string {
  return process.env.JWT_SECRET ?? 'dev-only-secret-change-me'
}

export const JWT_EXPIRES_SEC = 60 * 60 * 24 * 7 // 7 日
