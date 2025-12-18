import React, { useState, useEffect, ChangeEvent } from 'react';
import { Button } from './Button';
import { analyzeProductWithGemini } from '../services/geminiService';
import { Sparkles, X, CheckCircle2, ArrowRight, ArrowLeft, Smartphone, Music, Gamepad2, Lightbulb, MapPin, Package, User, MoreHorizontal, Image as ImageIcon, ExternalLink, Folder, Tag } from 'lucide-react';
import { Category, Product } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (p: any) => void;
  onEdit?: (id: string, data: any) => void;
  categories?: Category[];
  editProduct?: Product | null;
}

type RecType = 'gadget' | 'music' | 'game' | 'concept' | 'place' | 'service' | 'person' | 'other';

const STEPS = [
  { id: 1, title: '共通情報' },
  { id: 2, title: '属性詳細' },
  { id: 3, title: '推し理由' }
];

const REC_TYPES: { type: RecType; label: string; icon: React.ReactNode }[] = [
  { type: 'gadget', label: 'モノ', icon: <Smartphone size={20} /> },
  { type: 'music', label: '音楽', icon: <Music size={20} /> },
  { type: 'game', label: 'ゲーム', icon: <Gamepad2 size={20} /> },
  { type: 'concept', label: '概念/本', icon: <Lightbulb size={20} /> },
  { type: 'place', label: '場所', icon: <MapPin size={20} /> },
  { type: 'service', label: 'サービス', icon: <Package size={20} /> },
  { type: 'person', label: '人物', icon: <User size={20} /> },
  { type: 'other', label: 'その他', icon: <MoreHorizontal size={20} /> }
];

