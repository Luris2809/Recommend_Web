
import React, { useState, useEffect } from 'react';
import { User, TitleType } from '../types';
import { Button } from './Button';
import { MOCK_USERS, CURRENT_USER, SITE_CONFIG } from '../constants';
import { Sparkles, Mail, Lock, ShieldCheck, Check, ArrowRight, Eye, EyeOff, Loader2, RefreshCw, User as UserIcon, KeyRound, ArrowLeft } from 'lucide-react';
import { saveAuth, login as authLogin, register as authRegister } from '../services/authService';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: User) => void;
  initialResetToken?: string | null; // For password reset deep link
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLogin, initialResetToken }) => {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>('signup');
  const [step, setStep] = useState(1); // 1: Credentials, 2: Verification, 3: Profile
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [username, setUsername] = useState('');
  
  // Security State
  const [captchaChecked, setCaptchaChecked] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false); // ★ 利用規約同意の状態を追加
  const [isCaptchaLoading, setIsCaptchaLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [signupError, setSignupError] = useState('');
  const [demoCode, setDemoCode] = useState(''); // Demo verification code from server
  
  // Login State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  
  // Password Reset State
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    if (isOpen) {
      // Reset state on open
      setMode('signup');
      setStep(1);
      setEmail('');
      setPassword('');
      setVerificationCode('');
      setUsername('');
      setCaptchaChecked(false);
      setAgreedToTerms(false); // ★ 状態をリセット
      setSignupError('');
      setDemoCode('');
      // Reset login state
      setLoginEmail('');
      setLoginPassword('');
      setLoginError('');
      // Reset forgot password state
      setForgotEmail('');
      setForgotSuccess(false);
      setForgotError('');
      // Reset password reset state
      setResetToken('');
      setResetEmail('');
      setNewPassword('');
      setConfirmPassword('');
      setResetSuccess(false);
      setResetError('');
      
      // Handle initial reset token from URL
      if (initialResetToken) {
        setResetToken(initialResetToken);
        setMode('reset');
        verifyResetToken(initialResetToken);
      }
    }
  }, [isOpen, initialResetToken]);
  
  // Verify reset token
  const verifyResetToken = async (token: string) => {
    try {
      const response = await fetch('/api/auth/verify-reset-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
      const data = await response.json();
      if (data.valid) {
        setResetEmail(data.email);
      } else {
        setResetError('リセットリンクが無効または期限切れです');
      }
    } catch (err) {
      setResetError('サーバーに接続できません');
    }
  };
  
  if (!isOpen) return null;

  // --- Helpers ---

  const getPasswordStrength = (pass: string) => {
    if (!pass) return 0;
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1; // Special char
    return score; // 0 to 4
  };

  const strength = getPasswordStrength(password);
  
  const getStrengthLabel = (s: number) => {
    switch(s) {
      case 0: case 1: return { label: '弱い', color: 'bg-red-500', text: 'text-red-500' };
      case 2: return { label: '普通', color: 'bg-yellow-500', text: 'text-yellow-600' };
      case 3: return { label: '強い', color: 'bg-green-500', text: 'text-green-600' };
      case 4: return { label: '非常に強い', color: 'bg-emerald-600', text: 'text-emerald-700' };
      default: return { label: '', color: 'bg-gray-200', text: 'text-gray-400' };
    }
  };

  const strengthInfo = getStrengthLabel(strength);

  const handleCaptchaClick = () => {
    if (captchaChecked) return;
    setIsCaptchaLoading(true);
    // Simulate API check
    setTimeout(() => {
      setIsCaptchaLoading(false);
      setCaptchaChecked(true);
    }, 1000);
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !captchaChecked || !agreedToTerms) return; // ★ 同意をチェック
    if (strength < 2) {
      setSignupError("パスワードが弱すぎます。英数字や記号を組み合わせてください。");
      return;
    }
    
    setIsLoading(true);
    setSignupError('');
    
    try {
      const response = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      const data = await response.json();
      
      if (!response.ok || !data.success) {
        setSignupError(data.error || '確認コードの送信に失敗しました');
        setIsLoading(false);
        return;
      }
      
      // For demo: store the code to show hint
      if (data.demoCode) {
        setDemoCode(data.demoCode);
      }
      
      setStep(2);
      console.log("Code sent to", email);
    } catch (err) {
      console.error('Send code error:', err);
      setSignupError('サーバーに接続できません');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationCode.length < 6) return;
    
    setIsLoading(true);
    setSignupError('');
    
    try {
      const response = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: verificationCode })
      });
      
      const data = await response.json();
      
      if (!response.ok || !data.success) {
        setSignupError(data.error || '確認コードの認証に失敗しました');
        setIsLoading(false);
        return;
      }
      
      setStep(3);
    } catch (err) {
      console.error('Verify code error:', err);
      setSignupError('サーバーに接続できません');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;

    setIsLoading(true);
    setSignupError('');
    
    try {
      const result = await authRegister(email, password, username.trim(), agreedToTerms); // ★ 同意情報を渡す
      
      if (!result.success || !result.user) {
        setSignupError(result.error || '登録に失敗しました');
        setIsLoading(false);
        return;
      }

      const newUser: User = {
        id: result.user.id,
        name: result.user.username,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(result.user.username)}`,
        email: result.user.email,
        isEmailVerified: true,
        title: TitleType.ROOK,
        badges: [],
        isPremium: false,
        stats: { 
          totalLikesReceived: 0, 
          contributionLevel: 1,
          followersCount: 0,
          followingCount: 0,
          productLikesReceived: 0,
          commentLikesReceived: 0,
          totalCP: 0,
          recentCP: 0
        },
        trustScore: 100,
        dailyLikeLimit: 10,
        dailyLikeCount: 0,
        lastLikeDate: new Date().toISOString().split('T')[0],
        createdAt: result.user.createdAt || new Date().toISOString(),
        activityLog: []
      };
      onLogin(newUser);
    } catch (err) {
      console.error('Registration error:', err);
      setSignupError('サーバーに接続できません');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMockLogin = (user: User) => {
    onLogin(user);
  };

  // Login form submit handler
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;
    
    setIsLoading(true);
    setLoginError('');
    
    try {
      // Use authService for login (handles token storage)
      const result = await authLogin(loginEmail, loginPassword);
      
      if (!result.success || !result.user) {
        setLoginError(result.error || 'ログインに失敗しました');
        setIsLoading(false);
        return;
      }
      
      const isAdminEmail = result.user.isAdmin;
      
      // Check if user exists in MOCK_USERS
      const existingUser = MOCK_USERS.find(u => u.email === loginEmail);
      
      if (existingUser) {
        // Update existing user with admin status from backend
        existingUser.isAdmin = isAdminEmail;
        onLogin(existingUser);
      } else {
        // Create a new user session based on backend response
        const userName = result.user.username || loginEmail.split('@')[0];
        const loggedInUser: User = {
          id: result.user.id || `u-${Date.now()}`,
          name: userName,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(loginEmail)}`,
          email: loginEmail,
          isEmailVerified: true,
          isAdmin: isAdminEmail,
          title: isAdminEmail ? TitleType.LEGEND : TitleType.ROOK,
          badges: [],
          isPremium: isAdminEmail,
          stats: { 
            totalLikesReceived: 0, 
            contributionLevel: isAdminEmail ? 99 : 1,
            followersCount: 0,
            followingCount: 0,
            productLikesReceived: 0,
            commentLikesReceived: 0,
            totalCP: isAdminEmail ? 999999 : 0,
            recentCP: isAdminEmail ? 999999 : 0
          },
          trustScore: 100,
          dailyLikeLimit: isAdminEmail ? 999 : 10,
          dailyLikeCount: 0,
          lastLikeDate: new Date().toISOString().split('T')[0],
          createdAt: result.user.createdAt || new Date().toISOString(),
          activityLog: []
        };
        onLogin(loggedInUser);
      }
    } catch (err) {
      console.error('Login error:', err);
      setLoginError('サーバーに接続できません');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle forgot password
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    
    setIsLoading(true);
    setForgotError('');
    
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setForgotSuccess(true);
      } else {
        setForgotError(data.error || 'エラーが発生しました');
      }
    } catch (err) {
      console.error('Forgot password error:', err);
      setForgotError('サーバーに接続できません');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle password reset
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) return;
    
    if (newPassword !== confirmPassword) {
      setResetError('パスワードが一致しません');
      return;
    }
    
    const passwordStrength = getPasswordStrength(newPassword);
    if (passwordStrength < 2) {
      setResetError('パスワードが弱すぎます。英数字や記号を組み合わせてください。');
      return;
    }
    
    setIsLoading(true);
    setResetError('');
    
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setResetSuccess(true);
      } else {
        setResetError(data.error || 'パスワードリセットに失敗しました');
      }
    } catch (err) {
      console.error('Reset password error:', err);
      setResetError('サーバーに接続できません');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick test user login
  const handleQuickUserLogin = () => {
    const testUser: User = {
      id: `test-${Date.now()}`,
      name: 'テストユーザー',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=TestUser',
      email: 'test@example.com',
      isEmailVerified: true,
      title: TitleType.ACOLYTE,
      badges: [],
      isPremium: false,
      stats: { 
        totalLikesReceived: 5, 
        contributionLevel: 3,
        followersCount: 2,
        followingCount: 5,
        productLikesReceived: 3,
        commentLikesReceived: 2,
        totalCP: 150,
        recentCP: 50
      },
      trustScore: 100,
      dailyLikeLimit: 10,
      dailyLikeCount: 0,
      lastLikeDate: new Date().toISOString().split('T')[0],
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days ago
      activityLog: []
    };
    onLogin(testUser);
  };

  // --- Renders ---

  const renderStep1 = () => (
    <form onSubmit={handleSendCode} className="space-y-5 animate-fade-in">
      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">メールアドレス</label>
        <div className="relative">
          <Mail size={18} className="absolute left-3 top-3 text-gray-400" />
          <input 
            type="email" 
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
            placeholder="example@email.com"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">パスワード</label>
        <div className="relative">
          <Lock size={18} className="absolute left-3 top-3 text-gray-400" />
          <input 
            type={showPassword ? "text" : "password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
            placeholder="8文字以上、大文字・数字・記号を含む"
          />
          <button 
            type="button" 
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        
        {/* Strength Meter */}
        {password && (
          <div className="mt-2">
            <div className="flex justify-between text-xs mb-1 font-bold">
              <span className={strengthInfo.text}>{strengthInfo.label}</span>
              <span className="text-gray-400">強度目安</span>
            </div>
            <div className="flex gap-1 h-1.5">
              {[1, 2, 3, 4].map(i => (
                <div 
                  key={i} 
                  className={`flex-1 rounded-full transition-colors ${i <= strength ? strengthInfo.color : 'bg-gray-100'}`} 
                />
              ))}
            </div>
            <ul className="text-[10px] text-gray-500 mt-2 list-disc list-inside space-y-0.5">
               <li className={password.length >= 8 ? 'text-green-600' : ''}>8文字以上</li>
               <li className={/[A-Z]/.test(password) ? 'text-green-600' : ''}>大文字を含む</li>
               <li className={/[0-9]/.test(password) ? 'text-green-600' : ''}>数字を含む</li>
            </ul>
          </div>
        )}
      </div>

      {/* Mock CAPTCHA */}
      <div 
        className={`border rounded-lg p-3 flex items-center gap-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors select-none ${captchaChecked ? 'border-green-300 bg-green-50' : 'border-gray-300'}`}
        onClick={handleCaptchaClick}
      >
        <div className={`w-6 h-6 border-2 rounded flex items-center justify-center bg-white ${captchaChecked ? 'border-green-500' : 'border-gray-400'}`}>
           {isCaptchaLoading ? (
             <Loader2 size={14} className="animate-spin text-gray-500" />
           ) : captchaChecked ? (
             <Check size={16} className="text-green-600" />
           ) : null}
        </div>
        <span className={`text-sm ${captchaChecked ? 'text-green-700 font-bold' : 'text-gray-600'}`}>
          私はロボットではありません
        </span>
        <ShieldCheck size={20} className="ml-auto text-gray-300" />
      </div>

      {/* ★ 利用規約同意チェックボックス */}
      <div className="flex items-start">
        <input
          id="terms"
          name="terms"
          type="checkbox"
          checked={agreedToTerms}
          onChange={(e) => setAgreedToTerms(e.target.checked)}
          className="w-4 h-4 mt-0.5 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 shrink-0"
        />
        <label htmlFor="terms" className="ml-2 block text-xs text-gray-500">
          <a href={SITE_CONFIG.termsUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">利用規約</a> と 
          <a href={SITE_CONFIG.privacyUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">プライバシーポリシー</a> に同意の上、ご登録ください。
        </label>
      </div>


      {signupError && (
        <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-100">
          {signupError}
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={!email || !password || !captchaChecked || isLoading}>
        {isLoading ? '処理中...' : '確認コードを送信'}
      </Button>
    </form>
  );

  const renderStep2 = () => (
    <form onSubmit={handleVerifyCode} className="space-y-6 animate-fade-in text-center">
      <div className="bg-blue-50 text-blue-800 p-4 rounded-xl border border-blue-100 text-sm">
        <Mail size={24} className="mx-auto mb-2 text-blue-600" />
        <p className="font-bold mb-1">確認コードを送信しました</p>
        <p>{email}</p>
      </div>

      {/* Demo code hint */}
      {demoCode && (
        <div className="bg-yellow-50 text-yellow-800 p-3 rounded-lg border border-yellow-200 text-sm">
          <p className="font-bold">🔧 デモ用確認コード: <span className="font-mono">{demoCode}</span></p>
          <p className="text-xs text-yellow-600 mt-1">※本番環境ではメールで送信されます</p>
        </div>
      )}

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-2">確認コード (6桁)</label>
        <input 
          type="text" 
          value={verificationCode}
          onChange={(e) => setVerificationCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
          className="w-full text-center text-2xl font-mono tracking-widest py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
          placeholder="000000"
          autoFocus
        />
      </div>

      {signupError && (
        <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-100">
          {signupError}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <Button type="submit" size="lg" className="w-full" disabled={verificationCode.length < 6 || isLoading}>
          {isLoading ? '認証中...' : '認証する'}
        </Button>
        <button type="button" onClick={() => { setStep(1); setSignupError(''); }} className="text-xs text-gray-500 hover:text-gray-800 underline">
          メールアドレスを修正する
        </button>
      </div>
    </form>
  );

  const renderStep3 = () => (
    <form onSubmit={handleCompleteSignup} className="space-y-6 animate-fade-in">
      <div className="text-center">
         <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <Check size={32} />
         </div>
         <h3 className="font-bold text-gray-900">メール認証完了！</h3>
         <p className="text-sm text-gray-500">最後にプロフィールを設定しましょう。</p>
      </div>

      <div>
        <label className="block text-sm font-bold text-gray-700 mb-1">ユーザー名 (表示名)</label>
        <input 
          type="text" 
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
          placeholder="例: ガジェット好き太郎"
          autoFocus
        />
      </div>

      {signupError && (
        <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-100">
          {signupError}
        </div>
      )}

      <Button type="submit" size="lg" className="w-full gap-2" disabled={isLoading}>
        {isLoading ? '登録中...' : <><Sparkles size={18} /> アカウント作成を完了</>}
      </Button>
    </form>
  );

  // Forgot Password Form
  const renderForgotPassword = () => (
    <div className="space-y-6 animate-fade-in">
      {forgotSuccess ? (
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Mail size={32} />
          </div>
          <h3 className="font-bold text-gray-900 mb-2">メールを送信しました</h3>
          <p className="text-sm text-gray-500 mb-4">
            アカウントが存在する場合、パスワードリセットのリンクをメールで送信しました。
          </p>
          <p className="text-xs text-gray-400 mb-6">
            メールが届かない場合は、迷惑メールフォルダを確認してください。
          </p>
          <Button onClick={() => { setMode('login'); setForgotSuccess(false); }} className="w-full">
            ログイン画面に戻る
          </Button>
        </div>
      ) : (
        <form onSubmit={handleForgotPassword} className="space-y-5">
          <div className="text-center mb-4">
            <KeyRound size={32} className="mx-auto mb-2 text-blue-600" />
            <h3 className="font-bold text-gray-900">パスワードをお忘れですか？</h3>
            <p className="text-sm text-gray-500">
              登録したメールアドレスを入力してください
            </p>
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">メールアドレス</label>
            <div className="relative">
              <Mail size={18} className="absolute left-3 top-3 text-gray-400" />
              <input 
                type="email" 
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
                placeholder="example@email.com"
                autoFocus
              />
            </div>
          </div>

          {forgotError && (
            <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-100">
              {forgotError}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={!forgotEmail || isLoading}>
            {isLoading ? '送信中...' : 'リセットリンクを送信'}
          </Button>
          
          <button 
            type="button" 
            onClick={() => setMode('login')} 
            className="w-full flex items-center justify-center gap-2 text-sm text-gray-500 hover:text-gray-700"
          >
            <ArrowLeft size={16} /> ログイン画面に戻る
          </button>
        </form>
      )}
    </div>
  );

  // Password Reset Form (when user clicks reset link)
  const renderResetPassword = () => (
    <div className="space-y-6 animate-fade-in">
      {resetSuccess ? (
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check size={32} />
          </div>
          <h3 className="font-bold text-gray-900 mb-2">パスワードをリセットしました</h3>
          <p className="text-sm text-gray-500 mb-6">
            新しいパスワードでログインしてください。
          </p>
          <Button onClick={() => { setMode('login'); setResetSuccess(false); }} className="w-full">
            ログインする
          </Button>
        </div>
      ) : resetError && !resetEmail ? (
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <KeyRound size={32} />
          </div>
          <h3 className="font-bold text-gray-900 mb-2">リンクが無効です</h3>
          <p className="text-sm text-gray-500 mb-6">{resetError}</p>
          <Button onClick={() => setMode('forgot')} className="w-full">
            新しいリセットリンクをリクエスト
          </Button>
        </div>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-5">
          <div className="text-center mb-4">
            <Lock size={32} className="mx-auto mb-2 text-blue-600" />
            <h3 className="font-bold text-gray-900">新しいパスワードを設定</h3>
            {resetEmail && (
              <p className="text-sm text-gray-500">{resetEmail}</p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">新しいパスワード</label>
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-3 text-gray-400" />
              <input 
                type={showNewPassword ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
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
            
            {/* Strength Meter */}
            {newPassword && (
              <div className="mt-2">
                <div className="flex gap-1 h-1.5">
                  {[1, 2, 3, 4].map(i => (
                    <div 
                      key={i} 
                      className={`flex-1 rounded-full transition-colors ${i <= getPasswordStrength(newPassword) ? getStrengthLabel(getPasswordStrength(newPassword)).color : 'bg-gray-100'}`} 
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">パスワード確認</label>
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-3 text-gray-400" />
              <input 
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900"
                placeholder="もう一度入力"
              />
            </div>
            {confirmPassword && newPassword !== confirmPassword && (
              <p className="text-xs text-red-500 mt-1">パスワードが一致しません</p>
            )}
          </div>

          {resetError && (
            <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-100">
              {resetError}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={!newPassword || !confirmPassword || isLoading}>
            {isLoading ? '処理中...' : 'パスワードをリセット'}
          </Button>
        </form>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        {/* Show tabs only for login/signup modes */}
        {(mode === 'login' || mode === 'signup') && (
          <div className="flex border-b border-gray-100 shrink-0">
             <button 
               className={`flex-1 py-4 text-sm font-bold transition-colors ${mode === 'signup' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
               onClick={() => { setMode('signup'); setStep(1); }}
             >
               新規登録
             </button>
             <button 
               className={`flex-1 py-4 text-sm font-bold transition-colors ${mode === 'login' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
               onClick={() => { setMode('login'); setStep(1); }}
             >
               ログイン
             </button>
          </div>
        )}

        <div className="p-6 overflow-y-auto">
           {(mode === 'login' || mode === 'signup') && (
             <div className="text-center mb-6">
                <h2 className="text-xl font-bold text-gray-900 mb-1">RecommendWebへようこそ</h2>
                <p className="text-sm text-gray-500">
                  {mode === 'signup' ? 'あなただけの"おすすめ"を見つけよう' : 'おかえりなさい！'}
                </p>
             </div>
           )}

           {mode === 'forgot' && renderForgotPassword()}
           
           {mode === 'reset' && renderResetPassword()}

           {mode === 'signup' && (
             <>
               {/* Progress Indicator */}
               <div className="flex items-center justify-center gap-2 mb-6">
                  <div className={`h-1.5 w-8 rounded-full ${step >= 1 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
                  <div className={`h-1.5 w-8 rounded-full ${step >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
                  <div className={`h-1.5 w-8 rounded-full ${step >= 3 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
               </div>

               {step === 1 && renderStep1()}
               {step === 2 && renderStep2()}
               {step === 3 && renderStep3()}
             </>
           )}
           
           {mode === 'login' && (
             <div className="space-y-4 animate-fade-in">
                   {/* Login Form */}
               <form onSubmit={handleLoginSubmit} className="space-y-4">
                 <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">メールアドレス</label>
                    <div className="relative">
                      <Mail size={18} className="absolute left-3 top-3 text-gray-400" />
                      <input 
                        type="email" 
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900" 
                        placeholder="example@email.com" 
                        required
                      />
                    </div>
                 </div>
                 <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">パスワード</label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-3 top-3 text-gray-400" />
                      <input 
                        type={showLoginPassword ? "text" : "password"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white text-gray-900" 
                        placeholder="パスワード" 
                        required
                      />
                      <button 
                        type="button" 
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                      >
                        {showLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                 </div>
                 {loginError && (
                   <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg border border-red-100">
                     {loginError}
                   </div>
                 )}
                 <Button type="submit" className="w-full" disabled={isLoading || !loginEmail || !loginPassword}>
                   {isLoading ? '認証中...' : 'ログイン'}
                 </Button>
                 
                 {/* Forgot Password Link */}
                 <button 
                   type="button" 
                   onClick={() => setMode('forgot')} 
                   className="w-full text-center text-sm text-blue-600 hover:text-blue-800 hover:underline"
                 >
                   パスワードをお忘れですか？
                 </button>
               </form>

               {/* Admin/Debug Login Shortcuts - 開発モードのみ表示 */}
               {process.env.NODE_ENV === 'development' && (
                 <div className="pt-4 border-t border-gray-100 mt-4 space-y-2">
                    <p className="text-xs text-orange-500 text-center mb-2">⚠️ 開発モード専用（本番では非表示）</p>
                    <button 
                      onClick={() => handleMockLogin(CURRENT_USER)}
                      className="w-full flex items-center justify-center gap-2 p-3 rounded-lg border-2 border-dashed border-red-300 hover:bg-red-50 text-red-700 text-sm font-bold transition-colors"
                    >
                      <ShieldCheck size={16} /> 管理者としてログイン
                    </button>
                    <button 
                      onClick={() => handleQuickUserLogin()}
                      className="w-full flex items-center justify-center gap-2 p-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-600 text-sm font-medium transition-colors"
                    >
                      <UserIcon size={16} /> テストユーザーとしてログイン
                    </button>
                 </div>
               )}

               {MOCK_USERS.length > 0 && (
                 <div className="space-y-2 pt-2 border-t border-gray-100">
                   <p className="text-xs text-gray-500 font-medium text-center">デモ用アカウントでログイン:</p>
                   {MOCK_USERS.map(u => (
                     <button 
                       key={u.id}
                       onClick={() => handleMockLogin(u)}
                       className="w-full flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all group text-left"
                     >
                       <img src={u.avatar} alt={u.name} className="w-8 h-8 rounded-full bg-white" />
                       <div className="flex-1 min-w-0">
                         <div className="font-bold text-sm text-gray-800 group-hover:text-blue-700 truncate">{u.name}</div>
                         <div className="text-[10px] text-gray-400">{u.title}</div>
                       </div>
                       <ArrowRight size={16} className="text-gray-300 group-hover:text-blue-500" />
                     </button>
                   ))}
                 </div>
               )}
             </div>
           )}
        </div>
        
        <div className="bg-gray-50 p-3 text-center border-t border-gray-100 shrink-0">
           <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-800" aria-label="閉じる">
             閉じる
           </button>
        </div>
      </div>
    </div>
  );
};
