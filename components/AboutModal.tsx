
import React from 'react';
import { X, ShieldCheck, Heart, Award, AlertTriangle, Info, Zap, Search, Coins, Users, MessageCircle, ExternalLink } from 'lucide-react';
import { Button } from './Button';
import { SITE_CONFIG } from '../constants';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-gray-100 bg-white shrink-0 z-10">
          <div className="flex items-center gap-2">
             <div className="bg-gray-900 text-white px-2 py-1 rounded text-sm font-bold">RW</div>
             <h2 className="text-xl font-bold text-gray-900">RecommendWebについて</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-6 md:p-8 space-y-10 text-gray-800 leading-relaxed">
          
          {/* 1. Intro & Concept (Preserved as Core Identity) */}
          <section>
            <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Heart className="text-pink-500" fill="currentColor" />
              サイトの趣旨とコアコンセプト
            </h3>
            <p className="mb-6 text-gray-600">
              RecommendWebは、広告や商業主義を徹底的に排除し、ユーザーの集合知によって「本当に良いもの」の真実を可視化することを目指す、信頼性最優先の新しい評価プラットフォームです。
            </p>
            
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <div className="font-bold text-blue-800 mb-2 flex items-center gap-2"><div className="p-1 bg-white rounded-full"><Users size={14}/></div> 平等性</div>
                <p className="text-xs text-blue-700">全ての「おすすめ」は金銭や地位に関わらず平等。アフィリエイトや広告による優遇は一切ありません。</p>
              </div>
              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                <div className="font-bold text-emerald-800 mb-2 flex items-center gap-2"><div className="p-1 bg-white rounded-full"><ShieldCheck size={14}/></div> 信頼性</div>
                <p className="text-xs text-emerald-700">不正行為や評価操作はAIとコミュニティの力で厳しく検知・排除されます。</p>
              </div>
              <div className="bg-amber-50 p-4 rounded-xl border border-amber-100">
                <div className="font-bold text-amber-800 mb-2 flex items-center gap-2"><div className="p-1 bg-white rounded-full"><Zap size={14}/></div> 真実性</div>
                <p className="text-xs text-amber-700">過去の栄光だけでなく、「今」本当に良いものが発見できるよう、期間別評価を採用しています。</p>
              </div>
            </div>
          </section>

          {/* 2. Rank & Badges (Updated Text) */}
          <section>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Award className="text-yellow-500" />
              貢献の証：称号とバッジ
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              サービスの健全性とコンテンツの質に貢献してくださったユーザーには、自動的に称号（ランク）とバッジが付与されます。
            </p>
            <div className="bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
               <table className="w-full text-sm text-left">
                 <thead className="bg-gray-100 text-gray-500 font-medium">
                   <tr>
                     <th className="px-4 py-2 w-1/3">称号例</th>
                     <th className="px-4 py-2">獲得条件イメージ</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-200">
                   <tr>
                     <td className="px-4 py-3 font-bold text-gray-900">ファインダー</td>
                     <td className="px-4 py-3 text-gray-600">質の高い投稿を行い、一定の評価を得たユーザー</td>
                   </tr>
                   <tr>
                     <td className="px-4 py-3 font-bold text-gray-900">キュレーター</td>
                     <td className="px-4 py-3 text-gray-600">専門的な知見でコミュニティに貢献し、信頼スコアが高いユーザー</td>
                   </tr>
                   <tr>
                     <td className="px-4 py-3 font-bold text-gray-900">レジェンド</td>
                     <td className="px-4 py-3 text-gray-600">長期間にわたり多大な貢献をし、コミュニティの模範となるユーザー</td>
                   </tr>
                 </tbody>
               </table>
            </div>
          </section>

          {/* 3. Rules & Penalty (Updated Text) */}
          <section>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <AlertTriangle className="text-red-500" />
              禁止行為とペナルティ
            </h3>
            <div className="space-y-4">
               <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-red-600 text-white font-bold text-xs px-2 py-0.5 rounded">即BAN対象</span>
                  </div>
                  <p className="text-sm text-gray-700 bg-red-50 p-3 rounded border border-red-100">
                    <strong>金銭授受を伴う評価操作:</strong> ステルスマーケティング、報酬目的の「いいね」依頼、アフィリエイトリンクの掲載は即時永久凍結となります。
                  </p>
               </div>
               <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="bg-orange-500 text-white font-bold text-xs px-2 py-0.5 rounded">禁止</span>
                  </div>
                  <p className="text-sm text-gray-700 bg-orange-50 p-3 rounded border border-orange-100">
                    <strong>荒らし行為・不適切なコンテンツ:</strong> 根拠のない誹謗中傷、扇動的なコメント、公序良俗に反する投稿。
                  </p>
               </div>
            </div>
            <p className="text-xs text-gray-500 mt-3 flex items-start gap-1">
               <Info size={14} className="mt-0.5 shrink-0" />
               ※不正が検知された場合、信頼スコアに基づき「警告 → 機能制限 → アカウント凍結」の措置が自動的に執行されます。
            </p>
          </section>

          {/* 4. Transparency & Money (Updated Text) */}
          <section>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Search className="text-blue-500" />
              透明性と収益モデルについて
            </h3>
            
            <div className="space-y-6">
              <div>
                <h4 className="font-bold text-gray-900 mb-2 text-sm border-l-4 border-blue-500 pl-2">透明性の保証</h4>
                <ul className="list-disc list-outside ml-5 text-sm text-gray-600 space-y-2">
                   <li><strong>不正検知:</strong> AIシステムが投稿頻度や行動パターンからボットや荒らしを検知しています。</li>
                   <li><strong>評価リセット:</strong> 「情報の鮮度」を保つため、ランキング用スコアは定期的にリセットされます（過去の評価は殿堂入り実績として残ります）。</li>
                   <li><strong>中立性:</strong> 運営が特定の商品をランキングで優遇する操作は一切行いません。</li>
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-gray-900 mb-2 text-sm border-l-4 border-yellow-500 pl-2 flex items-center gap-2">
                  収益モデル
                </h4>
                <p className="text-sm text-gray-600 mb-3">
                   「商業主義の排除」と「運営継続」を両立するため、以下の収益源のみに依存します。
                </p>
                <ul className="list-disc list-outside ml-5 text-sm text-gray-600 space-y-2">
                   <li><strong>スポンサー枠:</strong> ランキングとは完全に分離された専用エリアのみに表示されます。</li>
                   <li><strong>サブスクリプション:</strong> 特典は「高度な検索機能」などに限定され、<span className="underline decoration-red-300 decoration-2 font-bold">評価への優遇（いいね数増加など）は一切ありません。</span></li>
                </ul>
              </div>
            </div>
          </section>

          {/* 5. Humble Request (Updated Text) */}
          <section className="bg-gray-50 p-6 rounded-xl border border-gray-200">
             <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-gray-800">
                <Info size={20} className="text-gray-500" />
                運営体制と初期段階におけるお願い
             </h3>
             <div className="text-sm text-gray-600 space-y-5 leading-relaxed">
                <p>
                   RecommendWebにご関心をお寄せいただき、誠にありがとうございます。<br/>
                   当サービスの運営は現在、少数精鋭のチームによって行われており、このような「商業主義と徹底的に戦う」プラットフォームの運営経験は、現時点では豊富とは言えません。
                </p>
                
                <div className="bg-white p-4 rounded-lg border border-gray-100">
                   <p className="font-bold text-gray-800 mb-2 text-xs uppercase tracking-wider">ご迷惑をおかけする可能性:</p>
                   <ul className="list-disc list-outside ml-5 space-y-1 text-sm text-gray-600">
                      <li>称号やバッジの付与ミスや遅延</li>
                      <li>AIによる不正検知の誤作動（過剰な制限など）</li>
                      <li>お問い合わせ対応の遅れ</li>
                   </ul>
                </div>

                <div>
                   <p className="font-bold text-gray-800 mb-2 text-xs uppercase tracking-wider">皆様への心からのお願い:</p>
                   <p className="text-sm text-gray-700">
                      私たちは「平等性」と「信頼性」を維持するために全力を尽くしますが、もし不具合や誤検知にお気づきの際は、何卒寛容なお心でお待ちいただくか、お問い合わせよりご報告いただけますと幸いです。皆様のご協力が、このプラットフォームをより良くする最大の力となります。
                   </p>
                </div>

                {/* Discord Feedback Link */}
                {SITE_CONFIG.discordUrl && (
                  <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-100">
                    <p className="font-bold text-indigo-800 mb-2 text-sm flex items-center gap-2">
                      <MessageCircle size={16} />
                      フィードバック・ご意見はこちら
                    </p>
                    <p className="text-sm text-indigo-700 mb-3">
                      サイトの改善提案、バグ報告、機能リクエストなど、Discordサーバーでお気軽にご共有ください。
                    </p>
                    <a
                      href={SITE_CONFIG.discordUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      <MessageCircle size={16} />
                      Discordに参加する
                      <ExternalLink size={14} />
                    </a>
                  </div>
                )}
                
                <div className="pt-2 text-right">
                   <p className="font-bold text-gray-900 text-sm">RecommendWeb 運営チーム</p>
                </div>
             </div>
          </section>

        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-center shrink-0">
           <Button onClick={onClose} size="lg" className="min-w-[200px]">
              閉じる
           </Button>
        </div>

      </div>
    </div>
  );
};
