# World Cup 2026 Country Draft

友達同士で使う「2026年ワールドカップ国ドラフトアプリ」です。部屋コードで参加し、各ラウンドで国を秘密選択します。全員が選び終わると公開され、同じ国を選んだ参加者が複数いる場合は国ごとにサーバー側で抽選します。

## 技術スタック

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase
- Supabase Realtime

## 環境変数

`.env.local` を作成して以下を設定してください。

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

`SUPABASE_SERVICE_ROLE_KEY` はAPI Routeからの書き込み・抽選処理用です。RLSを有効化する場合は必ず設定してください。

## Supabase セットアップ

1. Supabaseで新しいプロジェクトを作成します。
2. SQL Editorを開きます。
3. [supabase/schema.sql](./supabase/schema.sql) の内容を実行します。
4. Project Settings > API から URL、anon key、service role key を取得して `.env.local` に設定します。

このMVPでは開発しやすいようにRLSを無効化しています。公開範囲を厳密に制御する場合は、認証またはルーム単位のアクセスポリシーを追加してください。

## ローカル起動

```bash
npm install
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。

型チェック:

```bash
npm run typecheck
```

本番ビルド:

```bash
npm run build
```

## Vercel デプロイ

1. このリポジトリをGitHubにpushします。
2. VercelでNew Projectからリポジトリを選択します。
3. Environment Variablesに以下を追加します。
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deployを実行します。

## 主な仕様

- 部屋作成と部屋コード参加
- 名前入力のみでログインなし
- 同じブラウザでは `localStorage` の `player_id` で復帰
- 新規参加はロビー中のみ可能
- 全4ラウンド制
- 1ラウンドにつき1人1国だけ選択
- 選択後は確認モーダルで確定
- 公開前に見えるのは選択完了状況だけ
- 過去ラウンドで獲得済みの国だけ選択不可
- 現在ラウンドで他人が秘密選択中の国は選択可能
- 全員選択後に `/api/rooms/[roomCode]/resolve-round` でサーバー側抽選
- resultsは「ラウンド×国」ごとに保存
- 4ラウンド終了後に最終結果を表示

## テーブル

- `rooms`: 部屋、phase、現在ラウンド
- `players`: 参加者
- `picks`: 各ラウンドの秘密選択
- `results`: 国ごとの抽選・獲得結果

`picks` は `unique(room_id, player_id, round)`、`results` は `unique(room_id, round, country_code)` で二重作成を防ぎます。

## Realtime

[supabase/schema.sql](./supabase/schema.sql) で以下のテーブルをRealtime publicationに追加しています。

- `rooms`
- `players`
- `picks`
- `results`

参加者一覧、選択完了状況、phase、ラウンド、結果は変更時に再取得されます。
