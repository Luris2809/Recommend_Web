
import React, { useState, useMemo } from 'react';
import { User, Product, Comment, TimeFilter, ProductAchievementType, RecommendationType } from '../types';
import { X, Heart, MessageSquare, ExternalLink, Tag, Users, Sparkles, Flag, Send, Pencil, Trash2, UserPlus, UserCheck, ThumbsDown, ArrowDownUp, Edit3, AlertTriangle, Reply, Trophy, Crown, Calendar, DollarSign, Lightbulb, Clock, Smartphone, Music, Gamepad2, MapPin, ShoppingBag, User as UserIcon } from 'lucide-react';
import { Button } from './Button';
import { UserTitle } from './UserTitle';
import { UserListModal } from './UserListModal';

interface ProductDetailModalProps {
  product: Product | null;
  comments: Comment[];
  isOpen: boolean;
  onClose: () => void;
  relatedProducts: Product[];
  onProductClick: (product: Product) => void;
  onLike: (id: string) => void;
  hasLiked: boolean;
  onAddComment: (productId: string, text: string, parentId?: string) => void;
  onReport?: (product: Product) => void;
  onReportComment?: (comment: Comment) => void;
  currentUser: User | null;
  onEditComment: (commentId: string, text: string) => void;
  onDeleteComment: (commentId: string) => void;
  onLikeComment: (commentId: string) => void;
  onBadComment: (commentId: string) => void;
  onEditProduct?: (product: Product) => void;
  timeFilter: TimeFilter;
  isFollowing?: boolean;
  onToggleFollow?: () => void;
  onSearch?: (query: string) => void;
  onNavigateToProfile?: (user: User) => void;
  allUsers?: User[];
}

type CommentSortType = 'newest' | 'oldest' | 'likes';

