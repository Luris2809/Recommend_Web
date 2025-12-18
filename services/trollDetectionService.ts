
import { User, UserActivity } from '../types';

interface DetectionResult {
  isViolating: boolean;
  reason?: string;
  penaltyScore: number;
}

const FORBIDDEN_WORDS = ['casino', 'bet', 'http://malicious', 'die', 'kill', '馬鹿', '死ね', 'www', 'ゴミ', 'fake', 'scam'];
const SPAM_THRESHOLD_COUNT = 5;
const SPAM_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MIN_CONTENT_LENGTH = 5;

// 1. Content Quality Check
export const analyzeContentQuality = (text: string, user: User, activityType: 'post_product' | 'post_comment'): DetectionResult => {
  let penalty = 0;
  const reasons: string[] = [];

  // A. Forbidden Words
  const lowerText = text.toLowerCase();
  const foundForbidden = FORBIDDEN_WORDS.some(word => lowerText.includes(word));
  if (foundForbidden) {
    penalty += 50; // Severe
    reasons.push('不適切な表現または禁止ワードが含まれています');
  }

  // B. Length Check (Low Quality)
  if (text.length < MIN_CONTENT_LENGTH) {
    // Only penalize if frequent short posts
    const recentShortPosts = user.activityLog.filter(a => 
      a.type === activityType && 
      (Date.now() - a.timestamp) < SPAM_WINDOW_MS
    ).length;

    if (recentShortPosts >= 3) {
      penalty += 10;
      reasons.push('短すぎる投稿の連投（低品質コンテンツ）');
    }
  }

  // C. Frequency Check (Spamming)
  const recentActivity = user.activityLog.filter(a => 
    a.type === activityType && 
    (Date.now() - a.timestamp) < SPAM_WINDOW_MS
  ).length;

  if (recentActivity >= SPAM_THRESHOLD_COUNT) {
    penalty += 20;
    reasons.push('短時間での大量投稿（スパム行為）');
  }

  return {
    isViolating: penalty > 0,
    reason: reasons.join(', '),
    penaltyScore: penalty
  };
};

// 2. Voting Behavior Check
export const analyzeVotingBehavior = (user: User): DetectionResult => {
  let penalty = 0;
  const reasons: string[] = [];
  const VOTE_WINDOW_MS = 60 * 1000; // 1 minute
  const MAX_VOTES_IN_WINDOW = 5; // Humanly impossible to read and verify 5 products in 1 min properly

  const recentVotes = user.activityLog.filter(a => 
    a.type === 'like' && 
    (Date.now() - a.timestamp) < VOTE_WINDOW_MS
  ).length;

  if (recentVotes >= MAX_VOTES_IN_WINDOW) {
    penalty += 15;
    reasons.push('不自然な速度での評価（無差別な投票/Bot判定）');
  }

  // 3. New Account Monitoring (Combined with Voting)
  const accountAgeMs = Date.now() - new Date(user.createdAt).getTime();
  const isNewAccount = accountAgeMs < 24 * 60 * 60 * 1000; // 24 hours

  if (isNewAccount && recentVotes >= 3) {
    penalty += 30; // Stricter for new accounts
    reasons.push('新規アカウントによる異常な投票行動');
  }

  return {
    isViolating: penalty > 0,
    reason: reasons.join(', '),
    penaltyScore: penalty
  };
};

// Helper to determine if action should be blocked based on score
export const shouldBlockAction = (trustScore: number): boolean => {
  return trustScore <= 40; // "Frozen" or "Restricted" state
};
