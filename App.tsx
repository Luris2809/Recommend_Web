
import React, { useState, useMemo, useEffect } from 'react';
import {
  User, Product, Category, TimeFilter, Comment, Report, ReportReason,
  PenaltyLevel, LikeTransaction, ProductHistoryEntry, ContentStatus, TitleType,
  SearchFilters, DEFAULT_FILTERS, UserActivity
} from './types';
import {
  INITIAL_PRODUCTS, CATEGORIES, SPONSOR_PRODUCT, CURRENT_USER, MOCK_USERS, SITE_CONFIG
} from './constants';
import { RankingView } from './components/RankingView';
import { ProfileView } from './components/ProfileView';
import { AddProductModal } from './components/AddProductModal';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AuthModal } from './components/AuthModal';
import { SettingsView } from './components/SettingsView';
import { ReportModal } from './components/ReportModal';
import { AdminDashboard } from './components/AdminDashboard';
import { AdvancedSearchModal } from './components/AdvancedSearchModal';
import { AboutModal } from './components/AboutModal';
import { ProfileEditModal } from './components/ProfileEditModal';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { TermsOfServiceModal } from './components/TermsOfServiceModal';
import { Button } from './components/Button';
import { Plus, User as UserIcon, LogIn, Search, Shield, Sliders, ChevronDown, Flame, Clock, Grid, HelpCircle, Settings, LogOut, Edit, MessageCircle, ExternalLink } from 'lucide-react';
import { analyzeContentQuality, analyzeVotingBehavior, shouldBlockAction } from './services/trollDetectionService';
import { verifySession, logout as authLogout, clearAuth, getStoredUser } from './services/authService';

