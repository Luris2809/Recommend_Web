
import React from 'react';
import { BadgeType } from '../types';
import { Award, Feather, Star, Clock, Zap } from 'lucide-react';

interface BadgeProps {
  type: BadgeType;
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({ type, size = 'sm' }) => {
  const getBadgeConfig = (type: BadgeType) => {
    switch (type) {
      case BadgeType.FIRST_HUNT:
        return { 
          icon: Feather, 
          label: 'ファースト・ペンギン', 
          description: '初めて商品を投稿した開拓者の証。',
          style: 'bg-sky-100 text-sky-700 border-sky-200'
        };
      case BadgeType.TRUSTED_VOICE:
        return { 
          icon: Award, 
          label: '信頼の目', 
          description: '的確な報告によりコミュニティの健全化に貢献した証。',
          style: 'bg-emerald-100 text-emerald-700 border-emerald-200'
        };
      case BadgeType.TREND_HUNTER:
        return { 
          icon: Zap, 
          label: 'トレンドハンター', 
          description: '投稿した商品がトレンド入りし、流行を捉えた証。',
          style: 'bg-amber-100 text-amber-700 border-amber-200'
        };
      case BadgeType.VETERAN:
        return { 
          icon: Clock, 
          label: '古参の証', 
          description: '1年以上コミュニティに参加し、貢献し続けている証。',
          style: 'bg-purple-100 text-purple-700 border-purple-200'
        };
      case BadgeType.POPULAR:
        return { 
          icon: Star, 
          label: '人気者', 
          description: '多くのユーザーから支持され、大量のいいねを獲得した証。',
          style: 'bg-rose-100 text-rose-700 border-rose-200'
        };
      default:
        return { 
          icon: Award, 
          label: type, 
          description: '特別な実績を獲得しました。',
          style: 'bg-gray-100 text-gray-700 border-gray-200'
        };
    }
  };

  const config = getBadgeConfig(type);
  const Icon = config.icon;
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-3 py-1 text-xs';
  const iconSize = size === 'sm' ? 12 : 14;

  return (
    <span 
      className={`inline-flex items-center gap-1.5 border rounded-full font-bold transition-transform hover:scale-105 cursor-help ${config.style} ${sizeClasses}`}
      title={`${config.label}\n${config.description}`}
    >
      <Icon size={iconSize} className="shrink-0" />
      {config.label}
    </span>
  );
};
