# 実装 Plan: 会議室予約管理システム MVP

## 1. 要件サマリー

### 機能要件
- 会議室予約管理（8F / 4F × 各 5 部屋 = 計 10 室）
- タイムライン UI（8:00–20:00 / 30 分刻み）から予約作成・編集・削除
- 予約の重複防止（同一部屋 × 時間重複不可）
- 日付切り替え（前後の日も表示可能）
- ユーザー認証（ID / パスワード、JWT）
- プロフィール編集（名前・ログイン ID・パスワード、ID 重複チェックあり）
- ユーザーの現在地（今いる会議室）を「現在時刻 × 自分の予約」で自動判定して表示
- ダミーユーザー 5 人を seed で投入

### 非機能要件
- UI は Chakra UI のテーマカラーを使用（AI っぽい派手な配色を避ける）
- API は OpenAPI を起点に型生成し、サーバー・クライアント間で型を統一
- MVP 規模（過剰な機能拡張はしない）

---

## 2. 技術スタック

### Frontend (`client/`)
- React + TypeScript
- Vite
- Chakra UI（今フェーズでは Chakra のみ。Tailwind は次フェーズで追加予定）
- React Router v6
- `openapi-typescript`（型生成）+ `openapi-fetch`（型安全な API 呼び出し）

### Backend (`server/`)
- Node.js + Hono + `@hono/node-server`
- better-sqlite3（SQLite）
- `@hono/zod-openapi`（Zod スキーマ → OpenAPI 自動生成）
- `@hono/swagger-ui`（ドキュメント配信）
- `hono/jwt`（JWT 発行・検証）
- bcryptjs（パスワードハッシュ）

### モノレポ
- npm workspaces（ルート直下で `client` + `server` を管理）

---

## 3. プロジェクト構成

```
chakra-demo/
├── PLAN.md                    # このファイル
├── README.md
├── package.json               # workspaces
├── client/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── pages/
│       │   ├── LoginPage.tsx
│       │   ├── TimelinePage.tsx
│       │   └── ProfilePage.tsx
│       ├── components/
│       │   ├── Header.tsx
│       │   ├── RoomSidebar.tsx
│       │   ├── Timeline.tsx
│       │   ├── BookingBlock.tsx
│       │   ├── BookingModal.tsx
│       │   └── CurrentLocationBadge.tsx
│       ├── hooks/
│       │   ├── useAuth.ts
│       │   └── useBookings.ts
│       ├── lib/
│       │   ├── apiClient.ts
│       │   └── authContext.tsx
│       └── types/
│           └── api.d.ts       # openapi-typescript で自動生成
└── server/
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── index.ts
        ├── db.ts
        ├── seed.ts
        ├── routes/
        │   ├── auth.ts
        │   ├── users.ts
        │   ├── rooms.ts
        │   └── bookings.ts
        ├── schemas/
        │   ├── user.ts
        │   ├── room.ts
        │   └── booking.ts
        └── middleware/
            └── jwtAuth.ts
```

---

## 4. データベース設計（SQLite）

### `users`
| カラム | 型 | 制約 |
|---|---|---|
| id | INTEGER | PK, AUTOINCREMENT |
| login_id | TEXT | UNIQUE, NOT NULL |
| password_hash | TEXT | NOT NULL |
| name | TEXT | NOT NULL |
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP |

### `rooms`
| カラム | 型 | 制約 |
|---|---|---|
| id | INTEGER | PK, AUTOINCREMENT |
| floor | TEXT | NOT NULL（例: "8F", "4F"）|
| name | TEXT | NOT NULL（例: "8F-A"）|

### `bookings`
| カラム | 型 | 制約 |
|---|---|---|
| id | INTEGER | PK, AUTOINCREMENT |
| room_id | INTEGER | FK → rooms.id |
| user_id | INTEGER | FK → users.id |
| title | TEXT | NOT NULL |
| start_at | TEXT | NOT NULL（ISO 8601）|
| end_at | TEXT | NOT NULL（ISO 8601）|
| created_at | TEXT | DEFAULT CURRENT_TIMESTAMP |

**インデックス**: `(room_id, start_at, end_at)` で重複チェックを効率化。

### Seed データ
- 5 ユーザー（tanaka / yamada / suzuki / sato / takahashi、初期 PW `password123`）
- 10 会議室（8F-A〜E、4F-A〜E）

---

## 5. API 設計

| Method | Path | 説明 | 認証 |
|---|---|---|---|
| POST | `/api/auth/login` | ログイン（JWT 発行） | - |
| GET | `/api/auth/me` | 自分の情報 + 現在地 | 必要 |
| PUT | `/api/users/me` | プロフィール更新（完全置換）| 必要 |
| GET | `/api/rooms` | 会議室一覧 | 必要 |
| GET | `/api/bookings?date=YYYY-MM-DD` | 指定日の予約一覧 | 必要 |
| POST | `/api/bookings` | 予約作成（重複チェックあり）| 必要 |
| PUT | `/api/bookings/:id` | 予約更新（本人のみ）| 必要 |
| DELETE | `/api/bookings/:id` | 予約削除（本人のみ）| 必要 |

### OpenAPI 運用
- サーバー: `@hono/zod-openapi` で Zod スキーマから OpenAPI spec を自動生成
- `/api/doc` で Swagger UI、`/api/openapi.json` で spec 配信
- クライアント: `npm run generate:api` で spec 取得 → `openapi-typescript` で TS 型生成
- API 呼び出しは `openapi-fetch` 経由で完全型安全

