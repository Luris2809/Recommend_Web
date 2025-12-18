<<<<<<< HEAD
# Recommend_Web
=======
<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# RecommendWeb

おすすめ商品・コンテンツを共有できるWebアプリケーション

## 機能

- 🔐 ユーザー認証（ログイン/新規登録）
- 📧 メール認証・パスワードリセット
- 👤 プロフィール編集（アバター、自己紹介）
<div align="center">
  <img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# RecommendWeb

おすすめ商品・コンテンツを共有できるWebアプリケーション

## 機能

- 🔐 ユーザー認証（ログイン/新規登録）
- 📧 メール認証・パスワードリセット
- 👤 プロフィール編集（アバター、自己紹介）
- 🤖 Gemini AIによる商品分析
- 📊 ランキング・レビュー機能

## ローカル開発

**必要環境:** Node.js 20以上

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env.example`を`.env`にコピーして値を設定:

```bash
cp .env.example .env
```

必須設定:
- `JWT_SECRET`: JWT認証用のシークレットキー
- `ADMIN_EMAILS`: 管理者メールアドレス
- `ADMIN_PASSWORD_HASH`: 管理者パスワードのbcryptハッシュ

オプション設定:
- `RESEND_API_KEY`: メール送信用（Resend）
- `GEMINI_API_KEY`: AI商品分析用

### 3. 開発サーバーの起動

フロントエンド（Vite）とバックエンド（Express）を別々に起動:

```bash
# ターミナル1: バックエンド
npm run server

# ターミナル2: フロントエンド
npm run dev
```

- フロントエンド: http://localhost:3000
- バックエンドAPI: http://localhost:8787

## 本番デプロイ

### Railway（推奨）

1. GitHubリポジトリをRailwayに接続
2. 環境変数を設定:
   - `NODE_ENV=production`
   - `PORT=8787`（任意、Railwayが自動設定）
   - `JWT_SECRET=<ランダムな文字列>`
   - `ADMIN_EMAILS=<管理者メール>`
   - `ADMIN_PASSWORD_HASH=<bcryptハッシュ>`
   - `RESEND_API_KEY=<ResendのAPIキー>`
   - `BASE_URL=<デプロイ後のURL>`
3. デプロイ（自動ビルド）

### Vercel

Vercelはサーバーレス環境のため、SQLiteの代わりにPostgreSQLが必要です。
Vercel + Neon/Supabaseの組み合わせを検討してください。

### 手動デプロイ（VPS）

```bash
# ビルド
npm run build

# 本番サーバー起動
NODE_ENV=production npm start
```

## 技術スタック

- **フロントエンド:** React 19 + TypeScript + Vite
- **バックエンド:** Express 5
- **データベース:** SQLite (better-sqlite3)
- **認証:** JWT + bcrypt
- **メール:** Resend
- **AI:** Google Gemini

## セキュリティ

- パスワードはbcryptでハッシュ化（本番: cost 12）
- JWTトークンは7日間有効、自動更新機能付き
- レート制限（認証: 15分10回、コード送信: 1時間5回）
- Helmetによるセキュリティヘッダー設定
- CSRF対策、入力値検証
