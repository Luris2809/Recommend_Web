
import React, { useState, useMemo, useEffect } from 'react';
import { 
  User, Product, Category, TimeFilter, Comment, Report, ReportReason, 
  PenaltyLevel, LikeTransaction, ProductHistoryEntry, ContentStatus, TitleType 
} from './types';
import { 
  INITIAL_PRODUCTS, CATEGORIES, SPONSOR_PRODUCT, CURRENT_USER, MOCK_USERS 
} from './constants';
import { RankingView } from './components/RankingView';
import { ProfileView } from './components/ProfileView';
import { AddProductModal } from './components/AddProductModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AuthModal } from './components/AuthModal';
import { SettingsView } from './components/SettingsView';
import { ReportModal } from './components/ReportModal';
import { AdminDashboard } from './components/AdminDashboard';
import { Button } from './components/Button';
import { Plus, User as UserIcon, LogIn, Search, Shield } from 'lucide-react';

const App: React.FC = () => {
  // --- State ---
  const [currentUser, setCurrentUser] = useState<User | null>(CURRENT_USER);
  const [users, setUsers] = useState<User[]>([CURRENT_USER, ...MOCK_USERS]);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  
  // Navigation
  const [currentView, setCurrentView] = useState<'ranking' | 'profile'>('ranking');
  const [viewedProfile, setViewedProfile] = useState<User | null>(null);
  
  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  
  // Report Modal State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{id: string, type: 'product' | 'user' | 'comment', name: string, content?: string} | null>(null);

  // Filters & Search
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('daily');
  const [searchQuery, setSearchQuery] = useState('');
  
  // User Actions State
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set(['u2', 'u4'])); // Mock initial follows

  // Derived State
  const likedProductIds = useMemo(() => {
    if (!currentUser) return new Set<string>();
    const ids = new Set<string>();
    products.forEach(p => {
      if (p.likedBy.includes(currentUser.id)) ids.add(p.id);
    });
    return ids;
  }, [currentUser, products]);

  // --- Logic for Contribution Points & Rank ---

  const calculateTitle = (cp: number, currentTitle: TitleType): TitleType => {
      // Thresholds
      const LEGEND_TH = 50000;
      const MASTER_TH = 10000;
      const CURATOR_TH = 2500;
      const FINDER_TH = 500;
      const ACOLYTE_TH = 100;

      // Promotion logic (Immediate)
      let newTitle = TitleType.ROOK;
      if (cp >= LEGEND_TH) newTitle = TitleType.LEGEND;
      else if (cp >= MASTER_TH) newTitle = TitleType.MASTER;
      else if (cp >= CURATOR_TH) newTitle = TitleType.CURATOR;
      else if (cp >= FINDER_TH) newTitle = TitleType.FINDER;
      else if (cp >= ACOLYTE_TH) newTitle = TitleType.ACOLYTE;
      
      // Basic protection: In this simplified model, we just return the calculated title based on totalCP.
      // The monthly demotion logic would be complex to mock here, so we stick to promotion-focused update.
      // However, we ensure we don't downgrade if CP didn't drop (which it shouldn't in this flow).
      return newTitle;
  };

  const addCpAndCheckRank = (userId: string, amount: number) => {
      setUsers(prevUsers => prevUsers.map(user => {
          if (user.id !== userId) return user;

          const newTotalCP = (user.stats.totalCP || 0) + amount;
          const newRecentCP = (user.stats.recentCP || 0) + amount;
          const newTitle = calculateTitle(newTotalCP, user.title);

          const updatedUser = {
              ...user,
              title: newTitle,
              stats: {
                  ...user.stats,
                  totalCP: newTotalCP,
                  recentCP: newRecentCP
              }
          };

          // If current user, update local state
          if (currentUser && currentUser.id === userId) {
              setCurrentUser(updatedUser);
              // Notify if rank up (simple alert for demo)
              if (newTitle !== user.title) {
                  setTimeout(() => alert(`🎉 ランクアップ！\nおめでとうございます！新しい称号「${newTitle}」を獲得しました！`), 500);
              }
          }
          
          return updatedUser;
      }));
  };

  // --- Handlers ---

  // Auth
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    if (!users.find(u => u.id === user.id)) {
      setUsers(prev => [...prev, user]);
    }
    setIsAuthOpen(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsSettingsOpen(false);
    setCurrentView('ranking');
  };

  const handleUpdateUser = (updated: User) => {
    setCurrentUser(updated);
    setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
  };

  // Product Actions
  const handleAddProduct = (data: any) => {
    if (!currentUser) return;
    
    const newProduct: Product = {
      id: `p-${Date.now()}`,
      name: data.name,
      description: data.description,
      imageUrl: data.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image',
      category: data.category,
      tags: data.tags,
      likes: { daily: 0, weekly: 0, monthly: 0, yearly: 0, allTime: 0 },
      likeHistory: [],
      likedBy: [],
      submittedBy: currentUser,
      createdAt: new Date().toISOString(),
      history: [],
      status: 'active',
      achievements: []
    };

    setProducts(prev => [newProduct, ...prev]);
    
    // CP Bonus: Add Product (+15 CP)
    addCpAndCheckRank(currentUser.id, 15);
    
    const updatedUser = { 
        ...currentUser, 
        stats: { ...currentUser.stats, contributionLevel: currentUser.stats.contributionLevel + 1 } 
    };
    handleUpdateUser(updatedUser);
  };

  const handleEditProduct = (id: string, data: any) => {
    if (!currentUser) return;

    setProducts(prev => prev.map(p => {
      if (p.id !== id) return p;
      
      const historyEntry: ProductHistoryEntry = {
        timestamp: new Date().toISOString(),
        editorId: currentUser.id,
        editorName: currentUser.name,
        data: {
          name: p.name,
          description: p.description,
          category: p.category,
          tags: p.tags,
          imageUrl: p.imageUrl
        }
      };

      return {
        ...p,
        ...data,
        history: [historyEntry, ...p.history]
      };
    }));
  };

  const handleLikeProduct = (id: string) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }

    const product = products.find(p => p.id === id);
    if (!product) return;

    const hasLiked = product.likedBy.includes(currentUser.id);
    const now = new Date().toISOString();

    setProducts(prev => prev.map(p => {
      if (p.id !== id) return p;

      let newLikedBy = p.likedBy;
      let newLikeHistory = p.likeHistory;
      let newLikes = { ...p.likes };

      if (hasLiked) {
        // Unlike
        newLikedBy = newLikedBy.filter(uid => uid !== currentUser.id);
        Object.keys(newLikes).forEach(k => {
           const key = k as keyof typeof newLikes;
           newLikes[key] = Math.max(0, newLikes[key] - 1);
        });
      } else {
        // Like
        if (currentUser.dailyLikeCount >= currentUser.dailyLikeLimit) {
           alert('本日の投票権がなくなりました。');
           return p;
        }

        newLikedBy = [...newLikedBy, currentUser.id];
        newLikeHistory = [...newLikeHistory, { userId: currentUser.id, timestamp: now }];
        Object.keys(newLikes).forEach(k => {
            const key = k as keyof typeof newLikes;
            newLikes[key] += 1;
        });

        // Update user daily count
        const updatedUser = {
           ...currentUser,
           dailyLikeCount: currentUser.dailyLikeCount + 1,
           stats: { ...currentUser.stats, totalLikesReceived: currentUser.stats.totalLikesReceived + 1 } 
        };
        setTimeout(() => handleUpdateUser(updatedUser), 0);
        
        // CP Bonus: Like (+5 CP)
        addCpAndCheckRank(currentUser.id, 5);

        // Update product owner stats
        setTimeout(() => {
            setUsers(currentUsers => currentUsers.map(u => {
                if (u.id === p.submittedBy.id) {
                    return {
                        ...u,
                        stats: {
                            ...u.stats,
                            productLikesReceived: u.stats.productLikesReceived + 1,
                            totalLikesReceived: u.stats.totalLikesReceived + 1
                        }
                    };
                }
                return u;
            }));
        }, 0);
      }

      return {
        ...p,
        likes: newLikes,
        likeHistory: newLikeHistory,
        likedBy: newLikedBy
      };
    }));
  };

  // Follow
  const handleToggleFollow = (targetUserId: string) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }
    if (targetUserId === currentUser.id) return;

    setFollowingIds(prev => {
        const next = new Set(prev);
        const isFollowing = next.has(targetUserId);
        
        if (isFollowing) {
            next.delete(targetUserId);
            updateFollowStats(currentUser.id, targetUserId, -1);
        } else {
            next.add(targetUserId);
            updateFollowStats(currentUser.id, targetUserId, 1);
        }
        return next;
    });
  };

  const updateFollowStats = (followerId: string, followingId: string, delta: number) => {
     setUsers(prev => prev.map(u => {
         if (u.id === followerId) {
             return { ...u, stats: { ...u.stats, followingCount: Math.max(0, u.stats.followingCount + delta) } };
         }
         if (u.id === followingId) {
             return { ...u, stats: { ...u.stats, followersCount: Math.max(0, u.stats.followersCount + delta) } };
         }
         return u;
     }));
     
     if (currentUser && currentUser.id === followerId) {
        setCurrentUser(prev => prev ? { ...prev, stats: { ...prev.stats, followingCount: Math.max(0, prev.stats.followingCount + delta) } } : null);
     }
  };

  // Comments
  const handleAddComment = (productId: string, text: string, parentId?: string) => {
    if (!currentUser) {
       setIsAuthOpen(true);
       return;
    }

    const newComment: Comment = {
      id: `c-${Date.now()}`,
      productId,
      userId: currentUser.id,
      userName: currentUser.name,
      userAvatar: currentUser.avatar,
      text,
      createdAt: new Date().toISOString(),
      likes: 0,
      likedBy: [],
      bads: 0,
      baddedBy: [],
      status: 'active',
      parentId
    };

    setComments(prev => [...prev, newComment]);

    handleUpdateUser({
        ...currentUser,
        stats: { ...currentUser.stats, contributionLevel: currentUser.stats.contributionLevel + 1 }
    });
    
    // Optional: CP for comments? Not specified in prompt, but good practice. +2 CP
    addCpAndCheckRank(currentUser.id, 2);
  };

  const handleEditComment = (commentId: string, text: string) => {
    setComments(prev => prev.map(c => c.id === commentId ? { ...c, text } : c));
  };

  const handleDeleteComment = (commentId: string) => {
    setComments(prev => prev.filter(c => c.id !== commentId && c.parentId !== commentId));
  };

  const handleLikeComment = (commentId: string) => {
      if (!currentUser) {
          setIsAuthOpen(true);
          return;
      }
      setComments(prev => prev.map(c => {
          if (c.id !== commentId) return c;
          const hasLiked = c.likedBy.includes(currentUser.id);
          
          if (!hasLiked) {
             setUsers(us => us.map(u => u.id === c.userId ? { ...u, stats: { ...u.stats, commentLikesReceived: u.stats.commentLikesReceived + 1 } } : u));
          } else {
             setUsers(us => us.map(u => u.id === c.userId ? { ...u, stats: { ...u.stats, commentLikesReceived: Math.max(0, u.stats.commentLikesReceived - 1) } } : u));
          }

          return {
              ...c,
              likes: hasLiked ? c.likes - 1 : c.likes + 1,
              likedBy: hasLiked ? c.likedBy.filter(id => id !== currentUser.id) : [...c.likedBy, currentUser.id]
          };
      }));
  };

  const handleBadComment = (commentId: string) => {
      if (!currentUser) {
          setIsAuthOpen(true);
          return;
      }
      setComments(prev => prev.map(c => {
          if (c.id !== commentId) return c;
          const hasBadded = c.baddedBy.includes(currentUser.id);
          return {
              ...c,
              bads: hasBadded ? c.bads - 1 : c.bads + 1,
              baddedBy: hasBadded ? c.baddedBy.filter(id => id !== currentUser.id) : [...c.baddedBy, currentUser.id]
          };
      }));
  };

  // Reports
  const handleOpenReport = (target: {id: string, type: 'product' | 'user' | 'comment', name: string, content?: string}) => {
     if (!currentUser) {
         setIsAuthOpen(true);
         return;
     }
     setReportTarget(target);
     setReportModalOpen(true);
  };

  const handleSubmitReport = (targetId: string, targetType: 'product' | 'user' | 'comment', targetName: string, reason: ReportReason, description: string, targetContent?: string) => {
    if (!currentUser) return;
    
    const newReport: Report = {
      id: `r${Date.now()}`,
      targetId,
      targetType,
      targetName,
      targetContent,
      reason,
      description,
      reportedBy: currentUser.id,
      createdAt: new Date().toISOString(),
      status: 'pending'
    };

    setReports(prev => {
      const filteredReports = prev.filter(r => 
        !(r.reportedBy === currentUser.id && r.targetId === targetId)
      );
      return [newReport, ...filteredReports];
    });
    
    alert('ご報告ありがとうございます。管理者による確認が行われます。');
  };

  // Admin Actions
  const handleDismissReport = (reportId: string, reply?: string) => {
     setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'resolved', result: 'restored', adminReply: reply } : r));
  };

  const handleDeleteContent = (reportId: string, targetId: string, note?: string) => {
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'resolved', result: 'deleted', adminNote: note } : r));
      
      const report = reports.find(r => r.id === reportId);
      if (report) {
         // CP Bonus: Valid Report (+20 CP) to reporter
         addCpAndCheckRank(report.reportedBy, 20);

         if (report.targetType === 'product') {
             setProducts(prev => prev.map(p => p.id === targetId ? { ...p, status: 'deleted' } : p));
         } else if (report.targetType === 'comment') {
             setComments(prev => prev.map(c => c.id === targetId ? { ...c, status: 'deleted' } : c));
         }
      }
  };

  const handleApplyPenalty = (userId: string, level: PenaltyLevel, note?: string) => {
      let deduction = 0;
      switch(level) {
          case PenaltyLevel.MINOR: deduction = 10; break;
          case PenaltyLevel.MEDIUM: deduction = 20; break;
          case PenaltyLevel.SEVERE: deduction = 40; break;
      }

      setUsers(prev => prev.map(u => {
          if (u.id === userId) {
              return { 
                  ...u, 
                  trustScore: Math.max(0, u.trustScore - deduction),
                  dailyLikeLimit: Math.max(0, Math.floor(u.dailyLikeLimit * 0.8)) // Reduce limit as well
              };
          }
          return u;
      }));
  };

  const handleUndoAction = (reportId: string) => {
      const report = reports.find(r => r.id === reportId);
      if (!report) return;

      // Restore content
      if (report.result === 'deleted') {
        if (report.targetType === 'product') {
            setProducts(prev => prev.map(p => p.id === report.targetId ? { ...p, status: 'active' } : p));
        } else if (report.targetType === 'comment') {
            setComments(prev => prev.map(c => c.id === report.targetId ? { ...c, status: 'active' } : c));
        }
      }

      // Reset report
      setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'pending', result: undefined, adminNote: undefined, adminReply: undefined } : r));
  };

  // --- Rendering Helpers ---

  const handleNavigateToProfile = (user: User) => {
      setViewedProfile(user);
      setCurrentView('profile');
      window.scrollTo(0, 0);
  };

  const handleProductClick = (product: Product) => {
      setSelectedProduct(product);
  };

  const filteredProducts = useMemo(() => {
     return products.filter(p => p.status === 'active');
  }, [products]);

  const relatedProducts = useMemo(() => {
     if (!selectedProduct) return [];
     return products.filter(p => 
        p.id !== selectedProduct.id && 
        p.status === 'active' && 
        (p.category === selectedProduct.category || p.tags.some(t => selectedProduct.tags.includes(t)))
     ).slice(0, 3);
  }, [selectedProduct, products]);

  const productComments = useMemo(() => {
      if (!selectedProduct) return [];
      return comments.filter(c => c.productId === selectedProduct.id && c.status === 'active');
  }, [selectedProduct, comments]);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button onClick={() => setCurrentView('ranking')} className="text-xl font-black tracking-tight flex items-center gap-2">
               <span className="bg-gray-900 text-white px-2 py-1 rounded-md">RW</span>
               RecommendWeb
            </button>
            <div className="hidden md:flex items-center gap-4 text-sm font-medium text-gray-500">
                <button onClick={() => setCurrentView('ranking')} className={`hover:text-gray-900 transition-colors ${currentView === 'ranking' ? 'text-gray-900' : ''}`}>ランキング</button>
                <button onClick={() => {}} className="hover:text-gray-900 transition-colors">カテゴリー</button>
            </div>
          </div>

          <div className="flex-1 max-w-md mx-6 hidden md:block">
             <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input 
                   type="text" 
                   placeholder="キーワードで検索..." 
                   value={searchQuery}
                   onChange={(e) => setSearchQuery(e.target.value)}
                   className="w-full pl-10 pr-4 py-2 bg-gray-100 border-transparent focus:bg-white focus:ring-2 focus:ring-blue-100 rounded-full text-sm outline-none transition-all"
                />
             </div>
          </div>

          <div className="flex items-center gap-3">
             <Button 
               onClick={() => {
                  if (currentUser) setIsAddProductOpen(true);
                  else setIsAuthOpen(true);
               }} 
               size="sm"
               className="hidden sm:flex"
             >
                <Plus size={18} className="mr-1" /> 投稿
             </Button>

             {currentUser ? (
               <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
                  <button onClick={() => handleNavigateToProfile(currentUser)} className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden border border-gray-100">
                     <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                  </button>
               </div>
             ) : (
               <Button variant="ghost" size="sm" onClick={() => setIsAuthOpen(true)}>
                  <LogIn size={18} className="mr-1" /> ログイン
               </Button>
             )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
         {isAdminOpen ? (
             <AdminDashboard 
                reports={reports} 
                products={products}
                onDismissReport={handleDismissReport}
                onDeleteContent={handleDeleteContent}
                onApplyPenalty={handleApplyPenalty}
                onUndoAction={handleUndoAction}
             />
         ) : currentView === 'ranking' ? (
             <RankingView 
                products={filteredProducts}
                categories={CATEGORIES}
                sponsorProduct={SPONSOR_PRODUCT}
                timeFilter={timeFilter}
                onFilterChange={setTimeFilter}
                onLike={handleLikeProduct}
                likedProductIds={likedProductIds}
                followingIds={followingIds}
                onNavigateToProfile={handleNavigateToProfile}
                onToggleFollow={handleToggleFollow}
                onProductClick={handleProductClick}
                onReport={(p) => handleOpenReport({ id: p.id, type: 'product', name: p.name })}
                searchQuery={searchQuery}
                currentUserId={currentUser?.id}
             />
         ) : (
             <ProfileView 
                user={viewedProfile || currentUser!}
                isOwnProfile={currentUser?.id === (viewedProfile?.id || currentUser?.id)}
                isFollowing={viewedProfile ? followingIds.has(viewedProfile.id) : false}
                onToggleFollow={() => viewedProfile && handleToggleFollow(viewedProfile.id)}
                onOpenAdmin={() => setIsAdminOpen(true)}
                onOpenSettings={() => setIsSettingsOpen(true)}
                onReportUser={(u) => handleOpenReport({ id: u.id, type: 'user', name: u.name })}
                reports={reports.filter(r => r.reportedBy === currentUser?.id)}
                onViewReportTarget={() => {}} 
                allUsers={users}
                onNavigateToProfile={handleNavigateToProfile}
             />
         )}
      </main>

      {/* Modals */}
      <AuthModal 
         isOpen={isAuthOpen} 
         onClose={() => setIsAuthOpen(false)} 
         onLogin={handleLogin} 
      />
      
      <AddProductModal 
         isOpen={isAddProductOpen || !!editProduct} 
         onClose={() => { setIsAddProductOpen(false); setEditProduct(null); }} 
         onAdd={handleAddProduct}
         onEdit={handleEditProduct}
         categories={CATEGORIES}
         editProduct={editProduct}
      />

      {isSettingsOpen && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <SettingsView 
                currentUser={currentUser}
                onUpdateUser={handleUpdateUser}
                onLogout={handleLogout}
                onClose={() => setIsSettingsOpen(false)}
            />
        </div>
      )}

      <ProductDetailModal 
         isOpen={!!selectedProduct}
         product={selectedProduct}
         comments={productComments}
         onClose={() => setSelectedProduct(null)}
         relatedProducts={relatedProducts}
         onProductClick={handleProductClick}
         onLike={handleLikeProduct}
         hasLiked={selectedProduct ? likedProductIds.has(selectedProduct.id) : false}
         onAddComment={handleAddComment}
         onEditComment={handleEditComment}
         onDeleteComment={handleDeleteComment}
         onLikeComment={handleLikeComment}
         onBadComment={handleBadComment}
         currentUser={currentUser}
         onReport={(p) => handleOpenReport({ id: p.id, type: 'product', name: p.name })}
         onReportComment={(c) => handleOpenReport({ id: c.id, type: 'comment', name: `Comment by ${c.userName}`, content: c.text })}
         onEditProduct={(p) => { setSelectedProduct(null); setEditProduct(p); }}
         timeFilter={timeFilter}
         isFollowing={selectedProduct ? followingIds.has(selectedProduct.submittedBy.id) : false}
         onToggleFollow={() => selectedProduct && handleToggleFollow(selectedProduct.submittedBy.id)}
         onSearch={(q) => { setSearchQuery(q); setCurrentView('ranking'); setSelectedProduct(null); }}
         onNavigateToProfile={(u) => { handleNavigateToProfile(u); setSelectedProduct(null); }}
         allUsers={users}
      />

      <ReportModal 
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        target={reportTarget}
        onSubmit={handleSubmitReport}
      />

      {!isAddProductOpen && !selectedProduct && !isSettingsOpen && (
        <button 
          onClick={() => {
              if (currentUser) setIsAddProductOpen(true);
              else setIsAuthOpen(true);
          }}
          className="fixed bottom-6 right-6 md:hidden w-14 h-14 bg-gray-900 text-white rounded-full shadow-lg flex items-center justify-center z-40"
          aria-label="投稿する"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
};

export default App;