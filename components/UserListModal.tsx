
import React, { useState, useMemo } from 'react';
import { User } from '../types';
import { UserTitle } from './UserTitle';
import { X, Search, ArrowDownUp, Users, Package, MessageSquare } from 'lucide-react';

interface UserListModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  users: User[];
  onNavigateToProfile?: (user: User) => void;
}

type SortType = 'followers' | 'productLikes' | 'commentLikes';

export const UserListModal: React.FC<UserListModalProps> = ({ 
  isOpen, 
  onClose, 
  title, 
  users, 
  onNavigateToProfile 
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortType, setSortType] = useState<SortType>('followers');

  const processedUsers = useMemo(() => {
    let result = [...users];
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(u => u.name.toLowerCase().includes(lowerQuery));
    }
    result.sort((a, b) => {
      switch (sortType) {
        case 'followers': return (b.stats.followersCount || 0) - (a.stats.followersCount || 0);
        case 'productLikes': return (b.stats.productLikesReceived || 0) - (a.stats.productLikesReceived || 0);
        case 'commentLikes': return (b.stats.commentLikesReceived || 0) - (a.stats.commentLikesReceived || 0);
        default: return 0;
      }
    });
    return result;
  }, [users, searchQuery, sortType]);

  if (!isOpen) return null;

  const getStatLabel = (user: User) => {
    switch (sortType) {
      case 'followers': return <div className="flex items-center gap-1 text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded"><Users size={12} /> {user.stats.followersCount} フォロワー</div>;
      case 'productLikes': return <div className="flex items-center gap-1 text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded"><Package size={12} /> {user.stats.productLikesReceived} いいね</div>;
      case 'commentLikes': return <div className="flex items-center gap-1 text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded"><MessageSquare size={12} /> {user.stats.commentLikesReceived} いいね</div>;
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-4 border-b border-gray-100 space-y-3 bg-white z-10">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-gray-900 text-lg">{title}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors"><X size={20} /></button>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="ユーザーを検索..." className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:bg-white focus:ring-2 focus:ring-blue-100 outline-none transition-all" />
            </div>
            <div className="relative">
              <div className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"><ArrowDownUp size={14} /></div>
              <select value={sortType} onChange={(e) => setSortType(e.target.value as SortType)} className="pl-8 pr-8 py-1.5 text-sm border border-gray-200 rounded-lg bg-white text-gray-700 focus:outline-none focus:border-blue-300 appearance-none cursor-pointer hover:bg-gray-50">
                <option value="followers">フォロワー数</option>
                <option value="productLikes">商品いいね獲得数</option>
                <option value="commentLikes">コメントいいね獲得数</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-y-auto p-2">
          {processedUsers.length > 0 ? (
            processedUsers.map(user => (
              <div key={user.id} className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors group border-b border-gray-50 last:border-0" onClick={() => { if(onNavigateToProfile) { onNavigateToProfile(user); onClose(); } }}>
                <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full border border-gray-100 bg-gray-50 object-cover" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                     <div className="font-bold text-sm text-gray-900 truncate group-hover:text-blue-600 transition-colors">{user.name}</div>
                     {getStatLabel(user)}
                  </div>
                  <div className="mt-1">
                    <UserTitle title={user.title} isPremium={user.isPremium} size="sm" />
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 text-center">
                <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-300"><Search size={24} /></div>
                <p className="text-gray-500 text-sm">{searchQuery ? '一致するユーザーが見つかりません' : 'ユーザーがいません'}</p>
            </div>
          )}
        </div>
        
        <div className="bg-gray-50 px-4 py-2 border-t border-gray-100 text-right text-xs text-gray-400">合計: {processedUsers.length} 人</div>
      </div>
    </div>
  );
};
