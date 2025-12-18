
import React, { useState } from 'react';
import { User, TitleType } from '../types';
import { Button } from './Button';
import { UserTitle } from './UserTitle';
import { User as UserIcon, Image, Bell, LogOut, Save, Award, Crown } from 'lucide-react';

interface SettingsViewProps {
  currentUser: User;
  onUpdateUser: (updatedUser: User) => void;
  onLogout: () => void;
  onClose: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ currentUser, onUpdateUser, onLogout, onClose }) => {
  const [name, setName] = useState(currentUser.name);
  const [avatar, setAvatar] = useState(currentUser.avatar);
  const [title, setTitle] = useState<TitleType>(currentUser.title);
  const [isPremium, setIsPremium] = useState(currentUser.isPremium);
  const [emailNotif, setEmailNotif] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({
      ...currentUser,
      name,
      avatar,
      title,
      isPremium
    });
    onClose();
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-2xl shadow-sm border border-gray-100 animate-fade-in overflow-y-auto max-h-[85vh]">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-100">
        <h1 className="text-2xl font-bold text-gray-900">アカウント設定</h1>
        <Button variant="ghost" onClick={onClose} size="sm" aria-label="閉じる">閉じる</Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Profile Section */}
        <section>
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <UserIcon size={20} className="text-blue-600" /> プロフィール編集
          </h2>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="setting-name" className="block text-sm font-medium text-gray-700 mb-1">表示名</label>
              <input 
                id="setting-name"
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
                required
              />
            </div>
            
            <div>
              <label htmlFor="setting-avatar" className="block text-sm font-medium text-gray-700 mb-1">アイコン画像URL</label>
              <div className="flex gap-4 items-start">
                 <div className="w-16 h-16 rounded-full bg-gray-100 shrink-0 overflow-hidden border border-gray-200">
                    <img 
                      src={avatar} 
                      alt="Preview" 
                      className="w-full h-full object-cover"
                      onError={(e) => (e.currentTarget.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name || 'user')}`)}
                    />
                 </div>
                 <div className="flex-1">
                    <div className="relative">
                      <Image size={16} className="absolute left-3 top-3 text-gray-400" />
                      <input 
                        id="setting-avatar"
                        type="text" 
                        value={avatar}
                        onChange={(e) => setAvatar(e.target.value)}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
                        placeholder="https://..."
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">画像のURLを入力してください。</p>
                 </div>
              </div>
            </div>
          </div>
        </section>

        {/* Title & Premium Section */}
        <section>
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Award size={20} className="text-amber-500" /> 称号・ステータス
          </h2>
          
          <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">称号 (Title Rank)</label>
              <p className="text-xs text-gray-500 mb-3">
                あなたの貢献度を示す称号です。実績に応じてアンロックされます。（デモ用に選択可能）
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.values(TitleType).map((t) => (
                   <button
                     key={t}
                     type="button"
                     onClick={() => setTitle(t)}
                     className={`relative px-3 py-2 rounded-lg text-sm font-medium transition-all border ${
                       title === t
                         ? 'bg-white border-blue-500 ring-2 ring-blue-100 text-gray-900 shadow-sm' 
                         : 'bg-gray-100 border-gray-200 text-gray-500 hover:bg-white hover:border-gray-300'
                     }`}
                   >
                     {t}
                   </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-gray-900 flex items-center gap-2">
                     <Crown size={16} className="text-amber-500" /> プレミアム会員 (Demo)
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                     称号に金色のフレームとエフェクトが付与されます。
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={isPremium} 
                    onChange={() => setIsPremium(!isPremium)} 
                    className="sr-only peer" 
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-amber-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>
              
              <div className="mt-4 p-3 bg-white border border-gray-200 rounded-lg flex items-center justify-center">
                 <span className="text-xs text-gray-400 mr-2">プレビュー:</span>
                 <UserTitle title={title} isPremium={isPremium} size="md" />
              </div>
            </div>
          </div>
        </section>

        {/* Notifications (Mock) */}
        <section>
           <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Bell size={20} className="text-blue-600" /> 通知設定
          </h2>
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
             <div className="flex items-center justify-between">
                <div>
                   <div className="font-medium text-gray-900">メール通知</div>
                   <div className="text-xs text-gray-500">おすすめ商品の更新情報を受け取る</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={emailNotif} onChange={() => setEmailNotif(!emailNotif)} className="sr-only peer" />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                </label>
             </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex items-center justify-between pt-6 border-t border-gray-100 sticky bottom-0 bg-white pb-2">
           <Button type="button" variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={onLogout}>
              <LogOut size={16} className="mr-2" /> ログアウト
           </Button>
           <Button type="submit" size="lg" className="px-8">
              <Save size={16} className="mr-2" /> 保存する
           </Button>
        </div>
      </form>
    </div>
  );
};
