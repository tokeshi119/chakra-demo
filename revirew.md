# 実装レビュー指摘（重大度順）

## 1. High: 予約時刻のバリデーション不足

- `start_at` / `end_at` が単なる文字列受理のため、フォーマット不正値でも通過する。
- 重複判定が文字列比較ベースなので、時刻フォーマットが崩れると判定が壊れる。
- 対応方針:
  - `YYYY-MM-DDTHH:mm:ss` 形式の厳格バリデーションを追加する。
  - 可能ならサーバー側で Date 変換後に比較する。

対象:
- [server/src/schemas/booking.ts:45](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/schemas/booking.ts:45)
- [server/src/schemas/booking.ts:55](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/schemas/booking.ts:55)
- [server/src/lib/time.ts:8](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/lib/time.ts:8)
- [server/src/routes/bookings.ts:199](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/routes/bookings.ts:199)

## 2. High: DB 制約違反時のハンドリング不足（500 化）

- `room_id` 不正などで INSERT / UPDATE が DB エラーになると 500 を返す。
- 事前の存在確認または `try/catch` で 4xx に変換する処理がない。
- 対応方針:
  - `rooms` / `users` の存在確認を追加する。
  - DB 例外を捕捉し、利用者向けメッセージ付き 400/404 に変換する。

対象:
- [server/src/routes/bookings.ts:206](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/routes/bookings.ts:206)
- [server/src/routes/bookings.ts:325](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/routes/bookings.ts:325)
- [server/src/db.ts:37](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/db.ts:37)

## 3. Medium: API 例外未捕捉による状態不整合

- ネットワーク断やサーバーダウン時に `apiClient` が throw すると UI 状態が崩れる可能性がある。
- 例: ローディング解除漏れ、不要なログアウト、空表示固定。
- 対応方針:
  - `try/catch/finally` で API 呼び出しを包む。
  - 失敗時の状態遷移（loading/error/token）を統一する。

対象:
- [client/src/lib/authContext.tsx:41](/Users/svc-tokeshi/dev/front/chakra-demo/client/src/lib/authContext.tsx:41)
- [client/src/lib/authContext.tsx:63](/Users/svc-tokeshi/dev/front/chakra-demo/client/src/lib/authContext.tsx:63)
- [client/src/hooks/useBookings.ts:15](/Users/svc-tokeshi/dev/front/chakra-demo/client/src/hooks/useBookings.ts:15)
- [client/src/pages/TimelinePage.tsx:32](/Users/svc-tokeshi/dev/front/chakra-demo/client/src/pages/TimelinePage.tsx:32)

## 4. Medium: `date` クエリの妥当日チェック不足

- 正規表現のみの検証で、存在しない日付（例: `2026-02-31`）を受理してしまう。
- 日付の正規化で意図しない日として扱われる可能性がある。
- 対応方針:
  - カレンダー上の実在日付チェックを追加する。
  - 不正日は 400 を返す。

対象:
- [server/src/routes/bookings.ts:85](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/routes/bookings.ts:85)
- [server/src/lib/time.ts:13](/Users/svc-tokeshi/dev/front/chakra-demo/server/src/lib/time.ts:13)

## 5. Low: プロフィール更新時のエラーメッセージ誤案内

- 400 エラー時に「ログイン ID 重複」の固定文言を表示しており、他の 400 と区別できない。
- 対応方針:
  - API の `error` 内容を優先表示する。
  - 重複時のみ専用メッセージを表示する。

対象:
- [client/src/pages/ProfilePage.tsx:55](/Users/svc-tokeshi/dev/front/chakra-demo/client/src/pages/ProfilePage.tsx:55)
