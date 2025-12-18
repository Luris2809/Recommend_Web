# 🚀 RecommendWeb デプロイガイド

## 公開前の必須チェックリスト

### 1. セキュリティ設定（必須）

#### JWT_SECRETの変更
開発用の`JWT_SECRET`は絶対に本番で使わないでください。

```bash
# 強力なランダム文字列を生成
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

#### 管理者パスワードハッシュの生成
```bash
# 強力なパスワードでハッシュを生成
node -e "const bcrypt = require('bcryptjs'); console.log(bcrypt.hashSync('YOUR_STRONG_PASSWORD', 12));"
```

### 2. 環境変数設定（本番環境）

Railwayまたはホスティングサービスで以下を設定：

```env
# 必須設定
NODE_ENV=production
JWT_SECRET=<ステップ1で生成した文字列>
ADMIN_EMAILS=admin@yourdomain.com
ADMIN_PASSWORD_HASH=<ステップ1で生成したハッシュ>
BASE_URL=https://yourdomain.com
ALLOWED_ORIGINS=https://yourdomain.com

# オプション（メール機能を使う場合）
RESEND_API_KEY=re_xxxxx
EMAIL_FROM=RecommendWeb <noreply@yourdomain.com>

# オプション（AI補完機能を使う場合）
GEMINI_API_KEY=AIzaSyxxxxxxxxx
VITE_GEMINI_API_KEY=AIzaSyxxxxxxxxx

# データベース（PostgreSQL推奨）
DATABASE_URL=postgresql://user:password@host:5432/db?sslmode=require
```

### 3. index.htmlのCSPを本番用に更新

**重要:** 開発用の緩いCSPを本番用に厳格化してください。

`index.html`の8行目を以下に置き換え：

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://cdn.tailwindcss.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'">
```

### 4. Railwayへのデプロイ手順

1. **Railwayにアカウント作成**: https://railway.app/

2. **GitHubリポジトリを接続**
   - "New Project" → "Deploy from GitHub repo"
   - リポジトリを選択

3. **環境変数を設定**
   - Settings → Variables
   - 上記の環境変数をすべて設定

4. **PostgreSQLを追加**
   - "New" → "Database" → "Add PostgreSQL"
   - 自動的に`DATABASE_URL`が設定されます

5. **デプロイ**
   - 自動的にビルド・デプロイされます
   - デプロイ完了後、URLが発行されます

6. **独自ドメインを設定（オプション）**
   - Settings → Domains
   - カスタムドメインを追加

### 5. Resendメール設定（オプション）

1. https://resend.com でアカウント作成
2. ドメインを認証
3. APIキーを取得
4. 環境変数に設定

### 6. Gemini API設定（オプション）

1. https://aistudio.google.com/apikey でAPIキー取得
2. 無料枠の制限に注意
3. 環境変数に設定

## 本番環境で変更が必要なファイル

### ✅ 完了すべき修正

1. **index.html** - CSPを厳格化（上記参照）
2. **vite.config.ts** - ポートを3000に戻す（本番では不要）
3. **.env** - 本番用の値に変更

## デプロイ後の確認事項

- [ ] ログイン・新規登録が正常に動作
- [ ] メール送信が正常に動作（Resend設定時）
- [ ] AI補完が正常に動作（Gemini設定時）
- [ ] 画像アップロードが正常に動作
- [ ] HTTPSで接続できる
- [ ] セキュリティヘッダーが正しく設定されている

## トラブルシューティング

### ビルドエラーが発生する場合
- `npm run build`をローカルで実行してエラーを確認
- Node.js 20以上を使用しているか確認

### データベース接続エラー
- `DATABASE_URL`が正しく設定されているか確認
- SSL接続が有効になっているか確認（`?sslmode=require`）

### メールが送信されない
- Resendのドメイン認証が完了しているか確認
- `EMAIL_FROM`がResendで認証済みのドメインと一致しているか確認

### AI補完が動作しない
- Gemini APIキーが有効か確認
- 無料枠の制限に達していないか確認
- https://aistudio.google.com/app/apikey で使用状況を確認

## セキュリティのベストプラクティス

1. ✅ 環境変数を`.env`に保存し、Gitにコミットしない
2. ✅ 本番環境では強力な`JWT_SECRET`を使用
3. ✅ HTTPSを有効化（Railwayは自動）
4. ✅ レート制限が有効になっているか確認
5. ✅ 定期的にパッケージを更新（`npm audit`）

## パフォーマンス最適化（オプション）

1. **画像最適化**
   - CloudinaryやImageKitなどのCDNを使用
   - 画像圧縮を実装

2. **キャッシング**
   - Railwayで自動的に設定されます

3. **モニタリング**
   - Railwayの組み込みモニタリングを使用
   - エラーログを定期的に確認

## サポートが必要な場合

- Railway ドキュメント: https://docs.railway.app/
- Resend ドキュメント: https://resend.com/docs
- Gemini API ドキュメント: https://ai.google.dev/gemini-api/docs
