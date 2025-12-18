
import React, { useState, useMemo, useEffect } from 'react';
import { Product, TimeFilter, Category, User, SearchFilters, getRankValue, DEFAULT_FILTERS, Comment } from '../types';
import { ProductCard } from './ProductCard';
import { SponsorCard } from './SponsorCard';
import { Folder, ChevronRight, ChevronDown, Flame, Calendar, Trophy, FileText, Home, ArrowLeft, ArrowRightCircle, Clock, Heart, Search, Filter, X, Handshake, Settings2, RefreshCw } from 'lucide-react';

interface RankingViewProps {
  products: Product[];
  categories: Category[];
  sponsorProduct?: Product;
  timeFilter: TimeFilter;
  onFilterChange: (filter: TimeFilter) => void;
  onLike: (id: string) => void;
  likedProductIds: Set<string>;
  followingIds: Set<string>;
  onNavigateToProfile: (user: User) => void;
  onToggleFollow?: (userId: string) => void;
  onProductClick: (product: Product) => void;
  onReport: (product: Product) => void;
  searchQuery?: string;
  searchCategory?: string;
  sortType?: 'likes' | 'date';
  currentUserId?: string;
  users: User[];
  searchFilters?: SearchFilters;
  comments?: Comment[];
}

export const RankingView: React.FC<RankingViewProps> = ({ 
  products, 
  categories,
  sponsorProduct,
  timeFilter, 
  onFilterChange, 
  onLike,
  likedProductIds,
  followingIds,
  onNavigateToProfile,
  onToggleFollow,
  onProductClick,
  onReport,
  searchQuery = '',
  searchCategory = 'all',
  sortType = 'likes',
  currentUserId,
  users,
  searchFilters = DEFAULT_FILTERS,
  comments = []
}) => {
  // Navigation State
  const [currentPath, setCurrentPath] = useState<Category[]>([]);
  // Accordion State
  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'discover' | 'following'>('discover');
  
  // Custom Date Range State
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  
  // Flexible Custom Control State
  const [customMode, setCustomMode] = useState<'relative' | 'range'>('relative');
  const [relativeValue, setRelativeValue] = useState<number>(3); // Default 3
  const [relativeUnit, setRelativeUnit] = useState<'days' | 'weeks' | 'months' | 'years'>('days');

  // Initialize dates logic
  useEffect(() => {
    // If we switch to custom and it's relative mode, calculate dates immediately
    if (timeFilter === 'custom' && customMode === 'relative') {
        calculateRelativeDates(relativeValue, relativeUnit);
    }
  }, [timeFilter, customMode, relativeValue, relativeUnit]);

  const calculateRelativeDates = (val: number, unit: string) => {
      const end = new Date();
      const start = new Date();
      
      // Ensure positive value
      const safeVal = Math.max(1, val);

      switch (unit) {
          case 'days': start.setDate(end.getDate() - safeVal); break;
          case 'weeks': start.setDate(end.getDate() - (safeVal * 7)); break;
          case 'months': start.setMonth(end.getMonth() - safeVal); break;
          case 'years': start.setFullYear(end.getFullYear() - safeVal); break;
      }
      
      setCustomEndDate(end.toISOString().split('T')[0]);
      setCustomStartDate(start.toISOString().split('T')[0]);
  };

  // Reset folder path if search category changes from header
  useEffect(() => {
      if (searchCategory !== 'all') {
          setCurrentPath([]);
      }
  }, [searchCategory]);

  // Helpers
  const currentCategory = currentPath.length > 0 ? currentPath[currentPath.length - 1] : null;
  const isRoot = currentPath.length === 0;
  const isSearching = searchQuery.trim().length > 0 || searchCategory !== 'all';
  const isFilterActive = JSON.stringify(searchFilters) !== JSON.stringify(DEFAULT_FILTERS);

  // Navigation Handlers
  const handleNavigate = (category: Category, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrentPath([...currentPath, category]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBreadcrumbClick = (index: number) => {
    if (index === -1) {
      setCurrentPath([]); 
    } else {
      setCurrentPath(currentPath.slice(0, index + 1));
    }
  };

  const handleBack = () => {
    setCurrentPath(currentPath.slice(0, -1));
  };

  // Accordion Handlers
  const toggleFolder = (categoryId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedFolderIds(prev => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  // --- Taste Correlation Logic ---
  const similarUsers = useMemo(() => {
    if (!currentUserId || !searchFilters.tasteMatch) return [];
    const myLikes = new Set(likedProductIds);
    if (myLikes.size === 0) return [];

    const matches: { userId: string, overlap: number }[] = [];
    users.forEach(u => {
        if (u.id === currentUserId) return;
        const theirLikes = products
            .filter(p => p.likedBy.includes(u.id))
            .map(p => p.id);
        const overlap = theirLikes.filter(id => myLikes.has(id)).length;
        if (overlap >= 1) {
            matches.push({ userId: u.id, overlap });
        }
    });
    matches.sort((a, b) => b.overlap - a.overlap);
    return matches.map(m => m.userId);
  }, [currentUserId, searchFilters.tasteMatch, products, users, likedProductIds]);

  const similarUserIdsSet = useMemo(() => new Set(similarUsers), [similarUsers]);

  // --- Filter Helpers ---
  const isTrustedUser = (userId: string, minRank: number): boolean => {
      const user = users.find(u => u.id === userId);
      if (!user) return false;
      return getRankValue(user.title) >= minRank;
  };

  const isReliableUser = (userId: string): boolean => {
      const user = users.find(u => u.id === userId);
      if (!user) return false;
      return user.trustScore >= 80;
  };

  const hasHighQualityComments = (productId: string): boolean => {
      const productComments = comments.filter(c => c.productId === productId);
      return productComments.some(c => c.likes >= 10);
  };

  const calculateDynamicLikes = (product: Product): number => {
      if (searchFilters.tasteMatch && similarUserIdsSet.size > 0) {
          return product.likedBy.filter(uid => similarUserIdsSet.has(uid)).length;
      }
      if (searchFilters.minRank) {
          const minVal = getRankValue(searchFilters.minRank);
          return product.likeHistory.filter(h => isTrustedUser(h.userId, minVal)).length;
      }
      if (searchFilters.excludeUnreliable) {
          return product.likeHistory.filter(h => isReliableUser(h.userId)).length;
      }

      // Time Filter Logic
      if (timeFilter !== 'custom') {
          return product.likes[timeFilter];
      }

      // Custom Time Logic
      if (!customStartDate || !customEndDate) return 0;
      
      // Parse dates (Set end date to end of day)
      const start = new Date(customStartDate).getTime();
      const end = new Date(customEndDate);
      end.setHours(23, 59, 59, 999);
      const endTime = end.getTime();

      return product.likeHistory.filter(l => {
          const time = new Date(l.timestamp).getTime();
          return time >= start && time <= endTime;
      }).length;
  };

  // --- Filtering & Sorting Pipeline ---
  const baseFilteredProducts = useMemo(() => {
    let list = products;
    if (activeTab === 'following' && !isSearching && !isFilterActive) {
        list = list.filter(p => followingIds.has(p.submittedBy.id));
    }
    if (searchCategory !== 'all') {
        list = list.filter(p => p.category === searchCategory);
    }
    if (searchQuery.trim()) {
        const lowerQuery = searchQuery.toLowerCase();
        list = list.filter(p => 
          p.name.toLowerCase().includes(lowerQuery) || 
          p.description.toLowerCase().includes(lowerQuery) ||
          p.tags.some(t => t.toLowerCase().includes(lowerQuery)) ||
          p.category.toLowerCase().includes(lowerQuery)
        );
    }
    return list;
  }, [products, activeTab, followingIds, isSearching, searchQuery, searchCategory, isFilterActive]);

  const advancedFilteredProducts = useMemo(() => {
      let list = baseFilteredProducts;
      if (searchFilters.priceMin) {
          list = list.filter(p => (p.price || 0) >= parseInt(searchFilters.priceMin));
      }
      if (searchFilters.priceMax) {
          list = list.filter(p => (p.price || 0) <= parseInt(searchFilters.priceMax));
      }
      if (searchFilters.requiredTags) {
          const reqTags = searchFilters.requiredTags.split(',').map(t => t.trim().toLowerCase()).filter(t => t);
          list = list.filter(p => reqTags.every(rt => p.tags.some(pt => pt.toLowerCase().includes(rt))));
      }
      if (searchFilters.excludedTags) {
          const exTags = searchFilters.excludedTags.split(',').map(t => t.trim().toLowerCase()).filter(t => t);
          list = list.filter(p => !exTags.some(et => p.tags.some(pt => pt.toLowerCase().includes(et))));
      }
      if (searchFilters.tasteMatch && currentUserId) {
          if (similarUserIdsSet.size > 0) {
             list = list.filter(p => p.likedBy.some(uid => similarUserIdsSet.has(uid)));
          }
      }
      if (searchFilters.minRank) {
          const minVal = getRankValue(searchFilters.minRank);
          list = list.filter(p => p.likedBy.some(uid => isTrustedUser(uid, minVal)));
      }
      if (searchFilters.highQualityOnly) {
          list = list.filter(p => hasHighQualityComments(p.id));
      }
      if (searchFilters.achievementType) {
          list = list.filter(p => p.achievements.some(a => a.type === searchFilters.achievementType));
      }
      if (searchFilters.achievementDateRange.start && searchFilters.achievementDateRange.end) {
          const start = new Date(searchFilters.achievementDateRange.start).getTime();
          const end = new Date(searchFilters.achievementDateRange.end).getTime();
          list = list.filter(p => p.achievements.some(a => {
              const d = new Date(a.awardedAt).getTime();
              return d >= start && d <= end;
          }));
      }
      if (searchFilters.viralStart) {
          list = list.filter(p => {
              const created = new Date(p.createdAt).getTime();
              const limit = created + (48 * 60 * 60 * 1000);
              const earlyLikes = p.likeHistory.filter(h => new Date(h.timestamp).getTime() <= limit).length;
              return earlyLikes >= 50; 
          });
      }
      if (searchFilters.stableRank) {
          const now = Date.now();
          list = list.filter(p => {
              const hasOld = p.likeHistory.some(h => (now - new Date(h.timestamp).getTime()) > 30 * 24 * 60 * 60 * 1000);
              const hasNew = p.likeHistory.some(h => (now - new Date(h.timestamp).getTime()) < 7 * 24 * 60 * 60 * 1000);
              return hasOld && hasNew;
          });
      }
      return list;
  }, [baseFilteredProducts, searchFilters, comments, similarUserIdsSet, currentUserId]);

  const finalSortedProducts = useMemo(() => {
    const list = [...advancedFilteredProducts];
    if (sortType === 'date') {
      return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return list.sort((a, b) => calculateDynamicLikes(b) - calculateDynamicLikes(a));
  }, [advancedFilteredProducts, sortType, timeFilter, searchFilters, customStartDate, customEndDate, similarUserIdsSet]);

  const pageViewProducts = useMemo(() => {
    if (isRoot) return [];
    return finalSortedProducts.filter(p => p.category === currentCategory?.name);
  }, [finalSortedProducts, currentCategory, isRoot]);

  const sortedGlobalProducts = finalSortedProducts;

  const countItems = (category: Category): number => {
    const directProducts = products.filter(p => p.category === category.name).length;
    const subCategoryCounts = category.subcategories 
      ? category.subcategories.reduce((acc, sub) => acc + countItems(sub), 0) 
      : 0;
    return directProducts + subCategoryCounts;
  };

  const visibleSubCategories = currentCategory 
    ? currentCategory.subcategories || [] 
    : categories;

  // --- Components ---

  const renderTimePeriodControls = () => {
      if (sortType === 'likes' && !searchFilters.tasteMatch) {
        return (
            <div className="w-full">
                <div className="overflow-x-auto pb-2 -mb-2">
                    <div className="flex flex-wrap items-center gap-1 border border-gray-100 p-1 rounded-lg bg-gray-50 max-w-full">
                        {(['daily', 'weekly', 'monthly', 'yearly', 'allTime'] as TimeFilter[]).map((tf) => (
                        <button 
                            key={tf}
                            onClick={() => onFilterChange(tf)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all whitespace-nowrap flex-shrink-0 ${
                            timeFilter === tf 
                            ? 'bg-white text-gray-900 border border-gray-300 shadow-sm' 
                            : 'text-gray-500 hover:bg-white hover:text-gray-700'
                            }`}
                        >
                            {tf === 'daily' && <Flame size={14} className={timeFilter === 'daily' ? 'text-gray-900' : ''} />}
                            {tf === 'weekly' && <Calendar size={14} />}
                            {(tf === 'monthly' || tf === 'yearly') && <Calendar size={14} />}
                            {tf === 'allTime' && <Trophy size={14} className={timeFilter === 'allTime' ? 'text-gray-900' : ''} />}
                            <span className="hidden sm:inline">
                            {tf === 'daily' ? '1日' : tf === 'weekly' ? '1週間' : tf === 'monthly' ? '1ヶ月' : tf === 'yearly' ? '1年' : '全期間'}
                            </span>
                            <span className="sm:hidden">
                            {tf === 'daily' ? '1日' : tf === 'weekly' ? '週' : tf === 'monthly' ? '月' : tf === 'yearly' ? '年' : '全'}
                            </span>
                        </button>
                        ))}
                        
                        <div className="w-px h-4 bg-gray-300 mx-1"></div>

                        <button 
                            onClick={() => onFilterChange('custom')}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all whitespace-nowrap flex-shrink-0 ${
                            timeFilter === 'custom'
                            ? 'bg-blue-600 text-white border border-blue-700 shadow-sm' 
                            : 'text-blue-600 bg-blue-50 border border-blue-100 hover:bg-blue-100'
                            }`}
                        >
                            <Settings2 size={14} />
                            期間指定
                        </button>
                    </div>
                </div>

                {/* Custom Time Control Panel */}
                {timeFilter === 'custom' && (
                    <div className="mt-3 p-4 bg-white border border-gray-200 rounded-lg shadow-sm animate-fade-in">
                        <div className="flex items-center gap-4 mb-4 border-b border-gray-100 pb-2">
                            <button 
                                onClick={() => setCustomMode('relative')}
                                className={`text-xs font-bold pb-1 border-b-2 transition-colors ${customMode === 'relative' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
                            >
                                <RefreshCw size={12} className="inline mr-1"/> 相対指定 (直近)
                            </button>
                            <button 
                                onClick={() => setCustomMode('range')}
                                className={`text-xs font-bold pb-1 border-b-2 transition-colors ${customMode === 'range' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
                            >
                                <Calendar size={12} className="inline mr-1"/> 日付範囲指定
                            </button>
                        </div>

                        {customMode === 'relative' ? (
                            <div className="flex items-center flex-wrap gap-3">
                                <span className="text-sm font-bold text-gray-700">過去</span>
                                <input 
                                    type="number" 
                                    min="1"
                                    value={relativeValue}
                                    onChange={(e) => setRelativeValue(parseInt(e.target.value) || 1)}
                                    className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none text-center font-bold bg-white text-gray-900"
                                />
                                <select 
                                    value={relativeUnit} 
                                    onChange={(e) => setRelativeUnit(e.target.value as any)}
                                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
                                >
                                    <option value="days">日間 (Days)</option>
                                    <option value="weeks">週間 (Weeks)</option>
                                    <option value="months">ヶ月間 (Months)</option>
                                    <option value="years">年間 (Years)</option>
                                </select>
                                <span className="text-sm font-bold text-gray-700">の集計</span>
                                <span className="text-xs text-gray-500 ml-auto bg-gray-50 px-2 py-1 rounded border border-gray-100">
                                    {customStartDate} 〜 {customEndDate}
                                </span>
                            </div>
                        ) : (
                            <div className="flex items-center flex-wrap gap-3">
                                <div className="flex flex-col gap-1">
                                    <label className="text-[10px] font-bold text-gray-500">開始日</label>
                                    <input 
                                        type="date" 
                                        value={customStartDate}
                                        onChange={(e) => setCustomStartDate(e.target.value)}
                                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
                                    />
                                </div>
                                <span className="text-gray-400 mt-5">〜</span>
                                <div className="flex flex-col gap-1">
                                    <label className="text-[10px] font-bold text-gray-500">終了日</label>
                                    <input 
                                        type="date" 
                                        value={customEndDate}
                                        onChange={(e) => setCustomEndDate(e.target.value)}
                                        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
      }
      return null;
  };

  const Breadcrumbs = () => (
    <div className="flex items-center flex-wrap gap-1 text-sm text-gray-500 mb-2 p-2 rounded-lg animate-fade-in">
      <button 
        onClick={() => handleBreadcrumbClick(-1)}
        className="flex items-center hover:text-gray-900 px-1 py-1 transition-colors"
        aria-label="ホームへ戻る"
      >
        <Home size={14} className="mr-1" />
        Home
      </button>
      
      {currentPath.map((cat, index) => (
        <React.Fragment key={cat.id}>
          <ChevronRight size={14} className="text-gray-300" />
          <button 
            onClick={() => handleBreadcrumbClick(index)}
            className={`px-1 py-1 transition-colors max-w-[150px] truncate ${
              index === currentPath.length - 1 
                ? 'font-bold text-gray-900 cursor-default' 
                : 'hover:text-gray-900 text-gray-600'
            }`}
          >
            {cat.name}
          </button>
        </React.Fragment>
      ))}
    </div>
  );

  const CategoryTreeItem: React.FC<{ category: Category, depth?: number }> = ({ category, depth = 0 }) => {
    const isExpanded = expandedFolderIds.has(category.id);
    const hasSubcategories = category.subcategories && category.subcategories.length > 0;
    const itemCount = countItems(category);
    const paddingLeft = depth * 24 + 16; 

    return (
      <div className="select-none">
        <div 
          onClick={(e) => hasSubcategories ? toggleFolder(category.id, e) : null}
          className={`
            group flex items-center justify-between p-3 border-b border-gray-50 hover:bg-gray-50 transition-colors
            ${hasSubcategories ? 'cursor-pointer' : ''}
          `}
          style={{ paddingLeft: `${paddingLeft}px` }}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <button
               type="button"
               onClick={(e) => {
                 e.stopPropagation();
                 if(hasSubcategories) toggleFolder(category.id, e);
               }}
               className={`
                text-gray-400 transition-transform duration-200 
                ${hasSubcategories ? 'hover:text-gray-800' : 'opacity-0'}
               `}
               disabled={!hasSubcategories}
               aria-label={isExpanded ? "フォルダを閉じる" : "フォルダを開く"}
               aria-expanded={isExpanded}
            >
              {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
            </button>
            
            <div className="p-1 text-gray-400 group-hover:text-gray-600 transition-colors">
              <Folder size={18} fill="currentColor" fillOpacity={0.1} />
            </div>
            
            <div className="min-w-0">
              <h4 className="font-medium text-gray-900 truncate text-sm">{category.name}</h4>
              <p className="text-[10px] text-gray-500">{itemCount} items</p>
            </div>
          </div>

          <button
            onClick={(e) => handleNavigate(category, e)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-gray-600 bg-white border border-gray-200 rounded hover:bg-gray-50 transition-all opacity-0 group-hover:opacity-100 shadow-sm"
          >
            開く <ArrowRightCircle size={14} />
          </button>
        </div>

        {hasSubcategories && isExpanded && (
          <div className="bg-white">
            {category.subcategories!.map(sub => (
              <CategoryTreeItem key={sub.id} category={sub} depth={depth + 1} />
            ))}
          </div>
        )}
      </div>
    );
  };

  const FileRow: React.FC<{ product: Product, index: number }> = ({ product, index }) => {
    const isOwnProduct = currentUserId === product.submittedBy.id;
    const displayLikes = calculateDynamicLikes(product);
    
    // Only show rank if sorting by likes and not using personal taste filter
    const rank = sortType === 'likes' && !searchFilters.tasteMatch ? index + 1 : undefined;

    return (
      <div className="animate-fade-in group pb-2">
        <ProductCard 
            product={product} 
            timeFilter={timeFilter}
            customLikeCount={displayLikes}
            onLike={onLike}
            hasLiked={likedProductIds.has(product.id)}
            onNavigateToProfile={onNavigateToProfile}
            isFollowing={followingIds.has(product.submittedBy.id)}
            onToggleFollow={isOwnProduct ? undefined : onToggleFollow}
            onClick={onProductClick}
            onReport={onReport}
            rank={rank}
        />
      </div>
    );
  };

  // SEARCH RESULTS VIEW
  if (isSearching || isFilterActive) {
    return (
      <div className="max-w-4xl mx-auto animate-fade-in pb-20">
        <div className="mb-8 border-b border-gray-200 pb-4">
           <div className="flex flex-col gap-2 mb-2">
              <div className="flex items-center gap-2">
                  <Search size={20} className="text-gray-400" />
                  <h2 className="text-xl font-bold text-gray-900">
                    {isFilterActive ? '絞り込み結果' : '検索結果'}
                  </h2>
              </div>
              <div className="flex flex-wrap gap-2 text-sm text-gray-500 ml-7">
                  {searchQuery && <span>キーワード: <span className="font-bold text-gray-800">"{searchQuery}"</span></span>}
                  {searchCategory !== 'all' && <span>カテゴリ: <span className="font-bold text-gray-800">{searchCategory}</span></span>}
              </div>
           </div>
           
           <div className="flex flex-wrap gap-2 mb-2 ml-7">
              {searchFilters.tasteMatch && (
                  <span className="text-xs bg-gray-100 text-gray-800 border border-gray-200 px-2 py-1 rounded flex items-center gap-1">
                      <Handshake size={12}/> 趣味が近いユーザー推奨
                  </span>
              )}
              {searchFilters.minRank && <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded border border-gray-200">ランク: {searchFilters.minRank}以上</span>}
              {searchFilters.highQualityOnly && <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded border border-gray-200">高評価コメントのみ</span>}
              {searchFilters.achievementType && <span className="text-xs bg-yellow-50 text-yellow-800 px-2 py-1 rounded border border-yellow-100">称号: {searchFilters.achievementType}</span>}
              {searchFilters.viralStart && <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded border border-gray-200">初速バズ</span>}
           </div>
           
           <div className="flex items-center justify-between mt-4">
               <p className="text-sm text-gray-500 font-medium ml-1">
                 {advancedFilteredProducts.length} 件が見つかりました
               </p>
               {renderTimePeriodControls()}
           </div>

           {searchFilters.tasteMatch && (
               <div className="mt-3 p-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-600 flex items-center gap-2 animate-fade-in shadow-sm">
                   <Handshake size={16} className="shrink-0 text-gray-800" />
                   <span>
                       {similarUsers.length > 0 
                         ? `🤝 あなたと趣味が合う${similarUsers.length}人のユーザーに基づく推奨を表示しています。` 
                         : '🤝 あなたと趣味が近いユーザーがまだ見つかりません。「いいね」を増やしてみましょう！'}
                   </span>
               </div>
           )}
        </div>

        <div className="space-y-6">
          {advancedFilteredProducts.length > 0 ? (
            advancedFilteredProducts.map((product, index) => (
              <FileRow key={product.id} product={product} index={index} />
            ))
          ) : (
            <div className="text-center py-20 bg-white rounded-lg border border-dashed border-gray-200">
                <div className="w-16 h-16 bg-gray-50 text-gray-300 rounded-full flex items-center justify-center mx-auto mb-3 border border-gray-100">
                    <Filter size={32} />
                </div>
                <h3 className="text-lg font-bold text-gray-700 mb-1">条件に一致する商品がありません</h3>
                <p className="text-gray-500">条件を変更してもう一度お試しください。</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // DEFAULT VIEW (Tabs + Tree + Feed)
  return (
    <div className="max-w-4xl mx-auto animate-fade-in pb-20">
      
      {/* Top Controls & Sponsor (Only show on Root) */}
      {isRoot && (
        <div className="mb-8 space-y-8">
          {/* Top Tabs: Discover vs Following */}
          <div className="flex gap-8 border-b border-gray-200 mb-8">
             <button 
                onClick={() => setActiveTab('discover')}
                className={`pb-3 px-1 text-sm font-bold border-b-2 transition-colors ${
                  activeTab === 'discover' 
                  ? 'border-gray-900 text-gray-900' 
                  : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
             >
                すべて
             </button>
             <button 
                onClick={() => setActiveTab('following')}
                className={`pb-3 px-1 text-sm font-bold border-b-2 transition-colors ${
                  activeTab === 'following' 
                  ? 'border-gray-900 text-gray-900' 
                  : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
             >
                フォロー中
             </button>
          </div>

          {activeTab === 'discover' && sponsorProduct && (
            <SponsorCard product={sponsorProduct} />
          )}

          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-1">
                {activeTab === 'discover' ? 'おすすめ一覧' : 'フォロー中の新着'}
              </h2>
              <p className="text-xs text-gray-500">
                  {timeFilter === 'custom' 
                    ? `${customStartDate || '指定なし'} 〜 ${customEndDate || '現在'} の集計` 
                    : (sortType === 'likes' ? '期間ごとの人気順' : '新着順')}
              </p>
            </div>

            {/* Time Controls (Only if sorting by likes) */}
            {renderTimePeriodControls()}
          </div>
        </div>
      )}

      {/* Navigation Header (Breadcrumbs) + Folder Controls */}
      {!isRoot && (
        <div className="sticky top-16 z-30 bg-white border-b border-gray-100 pt-2 pb-4 mb-6">
           <div className="flex items-center gap-2 mb-2">
               <button onClick={handleBack} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-500" aria-label="戻る">
                   <ArrowLeft size={20} />
               </button>
               <h2 className="text-xl font-bold text-gray-900">{currentCategory?.name}</h2>
           </div>
           <Breadcrumbs />
           
           {/* Sort Controls for Folder View */}
           <div className="mt-4 pl-2 space-y-4">
             {renderTimePeriodControls()}
           </div>
        </div>
      )}

      {/* --- Main Content Area --- */}

      <div className="space-y-8">
        
        {/* VIEW MODE 1: ROOT TREE VIEW - Only show in Discover mode */}
        {isRoot && activeTab === 'discover' && (
          <section className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
             <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 flex items-center gap-2">
                <Folder size={14} className="text-gray-500" />
                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">カテゴリー</span>
             </div>
             <div>
                {categories.map(cat => (
                  <CategoryTreeItem key={cat.id} category={cat} />
                ))}
             </div>
          </section>
        )}

        {/* VIEW MODE 2: PAGE VIEW (Subfolders Grid + Files) */}
        {!isRoot && (
          <>
            {/* Subfolders Grid */}
            {visibleSubCategories.length > 0 && activeTab === 'discover' && (
              <section>
                <div className="flex items-center gap-2 mb-3 px-1 text-xs font-bold text-gray-400 uppercase tracking-wider">
                  <Folder size={14} />
                  <span>サブフォルダ</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {visibleSubCategories.map(cat => (
                    <div 
                      key={cat.id}
                      onClick={() => handleNavigate(cat)}
                      className="group bg-white p-4 rounded-xl border border-gray-200 hover:border-gray-300 cursor-pointer transition-all flex items-center justify-between shadow-sm hover:shadow-md"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-gray-50 text-gray-500 rounded-lg group-hover:bg-gray-100 transition-colors">
                          <Folder size={20} fill="currentColor" fillOpacity={0.1} />
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900 group-hover:text-black transition-colors">{cat.name}</h4>
                          <p className="text-[10px] text-gray-400 mt-0.5">{countItems(cat)} items</p>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500" />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Files List */}
            <section>
               <div className="flex items-center gap-2 mb-4 px-1 text-xs font-bold text-gray-400 uppercase tracking-wider mt-8">
                 <FileText size={14} />
                 <span>投稿 ({pageViewProducts.length})</span>
               </div>
               
               {pageViewProducts.length > 0 ? (
                 <div className="space-y-6">
                   {pageViewProducts.map((product, index) => (
                     <FileRow key={product.id} product={product} index={index} />
                   ))}
                 </div>
               ) : (
                  <div className="py-12 text-center bg-gray-50 rounded-lg border border-dashed border-gray-200">
                      <p className="text-gray-400 font-medium text-sm">条件に一致する投稿はありません</p>
                  </div>
               )}
            </section>
          </>
        )}

        {/* 3. Global Ranking List / Feed */}
        {isRoot && (
          <section className="mt-8 pt-8 border-t border-gray-100">
            <div className="space-y-6">
                {sortedGlobalProducts.length > 0 ? (
                  sortedGlobalProducts.map((product, index) => (
                    <FileRow key={product.id} product={product} index={index} />
                  ))
                ) : (
                  <div className="text-center py-16 bg-white">
                    <p className="text-gray-400">条件に一致する投稿はありません。</p>
                  </div>
                )}
            </div>
             <div className="mt-8 text-center text-xs text-gray-400 font-medium">
                — End of results —
             </div>
          </section>
        )}
      </div>
    </div>
  );
};
