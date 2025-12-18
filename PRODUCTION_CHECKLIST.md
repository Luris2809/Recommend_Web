# ✅ 本番公開チェックリスト

## 🎉 完成している機能

### コア機能
- ✅ ユーザー認証（登録・ログイン・パスワードリセット）
- ✅ メール認証（Resend対応）
- ✅ おすすめ投稿機能（3ステップウィザード）
- ✅ AI補完機能（Gemini API）
- ✅ コメント・いいね・フォロー機能
- ✅ ランキング・検索・フィルター
- ✅ プロフィール編集
- ✅ 管理者ダッシュボード
- ✅ 通報・ペナルティシステム

### セキュリティ
- ✅ JWT認証
- ✅ bcryptパスワードハッシュ化
- ✅ レート制限
- ✅ CSRF対策
- ✅ 入力値検証
- ✅ Helmetセキュリティヘッダー

### UI/UX
- ✅ レスポンシブデザイン
- ✅ ダークモード対応
- ✅ プライバシーポリシー
- ✅ 利用規約
- ✅ SEO対策（メタタグ・OGP）

## 🔴 本番公開前に必須の作業

### 1. 環境変数の設定（Railway/ホスティングサービス）

```bash
# セキュリティ設定（必須）
NODE_ENV=production
JWT_SECRET=<強力なランダム文字列64文字以上>
ADMIN_EMAILS=<管理者メールアドレス>
ADMIN_PASSWORD_HASH=<bcryptハッシュ>

# URL設定（必須）
BASE_URL=https://yourdomain.com
ALLOWED_ORIGINS=https://yourdomain.com

# データベース（必須 - RailwayのPostgreSQLを推奨）
DATABASE_URL=postgresql://...

# メール機能（オプション）
RESEND_API_KEY=re_xxxxx
EMAIL_FROM=RecommendWeb <noreply@yourdomain.com>

# AI機能（オプション）
GEMINI_API_KEY=AIzaSy...
VITE_GEMINI_API_KEY=AIzaSy...
```

### 2. JWT_SECRETの生成

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 3. 管理者パスワードハッシュの生成

```bash
node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('YOUR_STRONG_PASSWORD', 12));"
```

### 4. index.htmlのCSP更新（本番用）

8行目のCSPを以下に置き換え：

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://cdn.tailwindcss.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'">
```

### 5. OGP画像の準備

`public/og-image.jpg` を作成（推奨サイズ: 1200x630px）

## 🟡 推奨設定（オプションだが推奨）

### 1. Resendメール設定

1. https://resend.com でアカウント作成
2. ドメイン認証（DNSレコード設定）
3. APIキー取得
4. 環境変数に設定

### 2. Gemini API設定

1. https://aistudio.google.com/apikey でAPIキー取得
2. 無料枠: 60リクエスト/分、1500リクエスト/日
3. 必要に応じて有料プランに移行

### 3. 独自ドメインの設定

1. ドメインを取得（お名前.com、Google Domains等）
2. Railwayでカスタムドメインを設定
3. DNS設定（AレコードまたはCNAME）

## 📋 デプロイ手順（Railway推奨）

### ステップ1: GitHubリポジトリの準備

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

### ステップ2: Railwayでプロジェクト作成

1. https://railway.app/ でアカウント作成
2. "New Project" → "Deploy from GitHub repo"
3. リポジトリを選択

### ステップ3: データベースの追加

1. プロジェクトで "New" → "Database" → "PostgreSQL"
2. 自動的に `DATABASE_URL` が設定されます

### ステップ4: 環境変数の設定

1. Settings → Variables
2. 上記の必須環境変数をすべて設定

### ステップ5: デプロイ

- 自動的にビルド・デプロイが開始されます
- デプロイ完了後、URLが発行されます

## ✅ デプロイ後の確認事項

- [ ] サイトにHTTPSでアクセスできる
- [ ] ログイン・新規登録が正常に動作
- [ ] メール送信が正常に動作（設定した場合）
- [ ] AI補完が正常に動作（設定した場合）
- [ ] 画像アップロードが正常に動作
- [ ] すべてのページが正しく表示される
- [ ] モバイル表示が正常
- [ ] セキュリティヘッダーが設定されている

## 🚨 トラブルシューティング

### ビルドエラー

```bash
# ローカルでビルドテスト
npm run build
```

### データベース接続エラー

- `DATABASE_URL` が正しく設定されているか確認
- SSL接続が有効（`?sslmode=require`）

### メール送信失敗

- Resendドメイン認証が完了しているか確認
- テストモードでは認証済みメールアドレス宛のみ送信可能

## 🎯 今後の改善案（オプション）

### パフォーマンス最適化
- [ ] 画像CDN導入（Cloudinary、ImageKit等）
- [ ] キャッシング戦略の最適化
- [ ] コードスプリッティング

### 機能追加
- [ ] 通知機能
- [ ] ダイレクトメッセージ
- [ ] ソーシャルログイン（Google、Twitter等）
- [ ] API公開

### 運用
- [ ] モニタリング・ログ分析
- [ ] エラートラッキング（Sentry等）
- [ ] バックアップ戦略
- [ ] スケーリング計画

## 📞 サポート

- **デプロイ関連**: `DEPLOYMENT_GUIDE.md` 参照
- **開発関連**: `README.md` 参照
- **技術サポート**: Railway Docs (https://docs.railway.app/)
