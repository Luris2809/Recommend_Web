
import React, { useMemo, useState } from 'react';
import { Report, Product, PenaltyLevel, User } from '../types';
import { ShieldAlert, CheckCircle, Clock, ExternalLink, Trash2, XCircle, MessageSquare, User as UserIcon, Package, RotateCcw, AlertOctagon, Gavel, X, MessageCircle, LogOut, Users, Bug, Database, Activity, Zap, RefreshCw } from 'lucide-react';
import { Button } from './Button';

interface AdminDashboardProps {
  reports: Report[];
  products: Product[];
  users?: User[];
  comments?: { id: string; status: string }[];
  onDismissReport: (reportId: string, apology?: string) => void;
  onDeleteContent: (reportId: string, targetId: string, note?: string) => void;
  onApplyPenalty?: (userId: string, level: PenaltyLevel, note?: string) => void;
  onUndoAction?: (reportId: string) => void;
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  reports, 
  products,
  users = [],
  comments = [],
  onDismissReport,
  onDeleteContent,
  onApplyPenalty,
  onUndoAction,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'pending' | 'resolved' | 'debug'>('pending');
  
  // Action Modal State
  const [actionDialog, setActionDialog] = useState<{
    isOpen: boolean;
    type: 'delete' | 'restore' | 'penalty';
    report?: Report;
    penaltyLevel?: PenaltyLevel;
  }>({ isOpen: false, type: 'restore' });
  
  const [inputText, setInputText] = useState('');

  // Filter reports
  const pendingReports = useMemo(() => reports.filter(r => r.status === 'pending'), [reports]);
  const resolvedReports = useMemo(() => reports.filter(r => r.status === 'resolved'), [reports]);

  // Group reports by target ID (only for pending view for now)
  const groupedPendingReports = useMemo(() => {
    const groups: Record<string, Report[]> = {};
    pendingReports.forEach(r => {
      if (!groups[r.targetId]) groups[r.targetId] = [];
      groups[r.targetId].push(r);
    });
    return Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  }, [pendingReports]);

  const getTargetIcon = (type: string) => {
    switch (type) {
      case 'product': return <Package size={14} />;
      case 'user': return <UserIcon size={14} />;
      case 'comment': return <MessageSquare size={14} />;
      default: return <ShieldAlert size={14} />;
    }
  };

  const getTargetLabel = (type: string) => {
    switch (type) {
        case 'product': return '商品';
        case 'user': return 'ユーザー';
        case 'comment': return 'コメント';
        default: return 'その他';
    }
  };

  const handleActionClick = (type: 'delete' | 'restore' | 'penalty', report: Report, level?: PenaltyLevel) => {
    setActionDialog({
      isOpen: true,
      type,
      report,
      penaltyLevel: level
    });
    setInputText('');
  };

  const handleSubmitAction = () => {
    const { type, report, penaltyLevel } = actionDialog;
    if (!report) return;

    if (type === 'restore') {
      onDismissReport(report.id, inputText);
    } else if (type === 'delete') {
      onDeleteContent(report.id, report.targetId, inputText);
    } else if (type === 'penalty' && onApplyPenalty && penaltyLevel) {
      const userIdToPenalize = report.targetType === 'user' ? report.targetId : report.reportedBy; 
      onApplyPenalty(userIdToPenalize, penaltyLevel, inputText);
    }

    setActionDialog({ isOpen: false, type: 'restore' });
    setInputText('');
  };

