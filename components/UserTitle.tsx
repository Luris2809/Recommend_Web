
import React from 'react';
import { TitleType } from '../types';
import { Crown, Sparkles, Shield, User, Compass, Library } from 'lucide-react';

interface UserTitleProps {
  title: TitleType;
  isPremium?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const UserTitle: React.FC<UserTitleProps> = ({ title, isPremium = false, size = 'sm', className = '' }) => {
  
  const getTitleConfig = () => {
    switch (title) {
        case TitleType.LEGEND: 
          return { classes: "bg-gradient-to-r from-amber-100 to-yellow-200 text-amber-900 border-amber-300", icon: Crown };
        case TitleType.MASTER: 
          return { classes: "bg-purple-100 text-purple-800 border-purple-200", icon: Shield };
        case TitleType.CURATOR: 
          return { classes: "bg-blue-100 text-blue-800 border-blue-200", icon: Library };
        case TitleType.FINDER: 
          return { classes: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: Compass };
        case TitleType.ACOLYTE: 
          return { classes: "bg-slate-100 text-slate-600 border-slate-200", icon: User };
        default: // ROOK
          return { classes: "bg-gray-50 text-gray-500 border-gray-200 border-dashed", icon: User };
    }
  };

  const config = getTitleConfig();
  const Icon = config.icon;

  // Premium: Golden glow/border
  const premiumClasses = isPremium 
    ? "ring-2 ring-amber-400 ring-offset-1 shadow-sm" 
    : "";

  const sizeClasses = {
    sm: "text-[10px] px-1.5 py-0.5",
    md: "text-xs px-2.5 py-1",
    lg: "text-sm px-3 py-1.5"
  };

  return (
    <div className={`inline-flex items-center gap-1 font-bold border rounded-md whitespace-nowrap ${config.classes} ${premiumClasses} ${sizeClasses[size]} ${className}`}>
      <Icon size={size === 'sm' ? 10 : 14} fill={title === TitleType.LEGEND ? "currentColor" : "none"} className={title === TitleType.LEGEND ? "text-amber-600" : ""} />
      {title}
      {isPremium && <Sparkles size={size === 'sm' ? 8 : 12} className="ml-0.5 text-amber-500" fill="currentColor" />}
    </div>
  );
};
