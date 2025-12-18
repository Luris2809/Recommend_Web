
export interface User {
  id: string;
  name: string;
  avatar: string;
  email?: string; // Private field
  isEmailVerified?: boolean;
  isAdmin?: boolean; // Admin privilege flag
  title: TitleType; // Single active title (Rank/Status)
  badges: BadgeType[]; // Collection of achievements
  isPremium: boolean; // Subscription status for gold frame/effects
  createdAt: string; // Account creation date for "New Account" logic
  stats: {
    totalLikesReceived: number;
    contributionLevel: number;
    followersCount: number;
    followingCount: number;
    productLikesReceived: number;
    commentLikesReceived: number; // Functionally "Helpfuls" received
    totalCP: number; // Cumulative Contribution Points
    recentCP: number; // CP earned in the last 3 months (for maintenance check)
  };
  trustScore: number; // 0-100
  dailyLikeLimit: number;
  dailyLikeCount: number;
  lastLikeDate: string;
  activityLog: UserActivity[]; // For spam detection
}

export interface UserActivity {
  type: 'post_product' | 'post_comment' | 'like' | 'report';
  timestamp: number;
}

// 称号 (Rank): 貢献ポイント(CP)に基づくランク
export enum TitleType {
  ROOK = 'ビギナー・テスター', // 0 CP
  ACOLYTE = 'アコライト',      // 100 CP
  FINDER = 'ファインダー',     // 500 CP
  CURATOR = 'キュレーター',    // 2,500 CP
  MASTER = 'マスター',         // 10,000 CP
  LEGEND = 'レジェンド'        // 50,000 CP
}

export const getRankValue = (title: TitleType): number => {
  switch (title) {
    case TitleType.ROOK: return 0;
    case TitleType.ACOLYTE: return 1;
    case TitleType.FINDER: return 2;
    case TitleType.CURATOR: return 3;
    case TitleType.MASTER: return 4;
    case TitleType.LEGEND: return 5;
    default: return 0;
  }
};

// ユーザーバッジ (Badge): 実績やマイルストーン（複数コレクション）
export enum BadgeType {
  FIRST_HUNT = 'ファースト・ペンギン', // 初投稿
  TRUSTED_VOICE = '信頼の目', // 通報承認数など
  TREND_HUNTER = 'トレンドハンター', // トレンド入り
  VETERAN = '古参の証', // 1年以上
  POPULAR = '人気者' // 多くのいいねを獲得
}

// 商品称号の種類
export enum ProductAchievementType {
  DAILY = 'Daily Recommend',        // 🥇 1日のおすすめTop5
  WEEKLY = 'Weekly Top',            // 🏆 週間ランキングTop10
  BEST = 'Best Assessment',         // 💎 累計いいね閾値超え
  HALL_OF_FAME = 'Hall of Fame',    // ⚙️ 殿堂入り（1年以上 & 高評価）
  CURATORS_CHOICE = 'Curator Choice' // 🔎 専門家評価
}

export interface ProductAchievement {
  id: string;
  type: ProductAchievementType;
  awardedAt: string; // ISO DateString
  displayText: string; // e.g. "2024/12/01 Daily Recommend"
}

export interface ProductHistoryEntry {
  timestamp: string;
  editorId: string;
  editorName: string;
  data: {
    name: string;
    description: string;
    category: string;
    tags: string[];
    imageUrl: string;
    releaseDate?: string;
    price?: number;
    maker?: string;
    sourceUrl?: string;
  };
}

export interface LikeTransaction {
  userId: string;
  timestamp: string;
}

export type ContentStatus = 'active' | 'quarantined' | 'deleted';

// New: Recommendation Type Definition
export type RecommendationType = 'gadget' | 'music' | 'game' | 'service' | 'place' | 'concept' | 'person' | 'other';

export interface Product {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  
  // Generic Fields mapped to specific meanings based on recType
  recType: RecommendationType; // The type of recommendation
  category: string; // Used as "Theme" or "Genre"
  tags: string[];
  
  // Optional Attributes
  maker?: string; // Manufacturer, Artist, Author, Creator, Provider
  sourceUrl?: string; // Purchase Link, Stream URL, Official Site, Reference
  releaseDate?: string; 
  price?: number; 

  likes: {
    daily: number;
    weekly: number;
    monthly: number;
    yearly: number;
    allTime: number;
  };
  likeHistory: LikeTransaction[];
  likedBy: string[];
  submittedBy: User;
  createdAt: string;
  isSponsor?: boolean;
  history: ProductHistoryEntry[];
  status: ContentStatus;
  achievements: ProductAchievement[]; 
}

export interface Comment {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  userAvatar: string;
  text: string;
  createdAt: string;
  likes: number; // "Helpful" count
  likedBy: string[];
  bads: number; // "Not Helpful" count
  baddedBy: string[];
  status: ContentStatus;
  parentId?: string;
}

export type TimeFilter = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'allTime' | 'custom';

export interface Category {
  id: string;
  name: string;
  subcategories?: Category[];
}

export interface Report {
  id: string;
  targetId: string;
  targetType: 'product' | 'user' | 'comment';
  targetName: string;
  targetContent?: string;
  reason: ReportReason;
  description?: string;
  reportedBy: string;
  createdAt: string;
  status: 'pending' | 'reviewed' | 'resolved';
  result?: 'restored' | 'deleted' | 'banned' | 'penalized';
  adminNote?: string;
  adminReply?: string;
  penaltyScore?: number;
  penalizedUserId?: string;
}

export enum ReportReason {
  SPAM = 'スパム・宣伝目的',
  INAPPROPRIATE = '不適切なコンテンツ',
  FAKE_INFO = '虚偽の情報・フェイク',
  OFFENSIVE = '攻撃的・誹謗中傷',
  OTHER = 'その他'
}

export enum PenaltyLevel {
  MINOR = 'Minor',
  MEDIUM = 'Medium',
  SEVERE = 'Severe'
}

// --- Advanced Search Types ---
export interface SearchFilters {
  // Layer 1: User/Trust
  minRank: TitleType | null; 
  excludeUnreliable: boolean; 
  highQualityOnly: boolean; 
  tasteMatch: boolean;

  // Layer 2: Time/Trend
  achievementType: ProductAchievementType | '';
  achievementDateRange: { start: string; end: string };
  stableRank: boolean;
  viralStart: boolean;

  // Layer 3: Specs
  priceMin: string;
  priceMax: string;
  requiredTags: string; 
  excludedTags: string; 
}

export const DEFAULT_FILTERS: SearchFilters = {
  minRank: null,
  excludeUnreliable: false,
  highQualityOnly: false,
  tasteMatch: false,
  achievementType: '',
  achievementDateRange: { start: '', end: '' },
  stableRank: false,
  viralStart: false,
  priceMin: '',
  priceMax: '',
  requiredTags: '',
  excludedTags: ''
};