  return (
    <div className="max-w-6xl mx-auto p-4 animate-fade-in relative">
      
      {/* Header & Tabs */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 rounded-t-2xl shadow-lg border-b border-slate-700 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <ShieldAlert className="text-red-400" /> 管理者ダッシュボード
          </h1>
          <p className="text-slate-300 mt-1">コミュニティの健全性を維持するための通報管理センター</p>
        </div>
        <Button 
          variant="secondary" 
          onClick={onClose} 
          className="bg-slate-700 border-slate-600 text-slate-100 hover:bg-slate-600 hover:text-white"
        >
          <LogOut size={16} className="mr-2" /> 管理者モードを終了
        </Button>
      </div>
      
      {/* Tabs */}
      <div className="bg-white border-b border-gray-200 px-6 pt-2 rounded-b-xl shadow-sm mb-6 flex gap-6">
          <button 
             onClick={() => setActiveTab('pending')}
             className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'pending' ? 'border-red-500 text-red-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
             <Clock size={16} /> 未対応
             <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs font-bold">{pendingReports.length}</span>
          </button>
          <button 
             onClick={() => setActiveTab('resolved')}
             className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'resolved' ? 'border-green-500 text-green-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
             <CheckCircle size={16} /> 対応済み
             <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full text-xs font-bold">{resolvedReports.length}</span>
          </button>
          <button 
             onClick={() => setActiveTab('debug')}
             className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${activeTab === 'debug' ? 'border-purple-500 text-purple-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
             <Bug size={16} /> デバッグ
          </button>
      </div>

      {activeTab === 'pending' ? (
        pendingReports.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-gray-100">
             <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
               <CheckCircle size={32} />
             </div>
             <h3 className="text-lg font-bold text-gray-800">未対応の通報はありません</h3>
             <p className="text-gray-500">コミュニティは健全です。</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Pending List */}
            <div className="lg:col-span-2 space-y-6">
               {pendingReports.map(report => (
                 <div key={report.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 border-l-4 border-l-red-500">
                    <div className="flex justify-between items-start mb-2">
                       <div className="flex gap-2">
                           <span className="bg-red-50 text-red-700 border border-red-100 text-xs font-bold px-2 py-1 rounded">
                             {report.reason}
                           </span>
                           <span className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded border bg-gray-50 text-gray-600 border-gray-200">
                             {getTargetIcon(report.targetType)} {getTargetLabel(report.targetType)}
                           </span>
                       </div>
                       <div className="text-right">
                         <span className="text-xs text-gray-500 font-medium block">
                           {new Date(report.createdAt).toLocaleString()}
                         </span>
                       </div>
                    </div>
                    
                    <div className="mb-3">
                      <p className="text-sm text-gray-500 font-medium">対象:</p>
                      <p className="font-bold text-gray-900">{report.targetName}</p>
                      {report.targetType === 'comment' && report.targetContent && (
                          <div className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-100 text-sm text-gray-700 relative">
                             <MessageSquare size={16} className="absolute top-3 left-3 text-gray-400" />
                             <span className="pl-6 block italic">"{report.targetContent}"</span>
                          </div>
                      )}
                    </div>
                    
                    {report.description && (
                      <div className="bg-yellow-50 p-3 rounded-lg text-sm text-yellow-900 mb-3 border border-yellow-100">
                        <span className="font-bold text-yellow-700 text-xs block mb-1">申告者コメント:</span>
                        "{report.description}"
                      </div>
                    )}
                    
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-gray-100">
                       <div className="flex-1 flex gap-2">
                         <Button 
                            variant="secondary" 
                            size="sm"
                            onClick={() => handleActionClick('restore', report)}
                            className="text-green-600 hover:text-green-700 hover:bg-green-50 flex-1 border-gray-200"
                         >
                            <RotateCcw size={14} className="mr-1" /> 復元（問題なし）
                         </Button>
                         <Button 
                            variant="danger" 
                            size="sm"
                            onClick={() => handleActionClick('delete', report)}
                            className="flex-1"
                         >
                            <Trash2 size={14} className="mr-1" /> 
                            {report.targetType === 'user' ? 'BAN' : '削除'}
                         </Button>
                       </div>

                       {/* Penalty Actions */}
                       {onApplyPenalty && (
                           <div className="flex gap-1 border-l pl-2 border-gray-200">
                              <Button 
                                  variant="secondary" size="sm" 
                                  className="text-xs px-2 text-yellow-700 border-yellow-200 bg-yellow-50 hover:bg-yellow-100"
                                  onClick={() => handleActionClick('penalty', report, PenaltyLevel.MINOR)}
                                  title="軽度ペナルティ (-10点)"
                              >
                                  <Gavel size={14} className="mr-1" /> 軽
                              </Button>
                              <Button 
                                  variant="secondary" size="sm" 
                                  className="text-xs px-2 text-orange-700 border-orange-200 bg-orange-50 hover:bg-orange-100"
                                  onClick={() => handleActionClick('penalty', report, PenaltyLevel.MEDIUM)}
                                  title="中度ペナルティ (-20点)"
                              >
                                  <Gavel size={14} className="mr-1" /> 中
                              </Button>
                               <Button 
                                  variant="secondary" size="sm" 
                                  className="text-xs px-2 text-red-700 border-red-200 bg-red-50 hover:bg-red-100"
                                  onClick={() => handleActionClick('penalty', report, PenaltyLevel.SEVERE)}
                                  title="重度ペナルティ (-40点)"
                              >
                                  <AlertOctagon size={14} className="mr-1" /> 重
                              </Button>
                           </div>
                       )}
                    </div>
                 </div>
               ))}
            </div>

            {/* Sidebar Stats */}
            <div className="space-y-6">
               <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                  <h3 className="font-bold text-gray-800 mb-4 border-b border-gray-100 pb-2">頻出ターゲット</h3>
                  <div className="space-y-3">
                    {groupedPendingReports.map(([targetId, items]) => {
                      const firstItem = items[0];
                      return (
                          <div key={targetId} className="flex items-center justify-between">
                          <div className="truncate flex-1 pr-2">
                              <div className="text-sm font-medium text-gray-900 truncate flex items-center gap-1">
                                  {getTargetIcon(firstItem.targetType)} {firstItem.targetName}
                              </div>
                              <div className="text-xs text-gray-500">ID: {targetId}</div>
                          </div>
                          <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-0.5 rounded-full">
                              {items.length}件
                          </span>
                          </div>
                      );
                    })}
                  </div>
               </div>
            </div>
          </div>
        )
      ) : activeTab === 'resolved' ? (
        // RESOLVED TAB
        <div className="space-y-4">
            {resolvedReports.length === 0 ? (
                <div className="text-center py-10 text-gray-500">対応履歴はありません。</div>
            ) : (
                resolvedReports.map(report => (
                    <div key={report.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-200 flex flex-col md:flex-row gap-4 items-start md:items-center">
                        <div className="flex-1">
                             <div className="flex items-center gap-2 mb-1">
                                <span className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded border ${
                                    report.result === 'restored' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
                                }`}>
                                    {report.result === 'restored' && <CheckCircle size={12}/>}
                                    {report.result === 'deleted' && <Trash2 size={12}/>}
                                    {report.result === 'banned' && <XCircle size={12}/>}
                                    {report.result === 'penalized' && <AlertOctagon size={12}/>}
                                    {report.result === 'restored' ? '復元・却下' : 
                                     report.result === 'deleted' ? '削除' :
                                     report.result === 'banned' ? 'BAN' : 'ペナルティ'}
                                </span>
                                <span className="text-sm font-bold text-gray-800">{report.targetName}</span>
                                <span className="text-xs text-gray-400">({getTargetLabel(report.targetType)})</span>
                             </div>
                             
                             <div className="text-xs text-gray-500 flex gap-4 mb-2">
                                <span>理由: {report.reason}</span>
                                <span className="text-gray-300">|</span>
                                <span>{new Date(report.createdAt).toLocaleDateString()}</span>
                             </div>

                             {(report.adminNote || report.adminReply) && (
                                <div className="text-xs bg-gray-50 p-3 rounded border border-gray-100 space-y-1">
                                   {report.adminNote && <div><span className="font-bold text-gray-700">処分理由:</span> {report.adminNote}</div>}
                                   {report.adminReply && <div><span className="font-bold text-blue-600">ユーザーへのメッセージ:</span> {report.adminReply}</div>}
                                </div>
                             )}
                        </div>

                        {onUndoAction && (
                            <Button 
                                variant="ghost" 
                                size="sm" 
                                className="text-gray-400 hover:text-blue-600 shrink-0"
                                onClick={() => {
                                    if(window.confirm('この処分を取り消しますか？\n・削除されたコンテンツは復元されます\n・減点されたスコアは返還されます')) {
                                        onUndoAction(report.id);
                                    }
                                }}
                            >
                                <RotateCcw size={16} className="mr-1" /> 処分の取り消し (Undo)
                            </Button>
                        )}
                    </div>
                ))
            )}
        </div>
      ) : activeTab === 'debug' ? (
        // DEBUG TAB
        <div className="space-y-6">
          {/* System Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <Users size={16} /> <span className="text-xs font-medium">ユーザー数</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">{users.length}</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <Package size={16} /> <span className="text-xs font-medium">投稿数</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">{products.length}</div>
              <div className="text-xs text-gray-400">Active: {products.filter(p => p.status === 'active').length}</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <MessageSquare size={16} /> <span className="text-xs font-medium">コメント数</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">{comments.length}</div>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-200">
              <div className="flex items-center gap-2 text-gray-500 mb-2">
                <ShieldAlert size={16} /> <span className="text-xs font-medium">通報数</span>
              </div>
              <div className="text-2xl font-bold text-gray-900">{reports.length}</div>
              <div className="text-xs text-orange-500">Pending: {pendingReports.length}</div>
            </div>
          </div>

          {/* User List */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Users size={18} /> 登録ユーザー一覧
              </h3>
            </div>
            <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
              {users.length === 0 ? (
                <div className="p-8 text-center text-gray-400">ユーザーがいません</div>
              ) : (
                users.map(user => (
                  <div key={user.id} className="p-4 flex items-center gap-4 hover:bg-gray-50">
                    <img src={user.avatar} alt={user.name} className="w-10 h-10 rounded-full bg-gray-100" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 truncate">{user.name}</span>
                        {user.isAdmin && (
                          <span className="bg-red-100 text-red-700 text-[10px] font-bold px-1.5 py-0.5 rounded">ADMIN</span>
                        )}
                        {user.isPremium && (
                          <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-1.5 py-0.5 rounded">PREMIUM</span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400 flex gap-3">
                        <span>ID: {user.id}</span>
                        <span>Trust: {user.trustScore}</span>
                        <span>CP: {user.stats.totalCP}</span>
                      </div>
                    </div>
                    <div className="text-right text-xs text-gray-400">
                      <div>{user.title}</div>
                      <div>{new Date(user.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2 mb-4">
              <Zap size={18} /> クイックアクション
            </h3>
            <div className="flex flex-wrap gap-2">
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => {
                  console.log('=== DEBUG STATE DUMP ===');
                  console.log('Users:', users);
                  console.log('Products:', products);
                  console.log('Comments:', comments);
                  console.log('Reports:', reports);
                  alert('コンソールにステート情報を出力しました');
                }}
              >
                <Database size={14} className="mr-1" /> ステートをログ出力
              </Button>
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => {
                  const data = { users, products, comments, reports, exportedAt: new Date().toISOString() };
                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `recommendweb-debug-${Date.now()}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <ExternalLink size={14} className="mr-1" /> JSONエクスポート
              </Button>
              <Button 
                variant="secondary" 
                size="sm"
                onClick={() => window.location.reload()}
              >
                <RefreshCw size={14} className="mr-1" /> ページリロード
              </Button>
            </div>
          </div>

          {/* System Info */}
          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-100">
            <h3 className="font-bold text-purple-800 flex items-center gap-2 mb-3">
              <Activity size={18} /> システム情報
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="text-purple-600 font-medium">Build Time</div>
                <div className="text-purple-900">{new Date().toLocaleString()}</div>
              </div>
              <div>
                <div className="text-purple-600 font-medium">Environment</div>
                <div className="text-purple-900">{import.meta.env.MODE || 'development'}</div>
              </div>
              <div>
                <div className="text-purple-600 font-medium">API Key</div>
                <div className="text-purple-900">{import.meta.env.VITE_GEMINI_API_KEY ? '✅ Set' : '❌ Not Set'}</div>
              </div>
              <div>
                <div className="text-purple-600 font-medium">LocalStorage</div>
                <div className="text-purple-900">{typeof localStorage !== 'undefined' ? '✅ Available' : '❌ N/A'}</div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Action Dialog Modal */}
      {actionDialog.isOpen && (
         <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
             <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                 <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
                     <h3 className="font-bold text-gray-900 flex items-center gap-2">
                        {actionDialog.type === 'restore' && <CheckCircle className="text-green-600" size={20} />}
                        {actionDialog.type === 'delete' && <Trash2 className="text-red-600" size={20} />}
                        {actionDialog.type === 'penalty' && <Gavel className="text-orange-600" size={20} />}
                        
                        {actionDialog.type === 'restore' ? '復元・却下処理' : 
                         actionDialog.type === 'delete' ? '削除処理' : 'ペナルティ適用'}
                     </h3>
                     <button onClick={() => setActionDialog({ ...actionDialog, isOpen: false })} className="text-gray-400 hover:text-gray-600">
                         <X size={20} />
                     </button>
                 </div>
                 
                 <div className="p-6">
                     <p className="text-sm text-gray-600 mb-4 bg-blue-50 p-3 rounded text-blue-800 border border-blue-100">
                        {actionDialog.type === 'restore' && "通報を却下し、コンテンツを通常の表示に戻します。ユーザーへのメッセージ（謝罪など）を入力できます。"}
                        {actionDialog.type === 'delete' && "コンテンツを削除（非表示）にします。削除理由を入力してください。"}
                        {actionDialog.type === 'penalty' && `信頼スコアを減点します。理由を入力してください。`}
                     </p>

                     <label className="block text-sm font-medium text-gray-700 mb-1">
                        {actionDialog.type === 'restore' ? 'ユーザーへのメッセージ (任意)' : '理由・備考 (必須)'}
                     </label>
                     <textarea 
                        className="w-full border border-gray-300 rounded-lg p-3 text-sm h-32 resize-none focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
                        placeholder={actionDialog.type === 'restore' ? "ご不便をおかけし申し訳ございません。確認の結果、問題ありませんでした。" : "コミュニティガイドライン違反のため。"}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                     />

                     <div className="flex gap-3 mt-6">
                         <Button variant="ghost" className="flex-1" onClick={() => setActionDialog({ ...actionDialog, isOpen: false })}>キャンセル</Button>
                         <Button 
                            variant={actionDialog.type === 'restore' ? 'primary' : 'danger'} 
                            className="flex-1"
                            onClick={handleSubmitAction}
                            disabled={actionDialog.type !== 'restore' && !inputText.trim()}
                         >
                            実行する
                         </Button>
                     </div>
                 </div>
             </div>
         </div>
      )}

    </div>
  );
};
