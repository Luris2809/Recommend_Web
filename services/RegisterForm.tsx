import React, { useState } from 'react';
import { register } from '../../services/authService';
import { SITE_CONFIG } from '../../constants';

const RegisterForm: React.FC = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!agreedToTerms) {
      setError('利用規約とプライバシーポリシーへの同意が必要です。');
      return;
    }

    setIsLoading(true);
    try {
      const response = await register(email, password, username, agreedToTerms);
      if (response.success) {
        setSuccess(true);
        // ここでログイン後のページにリダイレクトするなどの処理を実装
        // 例: window.location.href = '/';
      } else {
        setError(response.error || '登録に失敗しました。');
      }
    } catch (err) {
      setError('ネットワークエラーが発生しました。');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center p-8 bg-gray-800 rounded-lg">
        <h2 className="text-2xl font-bold text-white mb-4">登録完了</h2>
        <p className="text-gray-300">アカウントの登録が完了しました。ようこそ RecommendWeb へ！</p>
        <p className="text-gray-400 mt-2">自動的にリダイレクトします...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md p-8 space-y-6 bg-gray-800 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold text-center text-white">新規登録</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="username" className="block text-sm font-medium text-gray-300">
            ユーザー名
          </label>
          <input
            id="username"
            name="username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2 mt-1 text-white bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-300">
            メールアドレス
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 mt-1 text-white bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-300">
            パスワード
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 mt-1 text-white bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex items-center">
          <input
            id="terms"
            name="terms"
            type="checkbox"
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
            className="w-4 h-4 text-indigo-600 bg-gray-700 border-gray-600 rounded focus:ring-indigo-500"
          />
          <label htmlFor="terms" className="ml-2 block text-sm text-gray-300">
            <a href={SITE_CONFIG.termsUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-indigo-400">利用規約</a> と 
            <a href={SITE_CONFIG.privacyUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-indigo-400">プライバシーポリシー</a> に同意する
          </label>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <div>
          <button type="submit" disabled={!agreedToTerms || isLoading} className="w-full px-4 py-2 font-bold text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:bg-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-indigo-500">
            {isLoading ? '登録中...' : '登録する'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RegisterForm;