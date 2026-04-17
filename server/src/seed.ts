import bcrypt from 'bcryptjs'
import { db, migrate } from './db.js'

const USERS: { login_id: string; name: string; password: string }[] = [
  { login_id: 'tanaka', name: '田中 太郎', password: 'password123' },
  { login_id: 'yamada', name: '山田 花子', password: 'password123' },
  { login_id: 'suzuki', name: '鈴木 一郎', password: 'password123' },
  { login_id: 'sato', name: '佐藤 美咲', password: 'password123' },
  { login_id: 'takahashi', name: '高橋 健太', password: 'password123' },
]

const ROOMS: { floor: string; name: string }[] = [
  ...['A', 'B', 'C', 'D', 'E'].map((s) => ({ floor: '8F', name: `8F-${s}` })),
  ...['A', 'B', 'C', 'D', 'E'].map((s) => ({ floor: '4F', name: `4F-${s}` })),
]

function seed(): void {
  migrate()

  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }
  if (userCount.c > 0) {
    console.log('既にユーザーが存在するため seed をスキップしました。')
    return
  }

  const insertUser = db.prepare(
    `INSERT INTO users (login_id, password_hash, name) VALUES (@login_id, @password_hash, @name)`
  )
  const insertRoom = db.prepare(`INSERT INTO rooms (floor, name) VALUES (@floor, @name)`)

  const run = db.transaction(() => {
    for (const u of USERS) {
      const password_hash = bcrypt.hashSync(u.password, 10)
      insertUser.run({ login_id: u.login_id, password_hash, name: u.name })
    }
    for (const r of ROOMS) {
      insertRoom.run(r)
    }
  })

  run()
  console.log(`seed 完了: ユーザー ${USERS.length} 件、会議室 ${ROOMS.length} 件`)
}

seed()
