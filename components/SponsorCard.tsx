
import React from 'react';
import { Product } from '../types';
import { ExternalLink } from 'lucide-react';

interface SponsorCardProps {
  product: Product;
}

export const SponsorCard: React.FC<SponsorCardProps> = ({ product }) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-8 relative">
      <div className="absolute top-0 left-0 bg-black text-white text-[10px] font-bold px-3 py-1 border-b border-r border-white rounded-br-sm z-10">
        [PR] 企業からのご提案
      </div>
      
      <div className="flex flex-col sm:flex-row">
         <div className="sm:w-1/3 h-48 sm:h-auto relative bg-gray-50 border-r border-gray-100 overflow-hidden">
          <img 
            src={product.imageUrl} 
            alt={product.name} 
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          />
        </div>
        
        <div className="p-6 sm:w-2/3 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-1 mt-6 sm:mt-0">
            <span className="text-gray-500 text-xs font-bold uppercase tracking-wider">{product.submittedBy.name} 提供</span>
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-3">{product.name}</h3>
          <p className="text-gray-600 text-sm mb-5 leading-relaxed">{product.description}</p>
          
          <div className="flex items-center justify-between">
             <div className="flex gap-2">
               {product.tags.map(tag => (
                  <span key={tag} className="text-[10px] text-gray-600 bg-gray-50 border border-gray-300 px-2 py-0.5 rounded-sm">
                    {tag}
                  </span>
                ))}
             </div>
             <button className="text-gray-900 hover:text-black text-sm font-bold flex items-center gap-1 border-b border-gray-300 pb-0.5 hover:border-black transition-all">
               詳細を見る <ExternalLink size={14} />
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};