const App: React.FC = () => {
  // --- State ---
  // Start with NO logged in user for release
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true); // For session restoration

  // Combine CURRENT_USER (admin) and MOCK_USERS (empty) for system users logic
  const [users, setUsers] = useState<User[]>([CURRENT_USER, ...MOCK_USERS]);

  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [comments, setComments] = useState<Comment[]>([]);
  const [reports, setReports] = useState<Report[]>([]);

  // Navigation
  const [currentView, setCurrentView] = useState<'ranking' | 'profile'>('ranking');
  const [viewedProfile, setViewedProfile] = useState<User | null>(null);
  const [rankingViewKey, setRankingViewKey] = useState(0); // For resetting RankingView

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isSearchFilterOpen, setIsSearchFilterOpen] = useState(false); // Default closed
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isProfileEditOpen, setIsProfileEditOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  
  // Password Reset Token from URL
  const [resetToken, setResetToken] = useState<string | null>(null);

  // Report Modal State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ id: string, type: 'product' | 'user' | 'comment', name: string, content?: string } | null>(null);

  // User Menu Dropdown State
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  // Filters & Search State
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('daily');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState('all'); // 'all' or category name
  const [sortType, setSortType] = useState<'likes' | 'date'>('likes');
  const [searchFilters, setSearchFilters] = useState<SearchFilters>(DEFAULT_FILTERS);

  // User Actions State
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());

  // Derived State
  const likedProductIds = useMemo(() => {
    if (!currentUser) return new Set<string>();
    const ids = new Set<string>();
    products.forEach(p => {
      if (p.likedBy.includes(currentUser.id)) ids.add(p.id);
    });
    return ids;
  }, [currentUser, products]);

  // Check if any advanced filter is active
  const isFilterActive = useMemo(() => {
    return JSON.stringify(searchFilters) !== JSON.stringify(DEFAULT_FILTERS);
  }, [searchFilters]);

  // --- Session Restoration on App Load ---
  useEffect(() => {
    const restoreSession = async () => {
      try {
        // Check for password reset token in URL
        const urlParams = new URLSearchParams(window.location.search);
        const resetParam = urlParams.get('reset');
        if (resetParam) {
          setResetToken(resetParam);
          setIsAuthOpen(true);
          // Clear the URL parameter without refresh
          window.history.replaceState({}, '', window.location.pathname);
        }
        
        // Check for stored user first (quick restore)
        const storedUser = getStoredUser();
        
        if (storedUser) {
          // Verify with server
          const result = await verifySession();
          
          if (result.success && result.user) {
            // Create full User object from stored/verified data
            const restoredUser: User = {
              id: result.user.id,
              name: result.user.username,
              avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(result.user.email)}`,
              email: result.user.email,
              isEmailVerified: true,
              isAdmin: result.user.isAdmin,
              title: result.user.isAdmin ? TitleType.LEGEND : TitleType.ROOK,
              badges: [],
              isPremium: result.user.isAdmin,
              stats: { 
                totalLikesReceived: 0, 
                contributionLevel: result.user.isAdmin ? 99 : 1,
                followersCount: 0,
                followingCount: 0,
                productLikesReceived: 0,
                commentLikesReceived: 0,
                totalCP: result.user.isAdmin ? 999999 : 0,
                recentCP: result.user.isAdmin ? 999999 : 0
              },
              trustScore: 100,
              dailyLikeLimit: result.user.isAdmin ? 999 : 10,
              dailyLikeCount: 0,
              lastLikeDate: new Date().toISOString().split('T')[0],
              createdAt: result.user.createdAt || new Date().toISOString(),
              activityLog: []
            };
            
            setCurrentUser(restoredUser);
            console.log('[app] Session restored for:', result.user.email);
          } else {
            // Token invalid, clear stored data
            clearAuth();
          }
        }
      } catch (err) {
        console.error('[app] Session restoration failed:', err);
        clearAuth();
      } finally {
        setIsSessionLoading(false);
      }
    };
    
    restoreSession();
  }, []);

  // Flatten categories for dropdown
  const allCategoryNames = useMemo(() => {
    const names: string[] = [];
    const traverse = (cats: Category[]) => {
      cats.forEach(c => {
        names.push(c.name);
        if (c.subcategories) traverse(c.subcategories);
      });
    };
    traverse(CATEGORIES);
    return Array.from(new Set(names)).sort();
  }, []);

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

      if (currentUser && currentUser.id === userId) {
        setCurrentUser(updatedUser);
        if (newTitle !== user.title) {
          setTimeout(() => alert(`🎉 ランクアップ！\nおめでとうございます！新しい称号「${newTitle}」を獲得しました！`), 500);
        }
      }

      return updatedUser;
    }));
  };

  // --- Handlers ---

  // Navigation / Reset
  const handleGoHome = () => {
    // Reset all search/filter states
    setSearchQuery('');
    setSearchCategory('all');
    setSearchFilters(DEFAULT_FILTERS);
    setSelectedProduct(null);
    setEditProduct(null);
    setIsAdminOpen(false);

    // Reset view and force re-render of RankingView to clear its internal state (breadcrumbs, etc.)
    setCurrentView('ranking');
    setRankingViewKey(prev => prev + 1);

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Auth
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    if (!users.find(u => u.id === user.id)) {
      setUsers(prev => [...prev, user]);
    }
    setIsAuthOpen(false);
  };

  const handleLogout = async () => {
    // Clear auth token and user data
    await authLogout();
    setCurrentUser(null);
    setIsSettingsOpen(false);
    setIsAdminOpen(false); // Close admin panel on logout
    setCurrentView('ranking');
  };

  const handleUpdateUser = (updated: User) => {
    setCurrentUser(updated);
    setUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
  };

  // Helper: Log Activity
  const logUserActivity = (type: UserActivity['type']) => {
    if (!currentUser) return;
    const newActivity: UserActivity = { type, timestamp: Date.now() };
    const updatedUser = {
      ...currentUser,
      activityLog: [newActivity, ...currentUser.activityLog].slice(0, 50) // Keep last 50
    };
    handleUpdateUser(updatedUser);
    return updatedUser;
  };

  // Helper: Apply Auto Penalty
  const applyAutoPenalty = (user: User, reason: string, scoreReduction: number) => {
    alert(`⚠️ セキュリティ警告: ${reason}\n信頼スコアが ${scoreReduction}点 減点されました。`);
    const newTrustScore = Math.max(0, user.trustScore - scoreReduction);
    const updatedUser = { ...user, trustScore: newTrustScore };
    handleUpdateUser(updatedUser);
    return updatedUser; // Return updated user for immediate use
  };

  // Product Actions
  const handleAddProduct = (data: any) => {
    if (!currentUser) return;

    // 🛡️ Content Quality & Spam Check
    const qualityCheck = analyzeContentQuality(`${data.name} ${data.description}`, currentUser, 'post_product');
    if (qualityCheck.isViolating) {
      applyAutoPenalty(currentUser, qualityCheck.reason || 'コンテンツ違反', qualityCheck.penaltyScore);
      if (shouldBlockAction(currentUser.trustScore - qualityCheck.penaltyScore)) {
        alert("信頼スコアが低下しているため、投稿が制限されています。");
        return;
      }
    }
    if (shouldBlockAction(currentUser.trustScore)) {
      alert("アカウントが制限されています。投稿できません。");
      return;
    }

    const newProduct: Product = {
      id: `p-${Date.now()}`,
      name: data.name,
      description: data.description,
      imageUrl: data.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image',
      category: data.category,
      recType: data.recType || 'gadget',
      tags: data.tags,
      maker: data.maker,
      sourceUrl: data.sourceUrl,
      releaseDate: data.releaseDate,
      price: data.price,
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

    // Log Activity & Rank
    logUserActivity('post_product');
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
          imageUrl: p.imageUrl,
          releaseDate: p.releaseDate,
          price: p.price
        }
      };
      return { ...p, ...data, history: [historyEntry, ...p.history] };
    }));
  };

  const handleLikeProduct = (id: string) => {
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }

    if (shouldBlockAction(currentUser.trustScore)) {
      alert("信頼スコアが低下しているため、評価機能が制限されています。");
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
        newLikedBy = newLikedBy.filter(uid => uid !== currentUser.id);
        Object.keys(newLikes).forEach(k => {
          const key = k as keyof typeof newLikes;
          newLikes[key] = Math.max(0, newLikes[key] - 1);
        });
      } else {
        // 🛡️ Voting Behavior Check (Only on Like, not Unlike)
        const voteCheck = analyzeVotingBehavior(currentUser);
        if (voteCheck.isViolating) {
          applyAutoPenalty(currentUser, voteCheck.reason || '不正な投票操作', voteCheck.penaltyScore);
          return p; // Block the like
        }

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

        // Update user stats and Log Activity
        const updatedUser = logUserActivity('like'); // This returns updated user but async state update might lag

        // Manual update to ensure sync
        const nextUser = updatedUser || currentUser;
        const finalUser = {
          ...nextUser,
          dailyLikeCount: nextUser.dailyLikeCount + 1,
          stats: { ...nextUser.stats, totalLikesReceived: nextUser.stats.totalLikesReceived + 1 }
        };
        setTimeout(() => handleUpdateUser(finalUser), 0);

        addCpAndCheckRank(currentUser.id, 5);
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
      return { ...p, likes: newLikes, likeHistory: newLikeHistory, likedBy: newLikedBy };
    }));
  };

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
      if (u.id === followerId) return { ...u, stats: { ...u.stats, followingCount: Math.max(0, u.stats.followingCount + delta) } };
      if (u.id === followingId) return { ...u, stats: { ...u.stats, followersCount: Math.max(0, u.stats.followersCount + delta) } };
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

    // 🛡️ Content Quality Check
    const qualityCheck = analyzeContentQuality(text, currentUser, 'post_comment');
    if (qualityCheck.isViolating) {
      applyAutoPenalty(currentUser, qualityCheck.reason || '不適切なコメント', qualityCheck.penaltyScore);
      if (shouldBlockAction(currentUser.trustScore - qualityCheck.penaltyScore)) {
        alert("信頼スコアが低下しているため、コメントが制限されています。");
        return;
      }
    }
    if (shouldBlockAction(currentUser.trustScore)) {
      alert("アカウントが制限されています。コメントできません。");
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

    logUserActivity('post_comment');
    handleUpdateUser({
      ...currentUser,
      stats: { ...currentUser.stats, contributionLevel: currentUser.stats.contributionLevel + 1 }
    });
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
    setComments(prev => {
      let targetUserId = '';
      const newComments = prev.map(c => {
        if (c.id !== commentId) return c;
        targetUserId = c.userId;
        const hasBadded = c.baddedBy.includes(currentUser.id);
        const newBads = hasBadded ? c.bads - 1 : c.bads + 1;
        // 🛡️ Cooperative Detection: Mass bad ratings (Simplified: 3 bads trigger penalty logic request)
        if (!hasBadded && newBads >= 3) {
          // In a real app, verify these bads come from different high-trust users within short time
          setTimeout(() => handleApplyPenalty(targetUserId, PenaltyLevel.MINOR, "コメントに対する否定的評価が多数集まったため"), 0);
        }
        return {
          ...c,
          bads: newBads,
          baddedBy: hasBadded ? c.baddedBy.filter(id => id !== currentUser.id) : [...c.baddedBy, currentUser.id]
        };
      });
      return newComments;
    });
  };

  // Reports
  const handleOpenReport = (target: { id: string, type: 'product' | 'user' | 'comment', name: string, content?: string }) => {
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

    // 🛡️ Cooperative Detection: Mass Reporting
    // Check if this target has been reported multiple times recently
    const recentReports = reports.filter(r => r.targetId === targetId && r.status === 'pending');
    if (recentReports.length >= 2) { // Threshold: 3rd report triggers auto action
      alert("⚠️ 複数のユーザーから通報が寄せられています。システムによる一時制限がかかる可能性があります。");
      // Auto-hide content if report count is high? For now, just prioritize in dashboard.
    }

    setReports(prev => {
      const filteredReports = prev.filter(r => !(r.reportedBy === currentUser.id && r.targetId === targetId));
      return [newReport, ...filteredReports];
    });

    logUserActivity('report');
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
    switch (level) {
      case PenaltyLevel.MINOR: deduction = 10; break;
      case PenaltyLevel.MEDIUM: deduction = 20; break;
      case PenaltyLevel.SEVERE: deduction = 40; break;
    }
    setUsers(prev => prev.map(u => {
      if (u.id === userId) return { ...u, trustScore: Math.max(0, u.trustScore - deduction), dailyLikeLimit: Math.max(0, Math.floor(u.dailyLikeLimit * 0.8)) };
      return u;
    }));
  };

  const handleUndoAction = (reportId: string) => {
    const report = reports.find(r => r.id === reportId);
    if (!report) return;
    if (report.result === 'deleted') {
      if (report.targetType === 'product') {
        setProducts(prev => prev.map(p => p.id === report.targetId ? { ...p, status: 'active' } : p));
      } else if (report.targetType === 'comment') {
        setComments(prev => prev.map(c => c.id === report.targetId ? { ...c, status: 'active' } : c));
      }
    }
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
    <div className="min-h-screen bg-[#f9f9f9] text-gray-900 font-sans flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">

          {/* Logo & Basic Nav */}
          <div className="flex items-center gap-6 shrink-0">
            <button onClick={handleGoHome} className="text-xl font-bold tracking-tight flex items-center gap-2 text-gray-900 hover:opacity-80 transition-opacity">
              <span className="bg-gray-900 text-white px-3 py-1 rounded-sm text-sm font-bold">RW</span>
              <span className="hidden sm:inline font-serif tracking-tight">RecommendWeb</span>
            </button>
            <button
              onClick={() => setIsAboutOpen(true)}
              className="flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 transition-colors"
              title="サイトについて"
            >
              <HelpCircle size={18} />
              <span className="hidden md:inline">サイトについて</span>
            </button>
            {SITE_CONFIG.discordUrl && (
              <a
                href={SITE_CONFIG.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs font-medium text-indigo-500 hover:text-indigo-700 transition-colors"
                title="Discordでフィードバック"
              >
                <MessageCircle size={18} />
                <span className="hidden md:inline">Discord</span>
              </a>
            )}
          </div>

          {/* Integrated Search Bar (Category + Search + Sort + Filter) */}
          <div className="flex-1 max-w-2xl hidden md:flex items-center">
            <div className="flex w-full items-center bg-[#f0f0f0] border border-transparent focus-within:border-gray-300 focus-within:bg-white rounded-lg transition-all">

              {/* Category Dropdown */}
              <div className="relative border-r border-gray-300/50">
                <select
                  value={searchCategory}
                  onChange={(e) => setSearchCategory(e.target.value)}
                  className="appearance-none bg-transparent pl-3 pr-8 py-2.5 text-xs font-bold text-gray-600 outline-none cursor-pointer hover:text-gray-900 h-full"
                >
                  <option value="all">全カテゴリ</option>
                  {allCategoryNames.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* Search Input */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="キーワード検索..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-2 py-2 bg-transparent outline-none text-sm placeholder-gray-400 text-gray-900"
                />
              </div>

              {/* Sort Dropdown */}
              <div className="relative border-l border-gray-300/50">
                <select
                  value={sortType}
                  onChange={(e) => setSortType(e.target.value as 'likes' | 'date')}
                  className="appearance-none bg-transparent pl-8 pr-8 py-2.5 text-xs font-bold text-gray-600 outline-none cursor-pointer hover:text-gray-900 h-full"
                >
                  <option value="likes">人気順</option>
                  <option value="date">新着順</option>
                </select>
                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                  {sortType === 'likes' ? <Flame size={12} /> : <Clock size={12} />}
                </div>
                <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>

              {/* Filter Button */}
              <button
                onClick={() => setIsSearchFilterOpen(true)}
                className={`p-2 m-1 rounded transition-all ${isFilterActive
                    ? 'bg-gray-800 text-white shadow-sm'
                    : 'text-gray-400 hover:bg-white hover:text-gray-600'
                  }`}
                title="詳細フィルター"
              >
                <Sliders size={16} />
              </button>
            </div>
          </div>

          {/* User Actions */}
          <div className="flex items-center gap-3 shrink-0">
            <Button
              onClick={() => {
                if (currentUser) setIsAddProductOpen(true);
                else setIsAuthOpen(true);
              }}
              size="sm"
              className="hidden sm:flex bg-gray-900 hover:bg-black text-white rounded-md"
            >
              <Plus size={18} className="mr-1" /> 投稿
            </Button>

            {currentUser ? (
              <div className="flex items-center gap-3 pl-3 border-l border-gray-200 relative">
                <button 
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)} 
                  className="w-9 h-9 rounded-full bg-gray-100 overflow-hidden border border-gray-200 hover:border-gray-400 transition-all"
                >
                  <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                </button>
                
                {/* User Dropdown Menu */}
                {isUserMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsUserMenuOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50 animate-fade-in">
                      <div className="px-4 py-2 border-b border-gray-100">
                        <p className="font-bold text-gray-900 truncate">{currentUser.name}</p>
                        <p className="text-xs text-gray-500 truncate">{currentUser.email}</p>
                      </div>
                      
                      <button
                        onClick={() => { handleNavigateToProfile(currentUser); setIsUserMenuOpen(false); }}
                        className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
                      >
                        <UserIcon size={16} className="text-gray-400" />
                        マイプロフィール
                      </button>
                      
                      <button
                        onClick={() => { setIsProfileEditOpen(true); setIsUserMenuOpen(false); }}
                        className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
                      >
                        <Edit size={16} className="text-gray-400" />
                        プロフィール編集
                      </button>
                      
                      <button
                        onClick={() => { setIsSettingsOpen(true); setIsUserMenuOpen(false); }}
                        className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
                      >
                        <Settings size={16} className="text-gray-400" />
                        設定
                      </button>
                      
                      <div className="border-t border-gray-100 mt-2 pt-2">
                        <button
                          onClick={() => { handleLogout(); setIsUserMenuOpen(false); }}
                          className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-3"
                        >
                          <LogOut size={16} />
                          ログアウト
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setIsAuthOpen(true)}>
                <LogIn size={18} className="mr-1" /> ログイン
              </Button>
            )}
          </div>
        </div>

        {/* Mobile Search Bar (visible only on small screens) */}
        <div className="md:hidden px-4 pb-3">
          <div className="flex w-full items-center bg-gray-100 rounded-lg overflow-hidden">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-2 py-2 bg-transparent outline-none text-sm"
              />
            </div>
            <button onClick={() => setIsSearchFilterOpen(true)} className={`p-2 ${isFilterActive ? 'text-gray-900' : 'text-gray-400'}`}>
              <Sliders size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8 flex-1 w-full">
        {isAdminOpen ? (
          <AdminDashboard
            reports={reports}
            products={products}
            users={users}
            comments={comments}
            onDismissReport={handleDismissReport}
            onDeleteContent={handleDeleteContent}
            onApplyPenalty={handleApplyPenalty}
            onUndoAction={handleUndoAction}
            onClose={() => setIsAdminOpen(false)}
          />
        ) : currentView === 'ranking' ? (
          <RankingView
            key={rankingViewKey}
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
            searchCategory={searchCategory}
            sortType={sortType}
            currentUserId={currentUser?.id}
            users={users}
            searchFilters={searchFilters}
            comments={comments}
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
            onViewReportTarget={() => { }}
            allUsers={users}
            onNavigateToProfile={handleNavigateToProfile}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-10 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="flex justify-center gap-6 mb-4 text-sm font-medium text-gray-500">
            <button onClick={() => setIsAboutOpen(true)} className="hover:text-gray-900 transition-colors">RecommendWebについて</button>
            <button onClick={() => setIsTermsOpen(true)} className="hover:text-gray-900 transition-colors">利用規約</button>
            <button onClick={() => setIsPrivacyOpen(true)} className="hover:text-gray-900 transition-colors">プライバシーポリシー</button>
            <a href="mailto:support@recommendweb.com" className="hover:text-gray-900 transition-colors">お問い合わせ</a>
          </div>
          <p className="text-xs text-gray-400">© 2024 RecommendWeb. All rights reserved.</p>
        </div>
      </footer>

      {/* Modals */}
      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />

      <AdvancedSearchModal
        isOpen={isSearchFilterOpen}
        onClose={() => setIsSearchFilterOpen(false)}
        filters={searchFilters}
        onApplyFilters={setSearchFilters}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => { setIsAuthOpen(false); setResetToken(null); }}
        onLogin={handleLogin}
        initialResetToken={resetToken}
      />

      {currentUser && (
        <ProfileEditModal
          isOpen={isProfileEditOpen}
          onClose={() => setIsProfileEditOpen(false)}
          user={currentUser}
          onUpdate={(updates) => {
            if (currentUser) {
              setCurrentUser({ ...currentUser, ...updates });
            }
          }}
        />
      )}

      <AddProductModal
        isOpen={isAddProductOpen || !!editProduct}
        onClose={() => { setIsAddProductOpen(false); setEditProduct(null); }}
        onAdd={handleAddProduct}
        onEdit={handleEditProduct}
        categories={CATEGORIES}
        editProduct={editProduct}
      />

      {isSettingsOpen && currentUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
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

      <PrivacyPolicyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
      />

      <TermsOfServiceModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
      />

      {!isAddProductOpen && !selectedProduct && !isSettingsOpen && (
        <button
          onClick={() => {
            if (currentUser) setIsAddProductOpen(true);
            else setIsAuthOpen(true);
          }}
          className="fixed bottom-6 right-6 md:hidden w-14 h-14 bg-gray-900 text-white rounded-full shadow-lg flex items-center justify-center z-40 hover:bg-black transition-colors"
          aria-label="投稿する"
        >
          <Plus size={24} />
        </button>
      )}
    </div>
  );
};

export default App;
