import React from 'react';
import { X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">プライバシーポリシー</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="閉じる"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="prose prose-sm max-w-none">
            <p className="text-sm text-gray-500 mb-6">最終更新日: {new Date().toLocaleDateString('ja-JP')}</p>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">1. はじめに</h3>
              <p className="text-gray-700 leading-relaxed">
                RecommendWeb（以下「当サービス」）は、ユーザーの皆様のプライバシーを尊重し、個人情報の保護に努めます。
                本プライバシーポリシーは、当サービスがどのような情報を収集し、どのように使用・保護するかを説明します。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">2. 収集する情報</h3>
              
              <h4 className="font-semibold text-gray-800 mb-2 mt-4">2.1 登録情報</h4>
              <ul className="list-disc list-inside text-gray-700 space-y-1 ml-2">
                <li>メールアドレス</li>
                <li>ユーザー名</li>
                <li>パスワード（暗号化して保存）</li>
              </ul>

              <h4 className="font-semibold text-gray-800 mb-2 mt-4">2.2 利用情報</h4>
              <ul className="list-disc list-inside text-gray-700 space-y-1 ml-2">
                <li>投稿内容（おすすめ商品、コメント等）</li>
                <li>いいね・フォロー等のアクティビティ</li>
                <li>アップロードした画像</li>
              </ul>

              <h4 className="font-semibold text-gray-800 mb-2 mt-4">2.3 自動収集情報</h4>
              <ul className="list-disc list-inside text-gray-700 space-y-1 ml-2">
                <li>IPアドレス</li>
                <li>ブラウザ情報</li>
                <li>アクセス日時</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">3. 情報の利用目的</h3>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-2">
                <li>サービスの提供・運営</li>
                <li>ユーザー認証とセキュリティ確保</li>
                <li>サービスの改善・新機能開発</li>
                <li>不正利用の防止</li>
                <li>カスタマーサポート</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">4. 情報の共有</h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                当サービスは、以下の場合を除き、お客様の個人情報を第三者に提供しません：
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-2">
                <li>お客様の同意がある場合</li>
                <li>法令に基づく場合</li>
                <li>サービス提供に必要な範囲で外部サービス（Resend、Gemini AI等）を利用する場合</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">5. セキュリティ</h3>
              <p className="text-gray-700 leading-relaxed">
                当サービスは、以下の技術的・組織的措置を講じて個人情報を保護します：
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-2">
                <li>パスワードのbcrypt暗号化</li>
                <li>JWT認証によるセキュアな通信</li>
                <li>レート制限による不正アクセス防止</li>
                <li>HTTPS通信の使用</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">6. Cookie・トラッキング</h3>
              <p className="text-gray-700 leading-relaxed">
                当サービスは、ユーザー体験の向上のためにCookieを使用する場合があります。
                ブラウザの設定でCookieを無効化できますが、一部機能が制限される可能性があります。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">7. ユーザーの権利</h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                ユーザーは以下の権利を有します：
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-2 ml-2">
                <li>個人情報の開示請求</li>
                <li>個人情報の訂正・削除請求</li>
                <li>利用停止請求</li>
                <li>アカウントの削除</li>
              </ul>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">8. 子供のプライバシー</h3>
              <p className="text-gray-700 leading-relaxed">
                当サービスは13歳未満の方を対象としていません。
                13歳未満の方の個人情報を故意に収集することはありません。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">9. プライバシーポリシーの変更</h3>
              <p className="text-gray-700 leading-relaxed">
                当サービスは、必要に応じて本プライバシーポリシーを変更することがあります。
                重要な変更がある場合は、サイト上で通知します。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">10. お問い合わせ</h3>
              <p className="text-gray-700 leading-relaxed">
                プライバシーに関するご質問やご懸念がある場合は、以下までご連絡ください：<br />
                <a href="mailto:privacy@recommendweb.com" className="text-blue-600 hover:underline">
                  privacy@recommendweb.com
                </a>
              </p>
            </section>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="w-full px-6 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-black transition-colors font-medium"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyModal;