const getRelativeTime = (isoString: string) => {
  const date = new Date(isoString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'たった今';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}分前`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}時間前`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}日前`;
  return date.toLocaleDateString();
};

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({ 
  product, 
  comments,
  isOpen, 
  onClose, 
  relatedProducts,
  onProductClick,
  onLike, 
  hasLiked,
  onAddComment,
  onReport,
  onReportComment,
  currentUser,
  onEditComment,
  onDeleteComment,
  onLikeComment,
  onBadComment,
  onEditProduct,
  timeFilter,
  isFollowing,
  onToggleFollow,
  onSearch,
  onNavigateToProfile,
  allUsers = []
}) => {
  const [commentText, setCommentText] = useState('');
  const [commentSort, setCommentSort] = useState<CommentSortType>('newest');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [showLikersModal, setShowLikersModal] = useState(false);

  const sortedRootComments = useMemo(() => {
    const rootComments = comments.filter(c => !c.parentId);
    return [...rootComments].sort((a, b) => {
      if (commentSort === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (commentSort === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (commentSort === 'likes') {
        if (b.likes !== a.likes) return b.likes - a.likes;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return 0;
    });
  }, [comments, commentSort]);

  const likers = useMemo(() => {
    if (!product) return [];
    return product.likedBy
        .map(id => allUsers.find(u => u.id === id))
        .filter((u): u is User => !!u);
  }, [product, allUsers]);

  const lastLikedInfo = useMemo(() => {
    if (!product || !product.likeHistory || product.likeHistory.length === 0) return null;
    const sorted = [...product.likeHistory].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const latest = sorted[0];
    const relTime = getRelativeTime(latest.timestamp);
    const isHot = (new Date().getTime() - new Date(latest.timestamp).getTime()) < 3600 * 1000;
    return { text: relTime, isHot };
  }, [product?.likeHistory]);

  const getReplies = (parentId: string) => {
      return comments
        .filter(c => c.parentId === parentId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  };

  const getAchievementStyle = (type: ProductAchievementType) => {
    switch(type) {
        case ProductAchievementType.HALL_OF_FAME:
            return { bg: 'bg-slate-900', text: 'text-yellow-400', border: 'border-slate-800', icon: Crown };
        case ProductAchievementType.BEST:
            return { bg: 'bg-indigo-600', text: 'text-white', border: 'border-indigo-700', icon: Sparkles };
        case ProductAchievementType.WEEKLY:
            return { bg: 'bg-blue-600', text: 'text-white', border: 'border-blue-700', icon: Trophy };
        case ProductAchievementType.DAILY:
            return { bg: 'bg-amber-500', text: 'text-white', border: 'border-amber-600', icon: Calendar };
        default:
            return { bg: 'bg-gray-100', text: 'text-gray-800', border: 'border-gray-200', icon: Trophy };
    }
  };

  const getTypeIcon = (type: RecommendationType) => {
      switch (type) {
          case 'gadget': return <Smartphone size={16} />;
          case 'music': return <Music size={16} />;
          case 'game': return <Gamepad2 size={16} />;
          case 'concept': return <Lightbulb size={16} />;
          case 'place': return <MapPin size={16} />;
          case 'service': return <ShoppingBag size={16} />;
          case 'person': return <UserIcon size={16} />;
          default: return <Sparkles size={16} />;
      }
  };

  if (!isOpen || !product) return null;

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim()) {
      onAddComment(product.id, commentText);
      setCommentText('');
    }
  };

  const handleSubmitReply = (e: React.FormEvent, parentId: string) => {
      e.preventDefault();
      if (replyText.trim()) {
          onAddComment(product.id, replyText, parentId);
          setReplyText('');
          setReplyingToId(null);
      }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (commentText.trim()) {
        onAddComment(product.id, commentText);
        setCommentText('');
      }
    }
  };

  const handleReplyKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, parentId: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (replyText.trim()) {
        onAddComment(product.id, replyText, parentId);
        setReplyText('');
        setReplyingToId(null);
      }
    }
  };

  const handleStartEdit = (comment: Comment) => {
    setEditingCommentId(comment.id);
    setEditingText(comment.text);
    setReplyingToId(null);
  };

  const handleSaveEdit = () => {
    if (editingCommentId && editingText.trim()) {
      onEditComment(editingCommentId, editingText);
      setEditingCommentId(null);
      setEditingText('');
    }
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingText('');
  };

  const getTimeLabel = () => {
    switch(timeFilter) {
      case 'daily': return '今日';
      case 'weekly': return '今週';
      case 'monthly': return '今月';
      case 'yearly': return '今年';
      case 'allTime': return '全期間';
      default: return '';
    }
  };

  const remainingLikes = currentUser 
    ? Math.max(0, (currentUser.dailyLikeLimit || 10) - (currentUser.dailyLikeCount || 0))
    : 0;

  const isOwnProduct = currentUser && currentUser.id === product.submittedBy.id;

  const renderComment = (comment: Comment, isReply = false) => {
      const isOwner = currentUser?.id === comment.userId;
      const isEditing = editingCommentId === comment.id;
      const isReplying = replyingToId === comment.id;
      const hasLikedComment = currentUser && comment.likedBy && comment.likedBy.includes(currentUser.id);
      const hasBaddedComment = currentUser && comment.baddedBy && comment.baddedBy.includes(currentUser.id);
      const replies = isReply ? [] : getReplies(comment.id);
      
      const isLowQuality = comment.bads >= 3;

      return (
        <div key={comment.id} className={`${isReply ? 'ml-10 mt-2 border-l-2 border-gray-100 pl-3' : 'mb-3'}`}>
            <div className={`group bg-white p-3 rounded-lg border shadow-sm transition-colors ${isReply ? 'bg-gray-50/50' : ''} ${isLowQuality ? 'border-red-100 opacity-60' : 'border-gray-100 hover:border-blue-100'}`}>
                <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                        <img src={comment.userAvatar} alt="" className="w-6 h-6 rounded-full" />
                        <span className="text-xs font-bold text-gray-900">{comment.userName}</span>
                        <span className="text-[10px] text-gray-400">{new Date(comment.createdAt).toLocaleDateString()}</span>
                        {isLowQuality && <span className="text-[10px] bg-red-100 text-red-600 px-1 rounded">低評価多数</span>}
                    </div>
                    <div className="flex items-center gap-1">
                        {isOwner ? (
                        <>
                            <button 
                            type="button"
                            onClick={(e) => { e.preventDefault(); handleStartEdit(comment); }} 
                            className={`text-gray-400 hover:text-blue-600 transition-colors p-2 rounded-full hover:bg-blue-50 ${isEditing ? 'text-blue-600 bg-blue-50' : ''}`}
                            disabled={isEditing}
                            >
                            <Pencil size={14} />
                            </button>
                            <button 
                            type="button"
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (window.confirm('コメントを削除しますか？')) onDeleteComment(comment.id); }} 
                            className="text-gray-400 hover:text-red-600 transition-colors p-2 rounded-full hover:bg-red-50" 
                            >
                            <Trash2 size={14} />
                            </button>
                        </>
                        ) : (
                        onReportComment && (
                            <button onClick={() => onReportComment(comment)} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-2 rounded-full hover:bg-red-50">
                            <Flag size={14} />
                            </button>
                        )
                        )}
                    </div>
                </div>

                {isEditing ? (
                    <div className="mt-2 animate-fade-in">
                        <textarea 
                            className="w-full border border-blue-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-white text-gray-900 shadow-sm appearance-none"
                            value={editingText}
                            onChange={e => setEditingText(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Escape') handleCancelEdit(); else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSaveEdit(); }}
                            rows={3} autoFocus placeholder="コメントを編集..."
                        />
                        <div className="flex justify-end gap-2 mt-2">
                            <button onClick={handleCancelEdit} className="text-xs text-gray-500 hover:text-gray-700 font-medium px-3 py-1.5 rounded hover:bg-gray-100 transition-colors">キャンセル</button>
                            <Button size="sm" onClick={handleSaveEdit} className="h-8 text-xs px-4">保存</Button>
                        </div>
                    </div>
                ) : (
                    <p className={`text-sm ml-8 whitespace-pre-wrap leading-relaxed ${isLowQuality ? 'text-gray-400' : 'text-gray-900'}`}>{comment.text}</p>
                )}

                {!isEditing && (
                    <div className="flex items-center gap-3 mt-2 ml-8">
                        <button 
                            onClick={() => onLikeComment(comment.id)}
                            className={`flex items-center gap-1 text-xs font-medium transition-colors px-2 py-1 rounded-full ${hasLikedComment ? 'text-amber-700 bg-amber-100 hover:bg-amber-200' : 'text-gray-500 hover:text-amber-600 hover:bg-amber-50'}`}
                            title="このコメントは参考になりましたか？"
                        >
                            <Lightbulb size={12} fill={hasLikedComment ? "currentColor" : "none"} />
                            {comment.likes > 0 && <span>{comment.likes}</span>}
                            <span className={comment.likes > 0 ? "hidden sm:inline" : ""}>参考になった</span>
                        </button>
                        <button
                            onClick={() => onBadComment(comment.id)}
                            className={`flex items-center gap-1 text-xs font-medium transition-colors px-2 py-1 rounded-full ${hasBaddedComment ? 'text-red-700 bg-red-100' : 'text-gray-400 hover:text-red-600 hover:bg-gray-100'}`}
                            title="役に立たない・不適切"
                        >
                            <ThumbsDown size={12} fill={hasBaddedComment ? "currentColor" : "none"} />
                            {comment.bads > 0 && <span>{comment.bads}</span>}
                        </button>
                        {!isReply && (
                            <button
                                onClick={() => { setReplyingToId(isReplying ? null : comment.id); setReplyText(''); }}
                                className={`flex items-center gap-1 text-xs font-medium transition-colors px-2 py-1 rounded-full ${isReplying ? 'text-blue-600 bg-blue-50' : 'text-gray-500 hover:text-blue-600 hover:bg-gray-100'}`}
                            >
                                <Reply size={12} /> 返信
                            </button>
                        )}
                    </div>
                )}
            </div>
            {isReplying && (
                <div className="ml-10 mt-2 animate-fade-in flex gap-2 items-center">
                    <img src={currentUser?.avatar || 'https://via.placeholder.com/32'} alt="" className="w-6 h-6 rounded-full opacity-50" />
                    <form onSubmit={(e) => handleSubmitReply(e, comment.id)} className="flex-1 flex gap-2">
                         <input type="text" value={replyText} onChange={(e) => setReplyText(e.target.value)} onKeyDown={(e) => handleReplyKeyDown(e, comment.id)} className="flex-1 border border-gray-300 rounded-full px-4 py-1.5 text-xs focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900" placeholder="返信を入力..." autoFocus />
                         <button type="submit" disabled={!replyText.trim()} className="p-1.5 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50"><Send size={12} /></button>
                    </form>
                </div>
            )}
            {replies.length > 0 && <div className="mt-2">{replies.map(reply => renderComment(reply, true))}</div>}
        </div>
      );
  };

  return (
    <>
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl flex flex-col md:flex-row overflow-y-auto md:overflow-hidden md:h-[85vh] max-h-[90vh]">
        <div className="w-full md:w-3/5 bg-gray-50 flex flex-col md:h-full md:overflow-hidden relative">
          <div className="relative h-64 md:h-72 w-full bg-gray-200 shrink-0">
            <img src={product.imageUrl} alt={product.name} className={`w-full h-full object-cover ${product.status === 'quarantined' ? 'grayscale opacity-50' : ''}`} onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/800x600?text=No+Image')} />
            <button onClick={onClose} className="absolute top-4 left-4 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors md:hidden z-10"><X size={20} /></button>
            {product.status === 'quarantined' && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                <div className="bg-red-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg">
                  <AlertTriangle size={20} /> 審査中・隔離コンテンツ
                </div>
              </div>
            )}
          </div>
          
          <div className="p-6 md:flex-1 md:overflow-y-auto md:min-h-0 pb-24">
             {product.status === 'quarantined' && (
               <div className="bg-red-50 border border-red-200 text-red-800 p-3 rounded-lg mb-4 text-sm font-medium flex items-start gap-2">
                 <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                 <div>このコンテンツは現在審査中のため、一般のユーザーには表示されていません。</div>
               </div>
             )}

             <div className="flex items-start justify-between mb-2">
                <div className="flex flex-wrap gap-2 items-center">
                   <span className="flex items-center gap-1 text-[10px] font-bold bg-gray-900 text-white px-2 py-1 rounded border border-gray-900">
                      {getTypeIcon(product.recType)} {product.recType.toUpperCase()}
                   </span>
                   <button onClick={() => onSearch && onSearch(product.category)} disabled={!onSearch} className={`text-xs font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded uppercase tracking-wider border border-blue-100 transition-colors ${onSearch ? 'hover:bg-blue-100 hover:text-blue-900 cursor-pointer' : ''}`}>{product.category}</button>
                </div>
                <div className="flex items-center gap-3">
                   <span className="text-xs text-gray-500 font-medium">{new Date(product.createdAt).toLocaleDateString()}</span>
                   {currentUser && onEditProduct && (
                      <button onClick={() => onEditProduct(product)} className="text-gray-400 hover:text-blue-600 transition-colors p-1 hover:bg-blue-50 rounded flex items-center gap-1 text-xs"><Edit3 size={14} /> 編集</button>
                   )}
                   {onReport && (
                     <button onClick={() => onReport(product)} className="text-gray-400 hover:text-red-600 transition-colors p-1 hover:bg-red-50 rounded flex items-center gap-1 text-xs"><Flag size={14} /> 通報</button>
                   )}
                </div>
             </div>
             
             <h2 className="text-2xl font-bold text-gray-900 mb-2 leading-tight">{product.name}</h2>
             
             {/* Specs / Attributes */}
             <div className="flex flex-wrap gap-x-6 gap-y-2 mb-4 text-sm text-gray-600 bg-gray-100/50 p-3 rounded-lg border border-gray-100">
                  {product.maker && (
                    <div className="flex items-center gap-1.5 font-bold text-gray-800">
                       <span className="text-[10px] text-gray-400 font-normal uppercase tracking-wider">MAKER / CREATOR</span>
                       <span>{product.maker}</span>
                    </div>
                  )}
                  {product.releaseDate && (
                    <div className="flex items-center gap-1.5">
                       <Calendar size={14} className="text-gray-400" />
                       <span>{product.releaseDate}</span>
                    </div>
                  )}
                  {product.price && (
                    <div className="flex items-center gap-1.5">
                       <DollarSign size={14} className="text-gray-400" />
                       <span>¥{product.price.toLocaleString()}</span>
                    </div>
                  )}
             </div>
             
             <div className="flex flex-wrap gap-2 mb-6">
                {product.tags.map(tag => (
                   <button key={tag} onClick={() => onSearch && onSearch(tag)} className={`flex items-center gap-1 text-xs text-gray-700 bg-white border border-gray-200 px-2 py-1 rounded-full font-medium transition-colors ${onSearch ? 'hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 cursor-pointer' : ''}`} disabled={!onSearch}>
                      <Tag size={12} className="text-gray-400" /> #{tag}
                   </button>
                ))}
             </div>

             <p className="text-gray-900 leading-relaxed mb-6 text-sm md:text-base whitespace-pre-wrap">{product.description}</p>

             {/* 🏆 Product Achievements Section */}
             {product.achievements && product.achievements.length > 0 && (
                <section className="mb-6 p-4 bg-yellow-50/50 rounded-xl border border-yellow-100/80">
                    <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                        <Trophy size={16} className="text-amber-500" /> 獲得した称号・殿堂入り実績
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {product.achievements.sort((a,b) => new Date(b.awardedAt).getTime() - new Date(a.awardedAt).getTime()).map(ach => {
                            const style = getAchievementStyle(ach.type);
                            const Icon = style.icon;
                            return (
                                <div key={ach.id} className={`flex items-center gap-2 p-2 rounded-lg border ${style.bg} ${style.border}`}>
                                    <div className="p-1.5 bg-white/20 rounded-md shadow-sm shrink-0">
                                        <Icon size={14} className={style.text} />
                                    </div>
                                    <span className={`text-xs font-bold ${style.text}`}>{ach.displayText}</span>
                                </div>
                            );
                        })}
                    </div>
                </section>
             )}

             <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-gray-200 shadow-sm mb-6">
                <div className={`flex items-center gap-3 ${onNavigateToProfile ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`} onClick={() => onNavigateToProfile && onNavigateToProfile(product.submittedBy)}>
                    <img src={product.submittedBy.avatar} alt={product.submittedBy.name} className="w-10 h-10 rounded-full border border-gray-100" />
                    <div>
                        <div className="text-sm font-bold text-gray-900">{product.submittedBy.name}</div>
                        <div className="mt-0.5">
                            <UserTitle title={product.submittedBy.title} isPremium={product.submittedBy.isPremium} size="sm" />
                        </div>
                    </div>
                </div>
                {!isOwnProduct && onToggleFollow && (
                    <Button size="sm" variant={isFollowing ? "secondary" : "primary"} onClick={onToggleFollow} className={isFollowing ? "text-gray-600 border-gray-200" : ""}>
                        {isFollowing ? <><UserCheck size={16} className="mr-1"/> フォロー中</> : <><UserPlus size={16} className="mr-1"/> フォロー</>}
                    </Button>
                )}
             </div>

             <div className="flex flex-col gap-3 mb-8">
                <div className="flex items-center gap-4">
                    <Button onClick={() => onLike(product.id)} variant={hasLiked ? "secondary" : "primary"} className={`flex-1 gap-2 ${hasLiked ? 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100' : 'bg-gray-900 text-white hover:bg-gray-800'}`}>
                        <Heart size={18} fill={hasLiked ? "currentColor" : "none"} />
                        {hasLiked ? 'いいね済み' : 'いいね！'}
                        <span className={`ml-1 text-xs font-normal ${hasLiked ? 'text-red-700' : 'text-gray-300'}`}>{product.likes[timeFilter]} ({getTimeLabel()})</span>
                    </Button>
                    {product.sourceUrl ? (
                        <a href={product.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold text-gray-700 hover:text-gray-900 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-sm">
                            <ExternalLink size={18} /> ソースを見る
                        </a>
                    ) : (
                        <a href={`https://www.google.com/search?q=${encodeURIComponent(product.name + (product.maker ? ' ' + product.maker : ''))}`} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 py-2 text-sm font-bold text-gray-700 hover:text-gray-900 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-sm">
                            <ExternalLink size={18} /> 検索
                        </a>
                    )}
                </div>
                <div className="flex items-center justify-between px-1">
                    <button onClick={() => setShowLikersModal(true)} className="text-xs font-medium text-gray-500 hover:text-gray-900 hover:underline flex items-center gap-1.5 group transition-colors" disabled={product.likedBy.length === 0}>
                        <div className="flex -space-x-1.5">
                            {likers.slice(0, 3).map(u => (<img key={u.id} src={u.avatar} className="w-5 h-5 rounded-full border border-white bg-gray-100 object-cover" alt="" />))}
                            {product.likedBy.length === 0 && <div className="w-5 h-5 rounded-full bg-gray-100 border border-white flex items-center justify-center"><Heart size={10} className="text-gray-300"/></div>}
                        </div>
                        <span className="group-hover:text-blue-600">{product.likedBy.length > 0 ? `${product.likedBy.length}人がいいねしました` : 'まだいいねがありません'}</span>
                    </button>
                    {lastLikedInfo && (
                        <div className="text-right">
                            <span className={`text-xs flex items-center gap-1 ${lastLikedInfo.isHot ? 'text-pink-600 font-bold animate-pulse' : 'text-gray-400'}`}>
                                {lastLikedInfo.isHot && <Sparkles size={10} />} 最後のいいね: {lastLikedInfo.text}
                            </span>
                            {currentUser && <div className="text-[10px] text-gray-400 mt-0.5">残り投票数: <span className="font-bold text-gray-600">{remainingLikes}</span></div>}
                        </div>
                    )}
                    {!lastLikedInfo && currentUser && <div className="text-xs text-gray-400">残り投票数: <span className="font-bold text-gray-600">{remainingLikes}</span></div>}
                </div>
             </div>

             <div className="border-t border-gray-200 pt-6">
               <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-800 flex items-center gap-2"><MessageSquare size={18} /> コメント ({comments.length})</h3>
                  <div className="flex items-center gap-2">
                    <div className="relative group">
                      <select value={commentSort} onChange={(e) => setCommentSort(e.target.value as CommentSortType)} className="appearance-none bg-gray-50 border border-gray-200 text-gray-700 text-xs font-medium rounded-lg py-1.5 pl-3 pr-8 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer hover:bg-gray-100 transition-colors">
                        <option value="newest">新しい順</option>
                        <option value="oldest">古い順</option>
                        <option value="likes">参考になった順</option>
                      </select>
                      <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-gray-400"><ArrowDownUp size={12} /></div>
                    </div>
                  </div>
               </div>
               <form onSubmit={handleSubmitComment} className="flex gap-3 mb-6 items-start">
                  <textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} onKeyDown={handleKeyDown} className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none h-16 overflow-y-auto bg-white text-gray-900 placeholder-gray-500 appearance-none" placeholder="コメントを追加... (Shift+Enterで改行)" />
                  <Button type="submit" size="sm" disabled={!commentText.trim()} className="mt-1"><Send size={16} /></Button>
               </form>
               <div className="space-y-1">
                 {sortedRootComments.length === 0 ? <p className="text-sm text-gray-500 text-center py-4 bg-gray-100 rounded-lg">コメントはまだありません。</p> : sortedRootComments.map(comment => renderComment(comment))}
               </div>
             </div>
          </div>
        </div>

        <div className="w-full md:w-2/5 border-l border-gray-200 flex flex-col bg-white md:h-full relative">
           <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-white sticky top-0 z-10">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Sparkles size={18} className="text-yellow-500" /> 関連アイテム</h3>
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600 hidden md:block p-1 hover:bg-gray-100 rounded-full transition-colors"><X size={24} /></button>
           </div>
           <div className="p-4 space-y-4 md:flex-1 md:overflow-y-auto md:min-h-0 pb-20">
              <div className="text-xs text-gray-500 font-medium mb-2 px-1">このアイテムに興味がある人は、こちらもチェックしています</div>
              {relatedProducts.length > 0 ? (
                 relatedProducts.map(rel => {
                    const commonLikersCount = rel.likedBy.filter(uid => product.likedBy.includes(uid)).length;
                    return (
                    <div key={rel.id} onClick={() => onProductClick(rel)} className="flex flex-col gap-2 p-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors border border-transparent hover:border-gray-200 group">
                       <div className="flex gap-3">
                           <img src={rel.imageUrl} alt={rel.name} className="w-16 h-16 rounded-lg object-cover bg-gray-100 border border-gray-100" onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/64?text=No+Img')} />
                           <div className="flex-1 min-w-0">
                              <h4 className="text-sm font-bold text-gray-900 line-clamp-2 group-hover:text-blue-600 transition-colors mb-1">{rel.name}</h4>
                              <div className="flex items-center gap-2">
                                 <span className="text-[10px] text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">{rel.category}</span>
                                 {rel.tags.some(t => product.tags.includes(t)) && <span className="text-[10px] flex items-center gap-0.5 text-gray-500"><Tag size={10} /> タグ関連</span>}
                              </div>
                           </div>
                       </div>
                       {commonLikersCount > 0 && <div className="text-[11px] bg-blue-50/50 border border-blue-100 text-blue-800 px-2 py-1.5 rounded-lg flex items-start gap-1.5"><Users size={12} className="mt-0.5 shrink-0 text-blue-600" /><span><span className="font-bold">{product.name}</span>をいいねした<span className="font-bold text-blue-700 mx-1">{commonLikersCount}人</span>がこちらもいいねしています</span></div>}
                    </div>
                 )})
              ) : <div className="text-center py-10 text-gray-500 text-sm">関連商品はまだありません</div>}
           </div>
        </div>
      </div>
    </div>
    <UserListModal isOpen={showLikersModal} onClose={() => setShowLikersModal(false)} title="いいねしたユーザー" users={likers} onNavigateToProfile={onNavigateToProfile} />
    </>
  );
};
