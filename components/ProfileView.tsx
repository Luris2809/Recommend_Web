
import React, { useState } from 'react';
import { User, Report, TitleType } from '../types';
import { Badge } from './Badge';
import { UserTitle } from './UserTitle';
import { Button } from './Button';
import { UserListModal } from './UserListModal';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Settings, ShieldCheck, Flag, CheckCircle, AlertTriangle, Lock, Heart, ExternalLink, MessageSquare, Package, Trophy, Info, Shield, AlertOctagon } from 'lucide-react';

interface ProfileViewProps {
  user: User;
  isOwnProfile?: boolean;
  isFollowing?: boolean;
  onToggleFollow?: () => void;
  onOpenAdmin?: () => void;
  onOpenSettings?: () => void;
  onReportUser?: (user: User) => void;
  reports?: Report[];
  onViewReportTarget?: (report: Report) => void;
  allUsers?: User[];
  onNavigateToProfile?: (user: User) => void;
}

const MOCK_LIKE_HISTORY = [
  { name: '月', likes: 0 },
  { name: '火', likes: 0 },
  { name: '水', likes: 0 },
  { name: '木', likes: 0 },
  { name: '金', likes: 0 },
  { name: '土', likes: 0 },
  { name: '日', likes: 0 },
];

export const ProfileView: React.FC<ProfileViewProps> = ({ 
  user, 
  isOwnProfile = false, 
  isFollowing = false, 
  onToggleFollow,
  onOpenAdmin,
  onOpenSettings,
  onReportUser,
  reports = [],
  onViewReportTarget,
  allUsers = [],
  onNavigateToProfile
}) => {
  const [tab, setTab] = useState<'stats' | 'reports'>('stats');
  
  // User List Modal State
  const [userListModal, setUserListModal] = useState<{
    isOpen: boolean;
    type: 'following' | 'followers';
    users: User[];
  }>({ isOpen: false, type: 'following', users: [] });

  // Rank Data Logic
  const getNextRankInfo = (currentCP: number) => {
      const LEGEND_TH = 50000;
      const MASTER_TH = 10000;
      const CURATOR_TH = 2500;
      const FINDER_TH = 500;
      const ACOLYTE_TH = 100;

      if (currentCP < ACOLYTE_TH) return { next: 'Acolyte', required: ACOLYTE_TH, prev: 0 };
      if (currentCP < FINDER_TH) return { next: 'Finder', required: FINDER_TH, prev: ACOLYTE_TH };
      if (currentCP < CURATOR_TH) return { next: 'Curator', required: CURATOR_TH, prev: FINDER_TH };
      if (currentCP < MASTER_TH) return { next: 'Master', required: MASTER_TH, prev: CURATOR_TH };
      if (currentCP < LEGEND_TH) return { next: 'Legend', required: LEGEND_TH, prev: MASTER_TH };
      return { next: 'Max Rank', required: LEGEND_TH, prev: MASTER_TH, isMax: true };
  };

  const getMaintenanceInfo = (title: TitleType) => {
     switch(title) {
        case TitleType.LEGEND: return { needed: 2000, label: '2,000' };
        case TitleType.MASTER: return { needed: 800, label: '800' };
        case TitleType.CURATOR: return { needed: 300, label: '300' };
        case TitleType.FINDER: return { needed: 100, label: '100' };
        case TitleType.ACOLYTE: return { needed: 0, label: 'なし (保護)' };
        default: return { needed: 0, label: '-' };
     }
  };

  const rankInfo = getNextRankInfo(user.stats.totalCP || 0);
  const maintenance = getMaintenanceInfo(user.title);
  const rankProgress = rankInfo.isMax 
     ? 100 
     : Math.min(100, Math.max(0, ((user.stats.totalCP || 0) - rankInfo.prev) / (rankInfo.required - rankInfo.prev) * 100));

  const maintenanceStatus = (user.stats.recentCP || 0) >= maintenance.needed ? 'safe' : 'risk';

  const getScoreColor = (score: number) => {
    if (score >= 81) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    if (score >= 61) return 'text-amber-700 bg-amber-50 border-amber-200';
    if (score >= 41) return 'text-orange-700 bg-orange-50 border-orange-200';
    return 'text-red-700 bg-red-50 border-red-200';
  };

  const getScoreStatusLabel = (score: number) => {
    if (score >= 81) return '健全';
    if (score >= 61) return '警告';
    if (score >= 41) return '制限';
    return '凍結';
  };

  const getScoreWidth = (score: number) => {
    return `${Math.max(5, score)}%`;
  };

  const handleOpenUserList = (type: 'following' | 'followers') => {
      let displayedUsers: User[] = [];
      if (allUsers.length > 0) {
          if (type === 'following') {
             displayedUsers = allUsers.slice(0, Math.min(allUsers.length, 5));
          } else {
             displayedUsers = [...allUsers].reverse().slice(0, Math.min(allUsers.length, 8));
          }
      }
      setUserListModal({
          isOpen: true,
          type,
          users: displayedUsers
      });
  };

  return (
    <div className="animate-fade-in max-w-3xl mx-auto pt-8">
      {/* Header */}
      <div className="flex flex-col items-center justify-center text-center mb-10 relative">
         <div className="absolute top-0 right-0 flex gap-2">
            {isOwnProfile ? (
              <>
                {/* Only show Admin button if user has admin privileges */}
                {onOpenAdmin && user.isAdmin && (
                  <Button variant="ghost" size="sm" onClick={onOpenAdmin}>
                    <ShieldCheck size={16} className="mr-1" /> 管理者
                  </Button>
                )}
                <button onClick={onOpenSettings} className="p-2 text-gray-400 hover:text-gray-900 transition-colors">
                    <Settings size={20} />
                </button>
              </>
            ) : (
              <>
                 {onReportUser && (
                   <button 
                     onClick={() => onReportUser(user)}
                     className="p-2 text-gray-300 hover:text-red-500 transition-colors"
                     title="ユーザーを通報"
                   >
                     <Flag size={18} />
                   </button>
                 )}
              </>
            )}
         </div>

         <div className="relative mb-4">
            <div className="p-1 rounded-full bg-white border border-gray-200 shadow-sm">
                <img 
                    src={user.avatar} 
                    alt={user.name} 
                    className="w-32 h-32 rounded-full bg-gray-50 object-cover" 
                />
            </div>
         </div>
         
         <h1 className="text-2xl font-bold text-gray-900 mb-2 tracking-tight">{user.name}</h1>
         
         {/* Title Display (Single Rank) */}
         <div className="mb-5">
            <UserTitle title={user.title} isPremium={user.isPremium} size="md" />
         </div>

         {/* Follow Counts */}
         <div className="flex items-center gap-8 mb-5 text-sm">
             <button onClick={() => handleOpenUserList('following')} className="hover:underline flex items-center gap-1.5 group">
                 <span className="font-bold text-gray-900 group-hover:text-black text-lg">{user.stats.followingCount}</span>
                 <span className="text-gray-500">フォロー中</span>
             </button>
             <button onClick={() => handleOpenUserList('followers')} className="hover:underline flex items-center gap-1.5 group">
                 <span className="font-bold text-gray-900 group-hover:text-black text-lg">{user.stats.followersCount}</span>
                 <span className="text-gray-500">フォロワー</span>
             </button>
         </div>

         {/* Stats Row */}
         <div className="flex items-center gap-3 text-sm text-gray-500 mb-6 bg-white px-4 py-2 rounded-full border border-gray-200 shadow-sm">
             <span className="text-xs">{new Date(user.createdAt).toLocaleDateString()} 登録</span>
             <span className="w-px h-4 bg-gray-300"></span>
             
             <div className="flex items-center gap-1.5" title="投稿へのいいね数">
                 <Package size={14} className="text-gray-400" />
                 <span className="font-bold text-gray-900">{user.stats.productLikesReceived}</span>
             </div>

             <div className="flex items-center gap-1.5" title="コメントへのいいね数">
                 <MessageSquare size={14} className="text-gray-400" />
                 <span className="font-bold text-gray-900">{user.stats.commentLikesReceived}</span>
             </div>

             <span className="text-xs text-gray-400 ml-1">Received</span>
         </div>

         {!isOwnProfile && onToggleFollow && (
             <Button 
                onClick={onToggleFollow}
                variant={isFollowing ? "secondary" : "primary"}
                size="md"
                className="min-w-[140px]"
             >
                {isFollowing ? 'フォロー中' : 'フォローする'}
             </Button>
         )}
      </div>

      <div className="grid gap-6">
        
        {/* Warning Banner for Low Trust Score */}
        {user.trustScore <= 40 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
               <div className="bg-red-100 text-red-600 p-2 rounded-full shrink-0">
                  <AlertOctagon size={24} />
               </div>
               <div>
                  <h3 className="text-red-800 font-bold mb-1">アカウントが制限されています</h3>
                  <p className="text-red-700 text-sm leading-relaxed">
                     信頼スコアが低下したため、一部の機能（投稿、いいね、コメントなど）が制限されています。
                     コミュニティガイドラインを確認し、誠実な活動を心がけてください。
                  </p>
               </div>
            </div>
        )}

        {/* Rank & Contribution Dashboard */}
        <section className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
               <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                  <Trophy size={16} className="text-gray-500"/> 貢献ランクステータス
               </h3>
               <div className="text-xs text-gray-500">
                  Total CP: <span className="font-bold text-gray-900">{user.stats.totalCP?.toLocaleString()}</span>
               </div>
            </div>
            
            <div className="p-6">
               {/* Progress Bar */}
               <div className="mb-6">
                  <div className="flex justify-between text-xs mb-2">
                     <span className="font-bold text-gray-900">{user.title}</span>
                     {!rankInfo.isMax && <span className="text-gray-500">Next: <span className="font-bold text-gray-900">{rankInfo.next}</span> ({rankInfo.required.toLocaleString()} CP)</span>}
                  </div>
                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                     <div className="h-full bg-gray-800 transition-all duration-1000" style={{ width: `${rankProgress}%` }}></div>
                  </div>
                  {!rankInfo.isMax && <div className="text-[10px] text-right text-gray-400 mt-1">あと {(rankInfo.required - (user.stats.totalCP || 0)).toLocaleString()} CPで昇格</div>}
               </div>

               {/* Maintenance Status */}
               <div className={`flex items-start gap-4 p-4 rounded-lg border ${maintenanceStatus === 'safe' ? 'bg-white border-gray-200' : 'bg-amber-50 border-amber-100'}`}>
                   <div className={`p-2 rounded-full shadow-sm border ${maintenanceStatus === 'safe' ? 'bg-white text-gray-600 border-gray-200' : 'bg-white text-amber-600 border-amber-100'}`}>
                      <Info size={20} />
                   </div>
                   <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                         <span className="text-xs font-bold text-gray-700 block">ランク維持 (3ヶ月)</span>
                         <span className={`text-xs font-bold px-2 py-0.5 rounded ${maintenanceStatus === 'safe' ? 'bg-gray-100 text-gray-700' : 'bg-amber-100 text-amber-800'}`}>
                             {maintenanceStatus === 'safe' ? '維持確実 (Safe)' : '降格注意 (At Risk)'}
                         </span>
                      </div>
                      
                      <div className="text-xs text-gray-500 mb-2">
                         必要な直近CP: <span className="font-medium text-gray-900">{maintenance.label}</span> / 現在: <span className={`font-bold ${maintenanceStatus === 'safe' ? 'text-gray-900' : 'text-amber-700'}`}>{(user.stats.recentCP || 0).toLocaleString()}</span>
                      </div>
                      
                      <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                         <div 
                           className={`h-full ${maintenanceStatus === 'safe' ? 'bg-gray-700' : 'bg-amber-500'}`} 
                           style={{ width: `${Math.min(100, (user.stats.recentCP || 0) / Math.max(1, maintenance.needed) * 100)}%` }}
                         ></div>
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1.5 opacity-80">
                         ※毎月1日に判定されます。維持ラインを下回ると1ランク降格します。
                      </p>
                   </div>
               </div>
            </div>
        </section>

        {/* Badges Collection Card */}
        <section className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Shield size={16} className="text-gray-500" /> 獲得バッジ・実績
            </h3>
            <div className="flex flex-wrap gap-3">
                {user.badges.length > 0 ? (
                    user.badges.map(badge => (
                        <Badge key={badge} type={badge} size="md" />
                    ))
                ) : (
                    <p className="text-gray-400 text-sm">獲得したバッジはまだありません。</p>
                )}
            </div>
        </section>

        {isOwnProfile && (
            <section className="bg-gray-900 rounded-xl p-5 border border-gray-800 text-white flex items-center justify-between shadow-md">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <Heart size={16} className="text-gray-300" fill="currentColor" />
                        <h3 className="font-bold text-sm">本日の投票権</h3>
                    </div>
                    <p className="text-xs text-gray-400">信頼スコアに基づき制限されています。</p>
                </div>
                <div className="text-right">
                    <div className="text-2xl font-bold">
                        {Math.max(0, (user.dailyLikeLimit || 10) - (user.dailyLikeCount || 0))} 
                        <span className="text-sm font-normal text-gray-500 mx-1">/</span> 
                        <span className="text-lg text-gray-400">{user.dailyLikeLimit || 10}</span>
                    </div>
                </div>
            </section>
        )}

        {/* Trust Score Card */}
        <section className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
           <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-900 text-sm">信頼スコア (Trust Score)</h3>
              <div className={`text-xs font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${getScoreColor(user.trustScore)}`}>
                 {user.trustScore <= 40 && <Lock size={12} />}
                 {user.trustScore > 40 && user.trustScore <= 80 && <AlertTriangle size={12} />}
                 {user.trustScore > 80 && <CheckCircle size={12} />}
                 {getScoreStatusLabel(user.trustScore)}
              </div>
           </div>
           
           <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
              <div 
                className={`absolute top-0 left-0 h-full transition-all duration-500 rounded-full ${
                    user.trustScore >= 81 ? 'bg-emerald-500' :
                    user.trustScore >= 61 ? 'bg-amber-500' :
                    user.trustScore >= 41 ? 'bg-orange-500' : 'bg-red-500'
                }`}
                style={{ width: getScoreWidth(user.trustScore) }}
              ></div>
           </div>
           <div className="flex justify-between text-[10px] text-gray-400 font-mono mt-1">
              <span>0</span>
              <span>100</span>
           </div>
        </section>

        {isOwnProfile && (
            <div className="mt-6">
                <div className="flex gap-6 border-b border-gray-200 mb-6">
                    <button 
                        onClick={() => setTab('stats')}
                        className={`pb-3 text-sm font-bold transition-all border-b-2 ${tab === 'stats' ? 'text-gray-900 border-gray-900' : 'text-gray-500 border-transparent hover:text-gray-700'}`}
                    >
                        統計データ
                    </button>
                    <button 
                        onClick={() => setTab('reports')}
                        className={`pb-3 text-sm font-bold transition-all border-b-2 ${tab === 'reports' ? 'text-gray-900 border-gray-900' : 'text-gray-500 border-transparent hover:text-gray-700'}`}
                    >
                        報告履歴 ({reports.length})
                    </button>
                </div>

                {tab === 'stats' && (
                    <section className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm animate-fade-in">
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={MOCK_LIKE_HISTORY}>
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
                                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#9ca3af'}} />
                                    <Tooltip 
                                        cursor={{fill: '#f9fafb'}}
                                        contentStyle={{borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 2px 4px rgba(0,0,0,0.05)'}}
                                    />
                                    <Bar dataKey="likes" radius={[4, 4, 0, 0]}>
                                        {MOCK_LIKE_HISTORY.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={index === MOCK_LIKE_HISTORY.length - 1 ? '#111827' : '#cbd5e1'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </section>
                )}

                {tab === 'reports' && (
                    <div className="space-y-4 animate-fade-in">
                        {reports.map(report => (
                            <div key={report.id} className="bg-white border border-gray-200 p-4 rounded-lg">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <div className="font-bold text-sm text-gray-900 mb-0.5">{report.targetName}</div>
                                        <div className="text-xs text-gray-500 flex items-center gap-2">
                                            <span>{new Date(report.createdAt).toLocaleDateString()}</span>
                                            <span>•</span>
                                            <span>{report.reason}</span>
                                        </div>
                                    </div>
                                    
                                    <span className={`text-[10px] font-bold px-2 py-1 rounded border ${
                                        report.status === 'resolved' 
                                            ? 'bg-gray-100 text-gray-600 border-gray-200'
                                            : 'bg-yellow-50 text-yellow-800 border-yellow-200'
                                    }`}>
                                        {report.status === 'pending' && '審査中'}
                                        {report.status === 'resolved' && (report.result === 'restored' ? '問題なし' : '削除/処分済')}
                                    </span>
                                </div>
                                <div className="flex justify-end pt-2 border-t border-gray-100">
                                    {onViewReportTarget && (
                                        <button 
                                            onClick={() => onViewReportTarget(report)}
                                            className="text-xs font-bold text-gray-900 flex items-center gap-1 hover:underline underline-offset-4"
                                        >
                                            詳細を確認 <ExternalLink size={12} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        )}
      </div>

      <UserListModal 
         isOpen={userListModal.isOpen}
         onClose={() => setUserListModal({...userListModal, isOpen: false})}
         title={userListModal.type === 'following' ? 'フォロー中' : 'フォロワー'}
         users={userListModal.users}
         onNavigateToProfile={onNavigateToProfile}
      />
    </div>
  );
};