export const AddProductModal: React.FC<Props> = ({ isOpen, onClose, onAdd, onEdit, categories = [], editProduct = null }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  
  // Step 1: Basic Info
  const [recType, setRecType] = useState<RecType>('gadget');
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  
  // Step 2: Details
  const [maker, setMaker] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [price, setPrice] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  
  // Step 3: Description & Tags
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');

  useEffect(() => {
    if (!isOpen) {
      // Reset on close
      setTimeout(() => {
        setCurrentStep(1);
        setIsPreviewMode(false);
        setRecType('gadget');
        setName('');
        setImageUrl('');
        setImageFile(null);
        setMaker('');
        setSourceUrl('');
        setPrice('');
        setReleaseDate('');
        setDescription('');
        setCategory('');
        setTags('');
      }, 200);
      return;
    }
    
    if (editProduct) {
      setName(editProduct.name || '');
      setDescription(editProduct.description || '');
      setImageUrl(editProduct.imageUrl || '');
      setCategory(editProduct.category || '');
      setTags((editProduct.tags || []).join(', '));
      setRecType((editProduct.recType as RecType) || 'gadget');
      setMaker(editProduct.maker || '');
      setSourceUrl(editProduct.sourceUrl || '');
      setPrice(editProduct.price || '');
      setReleaseDate(editProduct.releaseDate || '');
      setImageFile(null);
    }
  }, [isOpen, editProduct]);

  if (!isOpen) return null;

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setImageFile(f);
    const preview = URL.createObjectURL(f);
    setImageUrl(preview);

    const fd = new FormData();
    fd.append('image', f);
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      if (res.ok) {
        const j = await res.json();
        if (j?.url) setImageUrl(j.url);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const canUseAI = () => !!name && (!!description || !!imageUrl);

  const handleAI = async () => {
    if (!canUseAI()) { 
      alert('名称と（説明または画像）が必要です'); 
      return;
    }
    setLoadingAI(true);
    try {
      const res = await analyzeProductWithGemini(name, description, (categories || []).map(c => c.name), imageUrl);
      if (res) {
        // Update all fields with AI results
        if (res.officialName && res.officialName !== name) {
          setName(res.officialName);
        }
        if (res.summary) {
          setDescription(res.summary);
        }
        if (res.recType) {
          setRecType(res.recType as RecType);
        }
        if (res.category) {
          setCategory(res.category);
        }
        if (res.maker) {
          setMaker(res.maker);
        }
        if (res.sourceUrl) {
          setSourceUrl(res.sourceUrl);
        }
        if (res.price) {
          setPrice(String(res.price));
        }
        if (res.releaseDate) {
          setReleaseDate(res.releaseDate);
        }
        if (res.tags && res.tags.length > 0) {
          setTags(res.tags.join(', '));
        }
        
        // Show feedback message if available
        if (res.feedbackMessage) {
          alert(`✨ AI補完完了\n\n${res.feedbackMessage}\n\n信頼度: ${res.confidenceScore}%`);
        } else {
          alert('✨ AI補完が完了しました！\n内容を確認して、必要に応じて修正してください。');
        }
      } else {
        alert('⚠️ AI補完に失敗しました。\n\n手動で入力を続けてください。\n\nヒント: Gemini APIの無料枠を使い切った可能性があります。\n新しいAPIキーを取得してください: https://aistudio.google.com/apikey');
      }
    } catch (e: any) {
      console.error('[AI補完エラー]', e);
      
      // Show user-friendly error message
      let errorMessage = '⚠️ AI補完中にエラーが発生しました。';
      
      if (e?.message?.includes('quota') || e?.message?.includes('429')) {
        errorMessage = '⚠️ Gemini APIの無料枠を使い切りました。\n\n手動で入力を続けるか、新しいAPIキーを取得してください。\n\nAPIキー取得先: https://aistudio.google.com/apikey';
      } else if (e?.message?.includes('503')) {
        errorMessage = '⚠️ AI補完機能は現在利用できません。\n\n手動で入力してください。';
      }
      
      alert(errorMessage);
    }
    setLoadingAI(false);
  };

  const handleNext = () => {
    if (currentStep === 1 && !name) {
      alert('名称を入力してください');
      return;
    }
    if (currentStep === 3) {
      setIsPreviewMode(true);
    } else {
      setCurrentStep(prev => Math.min(3, prev + 1));
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(1, prev - 1));
  };

  const handleSubmit = () => {
    if (!name) {
      alert('名称は必須です');
      return;
    }
    if (!category) {
      alert('カテゴリーは必須です');
      return;
    }
    
    const data = {
      name,
      description,
      imageUrl: imageUrl || 'https://via.placeholder.com/400x300?text=No+Image',
      category,
      tags: tags.split(',').map(t => t.trim()).filter(t => t),
      recType,
      maker,
      sourceUrl,
      price,
      releaseDate
    };
    
    if (editProduct && onEdit) {
      onEdit(editProduct.id, data);
    } else {
      onAdd(data);
    }
    onClose();
  };

  const getMakerLabel = () => {
    switch (recType) {
      case 'gadget': return 'メーカー / ブランド';
      case 'music': return 'アーティスト / 作曲者';
      case 'game': return '開発元 / パブリッシャー';
      case 'concept': return '著者 / 提唱者';
      case 'place': return '所在地 / 運営';
      case 'service': return '提供元 / 運営会社';
      case 'person': return '所属 / 肩書き';
      default: return '提供元';
    }
  };

  const getUrlLabel = () => {
    switch (recType) {
      case 'gadget': return '公式サイト / 購入リンク';
      case 'music': return '視聴リンク / 配信サイト';
      case 'game': return '公式サイト / ストアページ';
      case 'concept': return '参考サイト / 購入リンク';
      case 'place': return 'Google Maps / 公式サイト';
      case 'service': return '公式サイト / 登録ページ';
      case 'person': return 'SNS / 公式サイト';
      default: return '関連リンク';
    }
  };

  const renderStep1 = () => (
    <div className="space-y-6 animate-fade-in">
      {/* Recommendation Type */}
      <div>
        <label className="block text-sm font-bold text-gray-800 mb-3">
          おすすめの型（タイプ）
        </label>
        <div className="grid grid-cols-4 gap-2">
          {REC_TYPES.map(rt => (
            <button
              key={rt.type}
              type="button"
              onClick={() => setRecType(rt.type)}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                recType === rt.type
                  ? 'bg-gray-900 border-gray-900 text-white'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-400'
              }`}
            >
              {rt.icon}
              <span className="text-xs font-bold">{rt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Name */}
      <div>
        <label className="block text-sm font-bold text-gray-800 mb-1">
          名称 <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-2 items-center">
          <input
            type="text"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
            placeholder={recType === 'gadget' ? '例: iPhone 15 Pro' : '例: おすすめの名前'}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button 
            onClick={handleAI} 
            isLoading={loadingAI}
            size="sm"
            disabled={!canUseAI()}
            className="shrink-0"
          >
            <Sparkles size={14} className="mr-1" /> 自動入力
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-1">AI機能を使うには、名前と説明or画像が必要です</p>
      </div>

      {/* Image Input + File Upload */}
      <div>
        <label className="block text-sm font-bold text-gray-800 mb-1">
          サムネイル画像 <span className="text-gray-400 font-normal text-xs">(URLまたはファイル, 任意)</span>
        </label>
        <div className="flex gap-3 items-start">
          <div className="flex-1 space-y-2">
            <div className="relative">
              <ImageIcon size={16} className="absolute left-3 top-2.5 text-gray-400" />
              <input
                type="url"
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white text-gray-900"
                placeholder="https://example.com/image.jpg"
                value={imageFile ? '' : imageUrl}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setImageFile(null);
                }}
                disabled={!!imageFile}
              />
            </div>
            <div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFileChange}
                className="block text-xs text-gray-500"
                id="image-upload-input"
              />
              {imageFile && (
                <button
                  type="button"
                  className="ml-2 text-xs text-red-500 underline"
                  onClick={() => {
                    setImageFile(null);
                    setImageUrl('');
                  }}
                >
                  ファイル取消
                </button>
              )}
            </div>
          </div>
          {imageUrl && (
            <div className="w-16 h-10 rounded border border-gray-200 bg-gray-50 overflow-hidden shrink-0">
              <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/64?text=No+Img')} />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 mb-4 flex items-center gap-2 text-sm text-gray-600">
         <span className="font-bold bg-white px-2 py-0.5 rounded border border-gray-200 text-xs">{recType.toUpperCase()}</span>
         <span>として詳細を入力中...</span>
      </div>

      {/* Dynamic Fields */}
      <div>
         <label className="block text-sm font-bold text-gray-800 mb-1">{getMakerLabel()}</label>
         <input 
           type="text" 
           value={maker}
           onChange={e => setMaker(e.target.value)}
           className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
           placeholder={recType === 'gadget' ? 'Sony, Apple など' : ''}
         />
      </div>

      <div>
         <label className="block text-sm font-bold text-gray-800 mb-1">{getUrlLabel()}</label>
         <div className="relative">
            <ExternalLink size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input 
              type="url" 
              value={sourceUrl}
              onChange={e => setSourceUrl(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white text-gray-900"
              placeholder="https://..."
            />
         </div>
      </div>

      {/* Show Price & Date for relevant types */}
      {['gadget', 'game', 'service', 'concept', 'music'].includes(recType) && (
        <div className="grid grid-cols-2 gap-4">
           <div>
              <label className="block text-sm font-bold text-gray-800 mb-1">参考価格</label>
              <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">¥</span>
                  <input
                    type="number"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
                    placeholder="0"
                  />
              </div>
           </div>
           <div>
              <label className="block text-sm font-bold text-gray-800 mb-1">発売日</label>
              <input
                type="date"
                value={releaseDate}
                onChange={e => setReleaseDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900"
              />
           </div>
        </div>
      )}
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6 animate-fade-in">
      {/* Description */}
      <div>
         <label className="block text-sm font-bold text-gray-800 mb-1">
            「推し」の理由・詳細 <span className="text-red-500">*</span>
         </label>
         <textarea
           value={description}
           onChange={e => setDescription(e.target.value)}
           className="w-full px-3 py-2.5 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 h-32 resize-none"
           placeholder="なぜこのコンテンツをおすすめするのか、熱意を持って記述してください。"
         />
         <p className="text-xs text-gray-400 text-right mt-1">{description.length}文字</p>
      </div>

      {/* Category (Theme) */}
      <div>
         <label className="block text-sm font-bold text-gray-800 mb-1">
            関連テーマ (カテゴリー) <span className="text-red-500">*</span>
         </label>
         <div className="relative">
            <Folder size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input 
              type="text" 
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white text-gray-900"
              placeholder="例: 仕事効率化, 癒し, 学び"
              list="category-suggestions"
            />
            <datalist id="category-suggestions">
               {categories.map(c => <option key={c.id} value={c.name} />)}
               <option value="仕事効率化" />
               <option value="健康・ヘルスケア" />
               <option value="エンタメ" />
               <option value="自己啓発" />
            </datalist>
         </div>
      </div>

      {/* Tags */}
      <div>
         <label className="block text-sm font-bold text-gray-800 mb-1">ハッシュタグ</label>
         <div className="relative">
            <Tag size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input 
              type="text" 
              value={tags}
              onChange={e => setTags(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white text-gray-900"
              placeholder="カンマ区切り (例: #初心者向け, #神コスパ)"
            />
         </div>
      </div>
    </div>
  );

  const renderPreview = () => (
    <div className="animate-fade-in bg-gray-50 p-4 rounded-xl border border-gray-200">
       <h3 className="text-center text-sm font-bold text-gray-500 mb-4 uppercase tracking-widest">プレビュー</h3>
       
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm max-w-md mx-auto">
         <div
          className="h-48 relative bg-gray-200 bg-center bg-cover"
          style={{ backgroundImage: imageUrl ? `url(${imageUrl})` : undefined }}
         >
          <div className="absolute inset-0 bg-black/30"></div>
          <div className="absolute top-3 left-3">
            <div className="text-[10px] font-bold bg-white/10 text-white px-2 py-0.5 rounded">{category || 'Uncategorized'}</div>
          </div>
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <h4 className="font-bold text-lg leading-tight mb-1">{name || '名称未入力'}</h4>
            <p className="text-sm line-clamp-3">{description || '説明文がありません...'}</p>
          </div>
         </div>
         <div className="p-4 bg-white">
           <div className="flex items-center gap-2 mb-1">
             <span className="text-[10px] font-bold bg-gray-100 px-1.5 py-0.5 rounded text-gray-600 border border-gray-200">{recType.toUpperCase()}</span>
             {maker && <span className="text-[10px] text-gray-500">{maker}</span>}
           </div>
           {(price || releaseDate) && (
            <div className="flex gap-3 text-xs text-gray-500 mb-2">
              {price && <span>¥{parseInt(price).toLocaleString()}</span>}
              {releaseDate && <span>{releaseDate}</span>}
            </div>
           )}
           <div className="flex gap-1 flex-wrap">
             {tags.split(',').filter(t=>t).map(t => <span key={t} className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">#{t.trim()}</span>)}
           </div>
         </div>
       </div>
       
       <p className="text-center text-xs text-gray-400 mt-4">
          ※ 投稿すると、他のユーザーに公開されます。
       </p>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-gray-100 shrink-0">
          <h2 className="text-lg font-bold text-gray-900">
            {editProduct ? '投稿を編集' : 'おすすめを投稿'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="閉じる">
            <X size={20} />
          </button>
        </div>

        {/* Wizard Progress */}
        {!isPreviewMode && (
          <div className="px-8 py-4 bg-gray-50 border-b border-gray-100 shrink-0">
             <div className="flex items-center justify-between relative">
                <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-200 -z-0"></div>
                {STEPS.map((step) => (
                   <div key={step.id} className={`relative z-10 flex flex-col items-center gap-1 transition-colors ${currentStep >= step.id ? 'text-gray-900' : 'text-gray-400'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
                         currentStep >= step.id ? 'bg-gray-900 border-gray-900 text-white' : 'bg-white border-gray-300'
                      }`}>
                         {step.id}
                      </div>
                      <span className="text-[10px] font-bold bg-gray-50 px-1">{step.title}</span>
                   </div>
                ))}
             </div>
          </div>
        )}

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
           {isPreviewMode ? renderPreview() : (
             <>
               {currentStep === 1 && renderStep1()}
               {currentStep === 2 && renderStep2()}
               {currentStep === 3 && renderStep3()}
             </>
           )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between shrink-0">
           {isPreviewMode ? (
             <>
                <Button variant="ghost" onClick={() => setIsPreviewMode(false)} className="text-gray-600">
                   <ArrowLeft size={16} className="mr-1" /> 修正する
                </Button>
                <Button onClick={handleSubmit} className="px-8">
                   投稿する <CheckCircle2 size={16} className="ml-1" />
                </Button>
             </>
           ) : (
             <>
                <Button 
                  variant="ghost" 
                  onClick={handleBack} 
                  disabled={currentStep === 1}
                  className={currentStep === 1 ? 'invisible' : ''}
                >
                   戻る
                </Button>
                <Button onClick={handleNext} disabled={currentStep === 1 && !name}>
                   {currentStep === 3 ? 'プレビュー' : '次へ'} <ArrowRight size={16} className="ml-1" />
                </Button>
             </>
           )}
        </div>

      </div>
    </div>
  );
};

export default AddProductModal;
