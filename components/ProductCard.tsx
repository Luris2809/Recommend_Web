
import React, { useMemo } from 'react';
import { Product, TimeFilter, User, ProductAchievementType, RecommendationType } from '../types';
import { Heart, MessageSquare, UserPlus, UserCheck, Flag, Trophy, Crown, Sparkles, Calendar, Smartphone, Music, Gamepad2, Lightbulb, MapPin, ShoppingBag, User as UserIcon } from 'lucide-react';
import { UserTitle } from './UserTitle';

interface ProductCardProps {
  product: Product;
  timeFilter: TimeFilter;
  customLikeCount?: number;
  onLike: (id: string) => void;
  hasLiked: boolean;
  onNavigateToProfile?: (user: User) => void;
  isFollowing?: boolean;
  onToggleFollow?: (userId: string) => void;
  onClick?: (product: Product) => void;
  onReport?: (product: Product) => void;
}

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

export const ProductCard: React.FC<ProductCardProps> = ({ 
  product, 
  timeFilter, 
  customLikeCount,
  onLike, 
  hasLiked, 
  onNavigateToProfile,
  isFollowing,
  onToggleFollow,
  onClick,
  onReport
}) => {
  const currentLikes = customLikeCount !== undefined 
    ? customLikeCount 
    : (timeFilter === 'custom' ? 0 : product.likes[timeFilter]);

  const lastLikedInfo = useMemo(() => {
    if (!product.likeHistory || product.likeHistory.length === 0) return null;
    const sorted = [...product.likeHistory].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    const latest = sorted[0];
    const relTime = getRelativeTime(latest.timestamp);
    const isHot = (new Date().getTime() - new Date(latest.timestamp).getTime()) < 3600 * 1000;
    return { text: relTime, isHot };
  }, [product.likeHistory]);

  const handleUserClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onNavigateToProfile) {
      onNavigateToProfile(product.submittedBy);
    }
  };

  const handleToggleFollowAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleFollow) {
      onToggleFollow(product.submittedBy.id);
    }
  };

  const handleReport = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onReport) {
      onReport(product);
    }
  };

  const handleCardClick = () => {
    if (onClick) {
      onClick(product);
    }
  };

  const getBestAchievement = () => {
    if (!product.achievements || product.achievements.length === 0) return null;
    
    const priority = {
        [ProductAchievementType.HALL_OF_FAME]: 4,
        [ProductAchievementType.BEST]: 3,
        [ProductAchievementType.WEEKLY]: 2,
        [ProductAchievementType.DAILY]: 1,
        [ProductAchievementType.CURATORS_CHOICE]: 2
    };

    return [...product.achievements].sort((a, b) => {
        const pA = priority[a.type] || 0;
        const pB = priority[b.type] || 0;
        if (pA !== pB) return pB - pA;
        return new Date(b.awardedAt).getTime() - new Date(a.awardedAt).getTime();
    })[0];
  };

  const bestAchievement = getBestAchievement();

  const getAchievementStyle = (type: ProductAchievementType) => {
      switch(type) {
          case ProductAchievementType.HALL_OF_FAME:
              return { bg: 'bg-black', text: 'text-yellow-400', icon: Crown, border: 'border-black' };
          case ProductAchievementType.BEST:
              return { bg: 'bg-gray-800', text: 'text-white', icon: Sparkles, border: 'border-gray-900' };
          case ProductAchievementType.WEEKLY:
              return { bg: 'bg-gray-600', text: 'text-white', icon: Trophy, border: 'border-gray-700' };
          case ProductAchievementType.DAILY:
              return { bg: 'bg-amber-500', text: 'text-white', icon: Calendar, border: 'border-amber-600' };
          default:
              return { bg: 'bg-gray-100', text: 'text-gray-800', icon: Trophy, border: 'border-gray-200' };
      }
  };

  const getTypeIcon = (type: RecommendationType) => {
      switch (type) {
          case 'gadget': return <Smartphone size={12} />;
          case 'music': return <Music size={12} />;
          case 'game': return <Gamepad2 size={12} />;
          case 'concept': return <Lightbulb size={12} />;
          case 'place': return <MapPin size={12} />;
          case 'service': return <ShoppingBag size={12} />;
          case 'person': return <UserIcon size={12} />;
          default: return <Sparkles size={12} />;
      }
  };

  return (
    <div 
      className="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-md hover:border-gray-300 transition-all duration-300 cursor-pointer group"
      onClick={handleCardClick}
    >
      <div className="flex flex-col sm:flex-row">
        {/* Image Section */}
        <div className="sm:w-1/3 h-48 sm:h-auto relative bg-gray-50 overflow-hidden">
          <img 
            src={product.imageUrl} 
            alt={product.name} 
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/400x300?text=No+Image')}
          />
          
          {/* Category/Type Badge */}
          <div className="absolute top-2 left-2 bg-white border border-gray-200 text-xs font-bold px-2 py-1 rounded-md text-gray-800 shadow-sm z-10 flex items-center gap-1.5">
            {getTypeIcon(product.recType)}
            <span>{product.category}</span>
          </div>

          {bestAchievement && (() => {
              const style = getAchievementStyle(bestAchievement.type);
              const Icon = style.icon;
              return (
                  <div className={`absolute bottom-0 left-0 right-0 ${style.bg} ${style.text} ${style.border} border-t text-[10px] font-bold px-3 py-1.5 flex items-center gap-1.5 shadow-sm`}>
                      <Icon size={12} fill="currentColor" className="opacity-90" />
                      <span className="truncate">{bestAchievement.displayText}</span>
                  </div>
              );
          })()}
        </div>

        {/* Content Section */}
        <div className="p-5 sm:w-2/3 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-1.5">
              <h3 className="text-lg font-bold text-gray-900 leading-tight group-hover:text-black transition-colors line-clamp-2">{product.name}</h3>
              {onReport && (
                <button onClick={handleReport} className="text-gray-300 hover:text-red-500 transition-colors p-1" title="問題を報告"><Flag size={14} /></button>
              )}
            </div>
            
            {product.maker && (
               <div className="text-xs text-gray-500 font-medium mb-2.5 flex items-center gap-1">
                  <span>by {product.maker}</span>
               </div>
            )}
            
            <p className="text-gray-600 text-sm mb-4 leading-relaxed line-clamp-2">{product.description}</p>
            
            <div className="flex flex-wrap gap-2 mb-6">
              {product.tags.map(tag => (
                <span key={tag} className="text-[10px] text-gray-600 bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-sm font-medium">
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between mt-2 pt-4 border-t border-gray-100">
            {/* User Info */}
            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-2 ${onNavigateToProfile ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`} onClick={handleUserClick}>
                <img src={product.submittedBy.avatar} alt={product.submittedBy.name} className="w-8 h-8 rounded-full bg-gray-50 border border-gray-200" />
                <div className="flex flex-col items-start">
                  <span className="text-[10px] font-bold text-gray-900 leading-none mb-0.5">{product.submittedBy.name}</span>
                  <UserTitle title={product.submittedBy.title} isPremium={product.submittedBy.isPremium} size="sm" />
                </div>
              </div>
              
              {onToggleFollow && (
                <button onClick={handleToggleFollowAction} className={`flex items-center gap-1 px-2 py-1 text-[10px] font-bold border rounded transition-all ${isFollowing ? 'text-gray-500 border-gray-200 bg-transparent' : 'text-gray-800 border-gray-300 bg-white hover:bg-gray-50'}`}>
                  {isFollowing ? <UserCheck size={10} /> : <UserPlus size={10} />}
                </button>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-4">
               <div className="flex items-center gap-1 text-gray-400">
                  <MessageSquare size={16} />
               </div>
               <div className="flex flex-col items-end">
                  <button onClick={(e) => { e.stopPropagation(); onLike(product.id); }} className={`flex items-center gap-1.5 transition-all group/like ${hasLiked ? 'text-pink-500' : 'text-gray-400 hover:text-pink-500'}`}>
                    <Heart size={18} fill={hasLiked ? "currentColor" : "none"} className={hasLiked ? "scale-110" : "group-hover/like:scale-110 transition-transform"} />
                    <span className={`font-bold text-sm ${hasLiked ? 'text-pink-600' : 'text-gray-500'}`}>{currentLikes}</span>
                  </button>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
