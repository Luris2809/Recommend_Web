import React from 'react';
import { X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const TermsOfServiceModal: React.FC<Props> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">利用規約</h2>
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
              <h3 className="text-lg font-bold text-gray-900 mb-3">第1条（適用）</h3>
              <p className="text-gray-700 leading-relaxed">
                本規約は、RecommendWeb（以下「当サービス」）の提供するサービスの利用条件を定めるものです。
                ユーザーは、本規約に同意の上、当サービスを利用するものとします。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第2条（アカウント登録）</h3>
              <ol className="list-decimal list-inside text-gray-700 space-y-2 ml-2">
                <li>ユーザーは、正確な情報を登録する必要があります。</li>
                <li>1人につき1つのアカウントのみ作成できます。</li>
                <li>13歳未満の方は登録できません。</li>
                <li>アカウント情報の管理責任はユーザーにあります。</li>
                <li>不正アクセスが疑われる場合は、直ちに当サービスに通知してください。</li>
              </ol>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第3条（禁止事項）</h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                ユーザーは以下の行為を行ってはなりません：
              </p>
              <ol className="list-decimal list-inside text-gray-700 space-y-2 ml-2">
                <li>法令または公序良俗に違反する行為</li>
                <li>犯罪行為に関連する行為</li>
                <li>他のユーザーや第三者の権利を侵害する行為</li>
                <li>虚偽の情報を投稿する行為</li>
                <li>スパム、荒らし、嫌がらせ行為</li>
                <li>著作権、商標権等の知的財産権を侵害する行為</li>
                <li>不正アクセスやハッキング行為</li>
                <li>システムに過度な負荷をかける行為</li>
                <li>複数アカウントの作成・運用</li>
                <li>アカウントの売買・譲渡</li>
                <li>当サービスの運営を妨害する行為</li>
                <li>その他、当サービスが不適切と判断する行為</li>
              </ol>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第4条（コンテンツの投稿）</h3>
              <ol className="list-decimal list-inside text-gray-700 space-y-2 ml-2">
                <li>ユーザーは、投稿したコンテンツについて責任を負います。</li>
                <li>投稿されたコンテンツの著作権は投稿者に帰属します。</li>
                <li>ユーザーは、当サービスに対し、投稿コンテンツの利用を無償で許諾するものとします。</li>
                <li>当サービスは、不適切なコンテンツを予告なく削除できます。</li>
              </ol>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第5条（知的財産権）</h3>
              <p className="text-gray-700 leading-relaxed">
                当サービスに関する知的財産権は、すべて当サービスまたは正当な権利者に帰属します。
                ユーザーは、これらを侵害する行為を行ってはなりません。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第6条（免責事項）</h3>
              <ol className="list-decimal list-inside text-gray-700 space-y-2 ml-2">
                <li>当サービスは、サービスの内容や情報の正確性について保証しません。</li>
                <li>ユーザー間のトラブルについて、当サービスは一切の責任を負いません。</li>
                <li>当サービスの利用により生じた損害について、当サービスは責任を負いません。</li>
                <li>外部リンク先のサイトについて、当サービスは責任を負いません。</li>
              </ol>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第7条（サービスの中断・終了）</h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                当サービスは、以下の場合にサービスを中断・終了できます：
              </p>
              <ol className="list-decimal list-inside text-gray-700 space-y-2 ml-2">
                <li>システムメンテナンスの実施時</li>
                <li>天災等の不可抗力により提供が困難な場合</li>
                <li>その他、当サービスが必要と判断した場合</li>
              </ol>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第8条（アカウント停止・削除）</h3>
              <p className="text-gray-700 leading-relaxed mb-3">
                以下の場合、当サービスはアカウントを停止・削除できます：
              </p>
              <ol className="list-decimal list-inside text-gray-700 space-y-2 ml-2">
                <li>本規約に違反した場合</li>
                <li>登録情報に虚偽があった場合</li>
                <li>6ヶ月以上利用がない場合</li>
                <li>その他、当サービスが不適切と判断した場合</li>
              </ol>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第9条（個人情報の取扱い）</h3>
              <p className="text-gray-700 leading-relaxed">
                当サービスは、ユーザーの個人情報を適切に管理し、プライバシーポリシーに従って取り扱います。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第10条（規約の変更）</h3>
              <p className="text-gray-700 leading-relaxed">
                当サービスは、必要に応じて本規約を変更できます。
                重要な変更がある場合は、サイト上で通知します。
                変更後も利用を継続する場合、変更に同意したものとみなします。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">第11条（準拠法・管轄裁判所）</h3>
              <p className="text-gray-700 leading-relaxed">
                本規約は日本法に準拠し、紛争が生じた場合は東京地方裁判所を第一審の専属的合意管轄裁判所とします。
              </p>
            </section>

            <section className="mb-8">
              <h3 className="text-lg font-bold text-gray-900 mb-3">お問い合わせ</h3>
              <p className="text-gray-700 leading-relaxed">
                本規約に関するご質問は、以下までご連絡ください：<br />
                <a href="mailto:support@recommendweb.com" className="text-blue-600 hover:underline">
                  support@recommendweb.com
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

export default TermsOfServiceModal;


