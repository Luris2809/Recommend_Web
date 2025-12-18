
import React, { useState } from 'react';
import { SearchFilters, TitleType, ProductAchievementType, DEFAULT_FILTERS, getRankValue } from '../types';
import { X, Search, ShieldCheck, Clock, Sliders, CheckCircle, RotateCcw, User, Tag, DollarSign, Trophy, Activity, Zap, Handshake } from 'lucide-react';
import { Button } from './Button';

interface AdvancedSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters: SearchFilters;
  onApplyFilters: (filters: SearchFilters) => void;
}

export const AdvancedSearchModal: React.FC<AdvancedSearchModalProps> = ({
  isOpen,
  onClose,
  filters,
  onApplyFilters
}) => {
  const [localFilters, setLocalFilters] = useState<SearchFilters>(filters);
  const [activeTab, setActiveTab] = useState<'trust' | 'time' | 'specs'>('specs');

  if (!isOpen) return null;

  const handleReset = () => {
    setLocalFilters(DEFAULT_FILTERS);
  };

  const handleApply = () => {
    onApplyFilters(localFilters);
    onClose();
  };

  const tabClasses = (tab: string) => 
    `flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition-colors ${
      activeTab === tab 
        ? 'border-gray-900 text-gray-900 bg-gray-50' 
        : 'border-transparent text-gray-400 hover:text-gray-700 hover:bg-gray-50'
    }`;

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center pt-20 px-4 bg-black/30 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh] border border-gray-200" onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="bg-white text-gray-900 p-4 flex justify-between items-center shrink-0 border-b border-gray-100">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Sliders size={18} /> 高度な検索・絞り込み
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-900 transition-colors p-1 hover:bg-gray-100 rounded-full">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 shrink-0 bg-white">
          <button onClick={() => setActiveTab('specs')} className={tabClasses('specs')}>
            <Sliders size={16} /> スペック・仕様
          </button>
          <button onClick={() => setActiveTab('trust')} className={tabClasses('trust')}>
            <ShieldCheck size={16} /> 信頼性・相関
          </button>
          <button onClick={() => setActiveTab('time')} className={tabClasses('time')}>
            <Clock size={16} /> 時系列・トレンド
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto bg-white">
          
          {/* --- TAB: SPECS --- */}
          {activeTab === 'specs' && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                  <DollarSign size={16} className="text-gray-500" /> 価格帯
                </label>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">¥</span>
                    <input 
                      type="number" 
                      placeholder="下限なし"
                      value={localFilters.priceMin}
                      onChange={e => setLocalFilters({...localFilters, priceMin: e.target.value})}
                      className="w-full pl-6 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-gray-400 outline-none bg-white text-gray-900"
                    />
                  </div>
                  <span className="text-gray-400">〜</span>
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs">¥</span>
                    <input 
                      type="number" 
                      placeholder="上限なし"
                      value={localFilters.priceMax}
                      onChange={e => setLocalFilters({...localFilters, priceMax: e.target.value})}
                      className="w-full pl-6 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-gray-400 outline-none bg-white text-gray-900"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                  <Tag size={16} className="text-gray-500" /> タグ詳細検索
                </label>
                <div className="space-y-3">
                  <div>
                    <span className="text-xs text-gray-500 block mb-1">必須タグ (AND検索) - カンマ区切り</span>
                    <input 
                      type="text" 
                      placeholder="例: ノイキャン, ワイヤレス"
                      value={localFilters.requiredTags}
                      onChange={e => setLocalFilters({...localFilters, requiredTags: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-gray-400 outline-none bg-white text-gray-900"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-gray-500 block mb-1">除外タグ (NOT検索) - カンマ区切り</span>
                    <input 
                      type="text" 
                      placeholder="例: 高価格, 入手困難"
                      value={localFilters.excludedTags}
                      onChange={e => setLocalFilters({...localFilters, excludedTags: e.target.value})}
                      className="w-full px-3 py-2 border border-red-200 rounded-lg text-sm focus:ring-2 focus:ring-red-400 outline-none bg-red-50 text-gray-900"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* --- TAB: TRUST & MATCH --- */}
          {activeTab === 'trust' && (
            <div className="space-y-6 animate-fade-in">
              {/* Taste Correlation Filter */}
              <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl">
                <label className="flex items-start justify-between cursor-pointer group">
                  <div className="flex gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-colors ${localFilters.tasteMatch ? 'bg-gray-900 text-white' : 'bg-white text-gray-400 border border-gray-200'}`}>
                      <Handshake size={20} />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-gray-900 flex items-center gap-2">
                        味覚相関フィルター (Taste Match)
                        <span className="bg-gray-900 text-white text-[10px] px-1.5 py-0.5 rounded-full">Beta</span>
                      </div>
                      <div className="text-xs text-gray-600 mt-1 leading-relaxed">
                        あなたと「いいね」の傾向が似ているユーザーを自動特定し、その人たちが選んだ商品だけを表示します。<br/>
                        <span className="opacity-70">※自分と感性が近い「同志」のおすすめが見つかります。</span>
                      </div>
                    </div>
                  </div>
                  <div className={`relative w-12 h-6 rounded-full p-1 transition-colors duration-300 ${localFilters.tasteMatch ? 'bg-gray-900' : 'bg-gray-300'}`}>
                    <div className={`w-4 h-4 bg-white rounded-full shadow-md transition-transform duration-300 ${localFilters.tasteMatch ? 'translate-x-6' : ''}`} />
                    <input type="checkbox" className="hidden" checked={localFilters.tasteMatch} onChange={() => setLocalFilters({...localFilters, tasteMatch: !localFilters.tasteMatch})} />
                  </div>
                </label>
              </div>

              <div className="bg-white border border-gray-200 p-4 rounded-xl">
                <label className="block text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <User size={16} /> 評価者のランクで絞り込み
                </label>
                <div className="flex flex-wrap gap-2">
                  {Object.values(TitleType).map((t) => (
                    <button
                      key={t}
                      onClick={() => setLocalFilters({...localFilters, minRank: localFilters.minRank === t ? null : t})}
                      className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all ${
                        localFilters.minRank === t || (localFilters.minRank && getRankValue(t) >= getRankValue(localFilters.minRank))
                          ? 'bg-gray-800 text-white border-gray-800 shadow-sm'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {t} 以上
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between p-3 border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${localFilters.excludeUnreliable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                      <ShieldCheck size={20} />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-gray-900">通報実績のあるユーザーを除外</div>
                      <div className="text-xs text-gray-500">信頼スコアが低いアカウントの評価を無視します</div>
                    </div>
                  </div>
                  <div className={`w-12 h-6 rounded-full p-1 transition-colors ${localFilters.excludeUnreliable ? 'bg-green-600' : 'bg-gray-300'}`}>
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${localFilters.excludeUnreliable ? 'translate-x-6' : ''}`} />
                  </div>
                  <input type="checkbox" className="hidden" checked={localFilters.excludeUnreliable} onChange={() => setLocalFilters({...localFilters, excludeUnreliable: !localFilters.excludeUnreliable})} />
                </label>

                <label className="flex items-center justify-between p-3 border border-gray-200 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${localFilters.highQualityOnly ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-400'}`}>
                      <CheckCircle size={20} />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-gray-900">質の高いコメントのみ</div>
                      <div className="text-xs text-gray-500">「参考になった」が多いコメントがある商品を優先</div>
                    </div>
                  </div>
                  <div className={`w-12 h-6 rounded-full p-1 transition-colors ${localFilters.highQualityOnly ? 'bg-amber-500' : 'bg-gray-300'}`}>
                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${localFilters.highQualityOnly ? 'translate-x-6' : ''}`} />
                  </div>
                  <input type="checkbox" className="hidden" checked={localFilters.highQualityOnly} onChange={() => setLocalFilters({...localFilters, highQualityOnly: !localFilters.highQualityOnly})} />
                </label>
              </div>
            </div>
          )}

          {/* --- TAB: TIME --- */}
          {activeTab === 'time' && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2 flex items-center gap-2">
                  <Trophy size={16} className="text-yellow-600" /> 称号獲得時期で検索
                </label>
                <select 
                  value={localFilters.achievementType} 
                  onChange={e => setLocalFilters({...localFilters, achievementType: e.target.value as ProductAchievementType})}
                  className="w-full mb-3 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-gray-400 outline-none text-gray-900"
                >
                  <option value="">称号の種類を選択...</option>
                  {Object.values(ProductAchievementType).map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                
                <div className={`flex items-center gap-2 transition-opacity ${!localFilters.achievementType ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
                   <input 
                     type="date" 
                     value={localFilters.achievementDateRange.start}
                     onChange={e => setLocalFilters({...localFilters, achievementDateRange: {...localFilters.achievementDateRange, start: e.target.value}})}
                     className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white text-gray-900"
                   />
                   <span className="text-gray-400">〜</span>
                   <input 
                     type="date" 
                     value={localFilters.achievementDateRange.end}
                     onChange={e => setLocalFilters({...localFilters, achievementDateRange: {...localFilters.achievementDateRange, end: e.target.value}})}
                     className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white text-gray-900"
                   />
                </div>
                <p className="text-xs text-gray-400 mt-1">※特定の季節や時期に話題になった商品を絞り込めます</p>
              </div>

              <div className="border-t border-gray-100 pt-4 space-y-3">
                 <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-gray-400 hover:bg-gray-50 cursor-pointer transition-all">
                    <input type="checkbox" checked={localFilters.stableRank} onChange={() => setLocalFilters({...localFilters, stableRank: !localFilters.stableRank})} className="w-4 h-4 text-blue-600 rounded focus:ring-gray-500" />
                    <div>
                       <div className="font-bold text-sm text-gray-900 flex items-center gap-2">
                         <Activity size={14} className="text-blue-600" /> 安定した人気 (Stable)
                       </div>
                       <div className="text-xs text-gray-500">ランキングの変動が少なく、長く支持されている定番商品</div>
                    </div>
                 </label>

                 <label className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-gray-400 hover:bg-gray-50 cursor-pointer transition-all">
                    <input type="checkbox" checked={localFilters.viralStart} onChange={() => setLocalFilters({...localFilters, viralStart: !localFilters.viralStart})} className="w-4 h-4 text-pink-600 rounded focus:ring-pink-500" />
                    <div>
                       <div className="font-bold text-sm text-gray-900 flex items-center gap-2">
                         <Zap size={14} className="text-pink-600" /> 初速バズ (Viral Start)
                       </div>
                       <div className="text-xs text-gray-500">投稿直後から急激に評価を集めた話題の商品</div>
                    </div>
                 </label>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center shrink-0">
          <button onClick={handleReset} className="text-sm font-bold text-gray-500 hover:text-red-600 flex items-center gap-1 transition-colors">
            <RotateCcw size={14} /> 条件をリセット
          </button>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={onClose} className="bg-white border-gray-300 hover:bg-gray-100">キャンセル</Button>
            <Button onClick={handleApply} className="px-8 shadow-sm">
              <Search size={16} className="mr-2" /> 検索・絞り込み
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
