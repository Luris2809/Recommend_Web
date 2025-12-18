import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { Button } from './Button';
import { X, User as UserIcon, Camera, Lock, Eye, EyeOff, Check, Loader2 } from 'lucide-react';
import { updateProfile, changePassword } from '../services/authService';

interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  onUpdate: (updatedUser: Partial<User>) => void;
}

type TabType = 'profile' | 'password' | 'avatar';

// DiceBear avatar seeds for selection
const AVATAR_SEEDS = [
  'Felix', 'Aneka', 'Cleo', 'Leo', 'Max', 'Luna', 'Charlie', 'Bella',
  'Milo', 'Lucy', 'Oscar', 'Ruby', 'Jack', 'Lily', 'Bear', 'Coco',
  'Buddy', 'Daisy', 'Duke', 'Sadie', 'Cooper', 'Molly', 'Rocky', 'Zoe'
];

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  isOpen,
  onClose,
  user,
  onUpdate
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('profile');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  
  // Profile form state
  const [username, setUsername] = useState(user.name);
  const [bio, setBio] = useState('');
  
  // Avatar state
  const [selectedAvatar, setSelectedAvatar] = useState(user.avatar);
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  
  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUsername(user.name);
      setSelectedAvatar(user.avatar);
      setBio('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage('');
      setErrorMessage('');
      setActiveTab('profile');
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const getPasswordStrength = (pass: string) => {
    if (!pass) return 0;
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;
    return score;
  };

  const handleSaveProfile = async () => {
    if (!username.trim()) {
      setErrorMessage('ユーザー名を入力してください');
      return;
    }
    
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    
    try {
      const result = await updateProfile({
        username: username.trim(),
        avatar: selectedAvatar,
        bio: bio.trim()
      });
      
      if (result.success && result.user) {
        setSuccessMessage('プロフィールを更新しました');
        onUpdate({
          name: result.user.username,
          avatar: result.user.avatar || user.avatar
        });
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setErrorMessage(result.error || '更新に失敗しました');
      }
    } catch (err) {
      setErrorMessage('エラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMessage('すべての項目を入力してください');
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setErrorMessage('新しいパスワードが一致しません');
      return;
    }
    
    if (getPasswordStrength(newPassword) < 2) {
      setErrorMessage('パスワードが弱すぎます');
      return;
    }
    
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');
    
    try {
      const result = await changePassword(currentPassword, newPassword);
      
      if (result.success) {
        setSuccessMessage('パスワードを変更しました');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setErrorMessage(result.error || '変更に失敗しました');
      }
    } catch (err) {
      setErrorMessage('エラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAvatar = (seed: string) => {
    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
    setSelectedAvatar(avatarUrl);
  };

  const handleCustomAvatar = () => {
    if (customAvatarUrl.trim()) {
      setSelectedAvatar(customAvatarUrl.trim());
    }
  };

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'プロフィール', icon: <UserIcon size={16} /> },
    { id: 'avatar', label: 'アバター', icon: <Camera size={16} /> },
    { id: 'password', label: 'パスワード', icon: <Lock size={16} /> }
  ];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">プロフィール編集</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setErrorMessage(''); setSuccessMessage(''); }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {/* Success/Error Messages */}
          {successMessage && (
            <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg border border-green-100 flex items-center gap-2">
              <Check size={16} />
              {successMessage}
            </div>
          )}
          {errorMessage && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg border border-red-100">
              {errorMessage}
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="space-y-5">
              {/* Current Avatar Preview */}
              <div className="flex items-center gap-4">
                <img
                  src={selectedAvatar}
                  alt="Avatar"
                  className="w-16 h-16 rounded-full bg-gray-100"
                />
                <div>
                  <p className="font-medium text-gray-900">{user.email}</p>
                  <p className="text-sm text-gray-500">メールアドレスは変更できません</p>
                </div>
              </div>

              {/* Username */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  ユーザー名
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={50}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="ユーザー名"
                />
                <p className="text-xs text-gray-400 mt-1">{username.length}/50文字</p>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  自己紹介 <span className="font-normal text-gray-400">(任意)</span>
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={200}
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                  placeholder="自己紹介を入力..."
                />
                <p className="text-xs text-gray-400 mt-1">{bio.length}/200文字</p>
              </div>

              <Button
                onClick={handleSaveProfile}
                className="w-full"
                disabled={isLoading || !username.trim()}
              >
                {isLoading ? <Loader2 size={16} className="animate-spin mr-2" /> : null}
                保存する
              </Button>
            </div>
          )}

          {/* Avatar Tab */}
          {activeTab === 'avatar' && (
            <div className="space-y-5">
              {/* Current Selection */}
              <div className="text-center">
                <img
                  src={selectedAvatar}
                  alt="Selected Avatar"
                  className="w-24 h-24 rounded-full bg-gray-100 mx-auto mb-2"
                />
                <p className="text-sm text-gray-500">選択中のアバター</p>
              </div>

              {/* Preset Avatars */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  プリセットから選択
                </label>
                <div className="grid grid-cols-6 gap-2">
                  {AVATAR_SEEDS.map(seed => {
                    const url = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;
                    return (
                      <button
                        key={seed}
                        onClick={() => handleSelectAvatar(seed)}
                        className={`p-1 rounded-lg transition-all ${
                          selectedAvatar === url
                            ? 'ring-2 ring-blue-500 bg-blue-50'
                            : 'hover:bg-gray-100'
                        }`}
                      >
                        <img
                          src={url}
                          alt={seed}
                          className="w-10 h-10 rounded-full"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom URL */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  カスタムURL <span className="font-normal text-gray-400">(任意)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customAvatarUrl}
                    onChange={(e) => setCustomAvatarUrl(e.target.value)}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                    placeholder="https://example.com/avatar.png"
                  />
                  <Button
                    onClick={handleCustomAvatar}
                    variant="secondary"
                    disabled={!customAvatarUrl.trim()}
                  >
                    適用
                  </Button>
                </div>
              </div>

              <Button
                onClick={handleSaveProfile}
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? <Loader2 size={16} className="animate-spin mr-2" /> : null}
                アバターを保存
              </Button>
            </div>
          )}

          {/* Password Tab */}
          {activeTab === 'password' && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  現在のパスワード
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-3 text-gray-400" />
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="現在のパスワード"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                  >
                    {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  新しいパスワード
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-3 text-gray-400" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="8文字以上、大文字・数字を含む"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {newPassword && (
                  <div className="mt-2 flex gap-1 h-1.5">
                    {[1, 2, 3, 4].map(i => (
                      <div
                        key={i}
                        className={`flex-1 rounded-full transition-colors ${
                          i <= getPasswordStrength(newPassword)
                            ? getPasswordStrength(newPassword) <= 1
                              ? 'bg-red-500'
                              : getPasswordStrength(newPassword) === 2
                              ? 'bg-yellow-500'
                              : 'bg-green-500'
                            : 'bg-gray-100'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">
                  新しいパスワード（確認）
                </label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3 top-3 text-gray-400" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="もう一度入力"
                  />
                </div>
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">パスワードが一致しません</p>
                )}
              </div>

              <Button
                onClick={handleChangePassword}
                className="w-full"
                disabled={isLoading || !currentPassword || !newPassword || !confirmPassword}
              >
                {isLoading ? <Loader2 size={16} className="animate-spin mr-2" /> : null}
                パスワードを変更
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
