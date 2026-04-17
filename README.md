# 会議室予約管理システム (chakra-demo)

ChakraUI を用いた会議室予約管理 Web アプリの MVP 実装。
Notion カレンダーのようなタイムライン UI から直感的に予約ができます。

## 概要

- 8F / 4F 各フロアに 5 部屋ずつ、計 10 会議室を管理
- タイムライン（8:00–20:00 / 30 分刻み）から予約作成・編集・削除
- ログイン中ユーザーの現在地（今いる会議室）を自動表示
- ユーザーごとのプロフィール（名前・ログイン ID・パスワード）変更

## 技術スタック

### Frontend
- React + TypeScript
- Vite
- Chakra UI（UI コンポーネント / テーマカラー）
- React Router
- openapi-fetch + openapi-typescript（型安全な API クライアント）

### Backend
- Node.js + Hono
- better-sqlite3（SQLite）
- `@hono/zod-openapi` + `@hono/swagger-ui`（OpenAPI 定義 / ドキュメント）
- JWT 認証 + bcryptjs

### 構成
- npm workspaces によるモノレポ（`client/` + `server/`）

## ディレクトリ構成（予定）

```
chakra-demo/
├── PLAN.md                # 実装計画
├── package.json           # npm workspaces
├── client/                # React + Chakra UI
│   └── src/
│       ├── pages/         # Login / Timeline / Profile
│       ├── components/
│       ├── hooks/
│       ├── lib/           # API クライアント、認証
│       └── types/         # OpenAPI 自動生成型
└── server/                # Hono + SQLite
    └── src/
        ├── index.ts
        ├── routes/        # auth / users / rooms / bookings
        ├── schemas/       # Zod + OpenAPI
        ├── db.ts
        └── middleware/
```

## API 概要

| Method | Path | 説明 |
|---|---|---|
| POST | `/api/auth/login` | ログイン（JWT 発行） |
| GET | `/api/auth/me` | 自分の情報 + 現在地 |
| PUT | `/api/users/me` | プロフィール更新 |
| GET | `/api/rooms` | 会議室一覧 |
| GET | `/api/bookings?date=YYYY-MM-DD` | 指定日の予約一覧 |
| POST | `/api/bookings` | 予約作成 |
| PUT | `/api/bookings/:id` | 予約更新（本人のみ） |
| DELETE | `/api/bookings/:id` | 予約削除（本人のみ） |

OpenAPI ドキュメントは起動後 `/api/doc` で閲覧可能。

## ダミーユーザー

| ログイン ID | 名前 | 初期パスワード |
|---|---|---|
| tanaka | 田中 太郎 | password123 |
| yamada | 山田 花子 | password123 |
| suzuki | 鈴木 一郎 | password123 |
| sato | 佐藤 美咲 | password123 |
| takahashi | 高橋 健太 | password123 |

## セットアップ（実装後に追記）

```bash
# 依存インストール
npm install

# サーバー初期化（DB マイグレーション + seed）
npm run db:setup -w server

# 開発サーバー起動（client + server 同時）
npm run dev
```

## 開発方針

- UI は Chakra UI の組み込みテーマカラー（gray / blue / teal など）を使用し、過剰な装飾や派手なグラデーションを避ける
- API は OpenAPI スキーマを起点に、サーバー・クライアント双方で型を共有する
- MVP フェーズでは SQLite + JWT（localStorage）のシンプル構成とする