### PUT の方針
- リクエストボディは更新後の全項目を送る完全置換型
- 部分更新（PATCH）の曖昧性を排除して仕様をシンプルに

---

## 6. フロントエンド画面設計

### (1) Login `/login`
- ログイン ID / パスワードの 2 フィールド
- 成功時 JWT を localStorage に保存し `/` へ遷移

### (2) Timeline `/`（メイン）
```
┌─────────────────────────────────────────────────────┐
│ Header: [◀ 今日 ▶] [田中さん / 8F-A 滞在中] [設定] [ログアウト] │
├──────────────┬──────────────────────────────────────┤
│ 会議室リスト  │ タイムライン（8:00-20:00）             │
│ ── 8F ──      │ ┌────┬────┬────┬────┬────┐          │
│   8F-A       │ │    │ MTG │    │    │    │          │
│   8F-B       │ │    │    │    │    │    │          │
│   ...        │ └────┴────┴────┴────┴────┘          │
│ ── 4F ──      │                                    │
│   4F-A       │                                    │
│   ...        │                                    │
└──────────────┴──────────────────────────────────────┘
```
- 空セルクリック → 予約作成モーダル（タイトル、開始/終了時刻、会議室は固定）
- 予約ブロッククリック → 詳細モーダル（本人なら編集・削除ボタン表示）
- 日付ナビで前日・翌日・今日へ移動

### (3) Profile `/profile`
- 名前・ログイン ID・パスワードの編集フォーム
- 保存時に PUT `/api/users/me`
- ID 重複時はエラー表示

### 認証状態管理
- `AuthContext` で JWT とユーザー情報を保持
- API クライアントが 401 を受けたらログイン画面へリダイレクト
- JWT は localStorage に保存

### 現在地判定ロジック
- `/api/auth/me` のレスポンスに「現在の予約があればその会議室」を含める
- サーバー側で `NOW()` と bookings を突合して判定

---

## 7. UI / デザイン方針

- Chakra UI の組み込みカラースケールのみ使用（gray / blue / teal / red / green / orange / purple / pink）
- 独自カラーパレット定義はしない
- グラデーション・ネオン系・派手色は使わない
- 業務アプリらしい落ち着いたトーン（Notion / Linear / Slack admin レベル）

### カラー割当案
| 用途 | カラー |
|---|---|
| 背景 | `gray.50` / `white` |
| ボーダー | `gray.200` |
| テキスト | `gray.800` / `gray.600`（補助） |
| プライマリアクション | `blue.500` |
| 予約ブロック | ユーザーごとに `blue.500` / `teal.500` / `orange.500` / `purple.500` / `pink.500` から 1 色 |
| 自分の現在地バッジ | `green.500` |
| エラー | `red.500` |

---

## 8. 実装ステップ

1. **モノレポ初期化**
   - ルートに `package.json`（workspaces）
   - `client/`（Vite + React + TS + Chakra）
   - `server/`（Hono + TS + 関連依存）
2. **サーバー: DB & seed**
   - better-sqlite3 マイグレーション
   - ユーザー・会議室の seed 投入
3. **サーバー: OpenAPI スキーマ定義**
   - Zod で User / Room / Booking 定義
4. **サーバー: 認証 API**
   - POST `/api/auth/login`
   - JWT ミドルウェア
   - GET `/api/auth/me`（現在地含む）
5. **サーバー: リソース API**
   - Users（PUT /me）
   - Rooms（GET）
   - Bookings（GET / POST / PUT / DELETE、重複チェック・本人チェック）
6. **サーバー: 疎通確認**
   - curl で主要 API を確認
7. **クライアント: 型生成**
   - `openapi-typescript` で `client/src/types/api.d.ts` 生成
   - `openapi-fetch` で API クライアント作成
8. **クライアント: 認証基盤**
   - AuthContext / ログイン画面 / ルーティング
9. **クライアント: タイムライン画面（表示のみ）**
   - Header / RoomSidebar / Timeline / BookingBlock
10. **クライアント: 予約操作**
    - BookingModal（作成 / 編集 / 削除）
11. **クライアント: プロフィール画面**
    - 名前・ID・パスワード編集フォーム
12. **動作確認**
    - Golden path を手動で確認

---

## 9. 検証方法

### サーバー
- 起動後 curl で以下を確認
  - ログイン → JWT 取得
  - 予約作成 → 重複エラー再現
  - 予約更新・削除の本人チェック

### フロント
- dev server 起動後、ブラウザで以下の Golden path を手動確認
  1. ログイン成功・失敗
  2. タイムライン上で予約作成
  3. 現在時刻に該当する予約があれば現在地バッジに反映
  4. 自分の予約を編集・削除
  5. 他人の予約は編集・削除ボタンが出ないことを確認
  6. プロフィール更新（名前・ID・パスワード、ID 重複エラー）
  7. ログアウト → ログイン画面に戻る

---

## 10. 想定規模

- サーバー: 10〜12 ファイル
- フロント: 15〜20 ファイル
- MVP の範囲に絞り、以下は**やらない**
  - 会議室のマスタ CRUD（seed のみ）
  - 通知・リマインド
  - 招待・参加者管理
  - 繰り返し予約
  - タイムゾーン対応（ローカル時刻のみ）
  - 管理者権限
  - E2E テスト（golden path 手動確認のみ）
