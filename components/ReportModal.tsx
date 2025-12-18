
import React, { useState } from 'react';
import { ReportReason } from '../types';
import { X, Flag, AlertTriangle } from 'lucide-react';
import { Button } from './Button';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  target: { id: string; type: 'product' | 'user' | 'comment'; name: string; content?: string } | null;
  onSubmit: (id: string, type: 'product' | 'user' | 'comment', name: string, reason: ReportReason, description: string, content?: string) => void;
}

export const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, target, onSubmit }) => {
  const [reason, setReason] = useState<ReportReason>(ReportReason.SPAM);
  const [description, setDescription] = useState('');

  if (!isOpen || !target) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(target.id, target.type, target.name, reason, description, target.content);
    setDescription('');
    setReason(ReportReason.SPAM);
    onClose();
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'product': return '投稿';
      case 'user': return 'ユーザー';
      case 'comment': return 'コメント';
      default: return 'コンテンツ';
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-red-50 p-4 flex justify-between items-center border-b border-red-100">
          <h3 className="text-red-800 font-bold flex items-center gap-2">
            <Flag size={18} /> 問題を報告
          </h3>
          <button onClick={onClose} className="text-red-800/50 hover:text-red-800 transition-colors" aria-label="閉じる">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-2">
              対象: <span className="font-bold text-gray-900">{target.name}</span> <span className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-500 ml-1">{getTypeLabel(target.type)}</span>
            </p>
            {target.content && (
              <div className="mb-2 p-2 bg-gray-50 border border-gray-100 rounded text-xs text-gray-600 italic truncate">
                "{target.content}"
              </div>
            )}
            <p className="text-xs text-gray-500">
              この{getTypeLabel(target.type)}に問題があると思われる理由をお知らせください。管理者が確認いたします。
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="report-reason" className="block text-sm font-medium text-gray-700 mb-1">報告理由</label>
              <select 
                id="report-reason"
                value={reason} 
                onChange={(e) => setReason(e.target.value as ReportReason)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none bg-white text-gray-900"
              >
                {Object.values(ReportReason).map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="report-desc" className="block text-sm font-medium text-gray-700 mb-1">詳細（任意）</label>
              <textarea 
                id="report-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-2.5 text-sm h-24 resize-none focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none bg-white text-gray-900"
                placeholder="具体的な問題点をご記入ください..."
              />
            </div>

            <div className="pt-2 flex gap-3">
              <Button type="button" variant="ghost" onClick={onClose} className="flex-1">
                キャンセル
              </Button>
              <Button type="submit" variant="danger" className="flex-1 gap-2">
                <AlertTriangle size={16} /> 報告する
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
