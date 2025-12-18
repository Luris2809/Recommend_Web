
import { Product, User, TitleType, BadgeType, LikeTransaction, ProductAchievementType } from './types';

// ==================== Site Configuration ====================
export const SITE_CONFIG = {
  name: 'RecommendWeb',
  shortName: 'RW',
  description: 'おすすめ商品・コンテンツを共有するプラットフォーム',
  // Discord招待URL（フィードバック用）
  discordUrl: 'https://discord.gg/your-permanent-invite-code', // ← ここに無期限のDiscord招待URLを設定
  // Twitter/X URL（オプション）
  twitterUrl: '', // 例: 'https://twitter.com/recommendweb'
  // GitHub URL（オプション） 
  githubUrl: '', // 例: 'https://github.com/yourusername/recommendweb',
  // 利用規約・プライバシーポリシーのURL
  termsUrl: '/terms', // 例: /terms-of-service
  privacyUrl: '/privacy' // 例: /privacy-policy
};

// Release Preparation: Only the Admin User exists initially.
export const CURRENT_USER: User = {
  id: 'admin-001',
  name: '管理者 (Owner)',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin',
  title: TitleType.LEGEND,
  badges: [BadgeType.VETERAN, BadgeType.TRUSTED_VOICE],
  isPremium: true,
  isAdmin: true, // Only this user has admin access
  createdAt: new Date().toISOString(),
  stats: {
    totalLikesReceived: 0,
    contributionLevel: 99,
    followersCount: 0,
    followingCount: 0,
    productLikesReceived: 0,
    commentLikesReceived: 0,
    totalCP: 999999, 
    recentCP: 999999
  },
  trustScore: 100,
  dailyLikeLimit: 999,
  dailyLikeCount: 0,
  lastLikeDate: new Date().toISOString().split('T')[0],
  activityLog: []
};

// Empty for release
export const MOCK_USERS: User[] = [];

export const CATEGORIES = [
  {
    id: 'gadgets',
    name: 'ガジェット',
    subcategories: [
      { id: 'audio', name: 'オーディオ' },
      { id: 'pc', name: 'PC周辺機器' },
      { id: 'smartphone', name: 'スマホアクセサリー' }
    ]
  },
  {
    id: 'lifestyle',
    name: 'ライフスタイル',
    subcategories: [
      { id: 'bags', name: 'バッグ' },
      { id: 'desk', name: 'デスク環境' }
    ]
  },
  {
    id: 'culture',
    name: 'カルチャー・教養',
    subcategories: [
      { id: 'music', name: '音楽' },
      { id: 'books', name: '書籍・概念' },
      { id: 'games', name: 'ゲーム' }
    ]
  }
];

// Empty for release
export const INITIAL_PRODUCTS: Product[] = [];

// Optional: Keep one sponsor or remove it. Keeping one as a placeholder/example for the layout.
export const SPONSOR_PRODUCT: Product = {
  id: 'sponsor1',
  name: 'RecommendWeb 公式',
  description: 'ここはスポンサー枠です。ランキングとは独立して表示されます。',
  imageUrl: 'https://placehold.co/600x400/111827/ffffff?text=Sponsor+Space',
  category: '運営からのお知らせ',
  recType: 'other',
  maker: 'RecommendWeb',
  tags: ['#お知らせ', '#スポンサー募集中'],
  likes: { daily: 0, weekly: 0, monthly: 0, yearly: 0, allTime: 0 },
  likeHistory: [],
  likedBy: [],
  submittedBy: CURRENT_USER,
  createdAt: new Date().toISOString(),
  isSponsor: true,
  history: [],
  status: 'active',
  achievements: []
};
