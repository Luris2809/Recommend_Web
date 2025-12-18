import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import bcrypt from 'bcryptjs';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import validator from 'validator';
import jwt from 'jsonwebtoken';
import { sendVerificationEmail, sendPasswordResetEmail, isEmailConfigured } from './emailService.mjs';
import { userDB, verificationDB, resetTokenDB, migrateFromJSON } from './database.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const JWT_EXPIRES_IN = '7d'; // Token expires in 7 days
const JWT_REFRESH_THRESHOLD = 24 * 60 * 60; // Refresh if less than 1 day remaining

// ==================== Security Middleware ====================

// Helmet for security headers
app.use(helmet({
  contentSecurityPolicy: IS_PRODUCTION ? undefined : false, // Disable CSP in dev for hot reload
  crossOriginEmbedderPolicy: false
}));

// Rate limiting - general
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: { success: false, error: 'リクエストが多すぎます。しばらく待ってから再試行してください。' },
  standardHeaders: true,
  legacyHeaders: false
});

// Rate limiting - auth (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 auth attempts per window
  message: { success: false, error: 'ログイン試行回数が多すぎます。15分後に再試行してください。' },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

// Rate limiting - verification code sending
const codeSendLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 code sends per hour per IP
  message: { success: false, error: '確認コードの送信回数制限に達しました。1時間後に再試行してください。' }
});

app.use(generalLimiter);
app.use(express.json({ limit: '100kb' })); // Reduced limit for security
app.use(cors({ 
  origin: IS_PRODUCTION ? process.env.ALLOWED_ORIGINS?.split(',') : true,
  credentials: true
}));

// ========== 画像アップロード用エンドポイント (multer 設定) ==========
const uploadDir = path.join(__dirname, 'uploaded_images');
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext);
    const unique = `${base}-${Date.now()}${ext}`;
    cb(null, unique);
  }
});
const upload = multer({ storage });

app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'ファイルがありません' });
  }
  try {
    const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.get('host') || `localhost:${PORT}`;
    const imageUrl = `${proto}://${host}/uploaded_images/${req.file.filename}`;
    res.json({ success: true, url: imageUrl });
  } catch (err) {
    const imageUrl = `/uploaded_images/${req.file.filename}`;
    res.json({ success: true, url: imageUrl });
  }
});

// 静的ファイルとして画像を配信
app.use('/uploaded_images', express.static(uploadDir));

// Admin authentication configuration
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH;
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);

// ==================== Security Utilities ====================

// Input sanitization
function sanitizeInput(input, maxLength = 255) {
  if (typeof input !== 'string') return '';
  return validator.escape(input.trim().slice(0, maxLength));
}

// Email validation
function isValidEmail(email) {
  return validator.isEmail(email) && email.length <= 254;
}

// Password validation (server-side)
function validatePassword(password) {
  const errors = [];
  if (password.length < 8) errors.push('8文字以上');
  if (password.length > 128) errors.push('128文字以下');
  if (!/[A-Z]/.test(password)) errors.push('大文字を含む');
  if (!/[a-z]/.test(password)) errors.push('小文字を含む');
  if (!/[0-9]/.test(password)) errors.push('数字を含む');
  return errors;
}

// Username validation
function validateUsername(username) {
  if (username.length < 1 || username.length > 50) return false;
  // Allow letters, numbers, Japanese characters, spaces, underscores
  return /^[\p{L}\p{N}\s_-]+$/u.test(username);
}

// Secure random token generation
function generateSecureToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

// ==================== JWT Functions ====================

// Generate JWT token
function generateToken(user) {
  const payload = {
    id: user.id,
    email: user.email,
    username: user.username,
    isAdmin: user.isAdmin || false,
    role: user.role || 'user'
  };
  
  return jwt.sign(payload, JWT_SECRET, { 
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'recommendweb',
    audience: 'recommendweb-users'
  });
}

// Verify JWT token
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET, {
      issuer: 'recommendweb',
      audience: 'recommendweb-users'
    });
  } catch (err) {
    return null;
  }
}

// Auth middleware
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: '認証が必要です' });
  }
  
  const token = authHeader.substring(7);
  const decoded = verifyToken(token);
  
  if (!decoded) {
    return res.status(401).json({ success: false, error: 'セッションが無効または期限切れです' });
  }
  
  req.user = decoded;
  next();
}

// Optional auth middleware (doesn't fail if no token)
function optionalAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    if (decoded) {
      req.user = decoded;
    }
  }
  
  next();
}

// ==================== User Storage - SQLite ====================
// Migrate from JSON on first run
const USERS_JSON_PATH = path.join(__dirname, 'users.json');
migrateFromJSON(USERS_JSON_PATH);

// ==================== Verification Code Storage (Now in SQLite) ====================
const MAX_CODE_ATTEMPTS = 5;

// ==================== Password Reset Token Storage (Now in SQLite) ====================
const PASSWORD_RESET_EXPIRY = 60 * 60 * 1000; // 1 hour

// Generate 6-digit code with cryptographic randomness
function generateVerificationCode() {
  const buffer = crypto.randomBytes(4);
  const num = buffer.readUInt32BE(0) % 900000 + 100000;
  return num.toString();
}

// Generate secure reset token
function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Cleanup is now handled by database.mjs automatically

// ==================== Login Attempt Tracking ====================
const loginAttempts = new Map();
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_LOCKOUT_TIME = 15 * 60 * 1000; // 15 minutes

function checkLoginAttempts(email) {
  const attempts = loginAttempts.get(email);
  if (!attempts) return { allowed: true };
  
  if (attempts.count >= MAX_LOGIN_ATTEMPTS) {
    const remaining = attempts.lockedUntil - Date.now();
    if (remaining > 0) {
      return { 
        allowed: false, 
        message: `アカウントがロックされています。${Math.ceil(remaining / 60000)}分後に再試行してください。` 
      };
    }
    // Reset after lockout
    loginAttempts.delete(email);
  }
  return { allowed: true };
}

function recordLoginAttempt(email, success) {
  if (success) {
    loginAttempts.delete(email);
    return;
  }
  
  const attempts = loginAttempts.get(email) || { count: 0 };
  attempts.count++;
  if (attempts.count >= MAX_LOGIN_ATTEMPTS) {
    attempts.lockedUntil = Date.now() + LOGIN_LOCKOUT_TIME;
  }
  loginAttempts.set(email, attempts);
}

const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
let ai = null;
if (!apiKey) {
  console.warn('[server] GEMINI_API_KEY is not set. /api/analyze will return 503.');
} else {
  ai = new GoogleGenAI({ apiKey });
}

// ==================== Authentication API ====================
app.post('/api/auth/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'メールアドレスとパスワードを入力してください' });
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: 'メールアドレスの形式が正しくありません' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    
    // Check login attempts (account lockout)
    const attemptCheck = checkLoginAttempts(normalizedEmail);
    if (!attemptCheck.allowed) {
      return res.status(429).json({ success: false, error: attemptCheck.message });
    }

    const isAdminEmail = ADMIN_EMAILS.includes(normalizedEmail);

    // For admin emails, verify password against hash
    if (isAdminEmail) {
      if (!ADMIN_PASSWORD_HASH) {
        console.error('[auth] ADMIN_PASSWORD_HASH not configured');
        return res.status(500).json({ success: false, error: 'サーバー設定エラー' });
      }

      const isValidPassword = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);
      
      if (!isValidPassword) {
        recordLoginAttempt(normalizedEmail, false);
        // Generic error message to prevent email enumeration
        return res.status(401).json({ success: false, error: 'メールアドレスまたはパスワードが正しくありません' });
      }

      recordLoginAttempt(normalizedEmail, true);
      
      // Admin login successful - generate token
      const adminUser = {
        id: 'admin-' + normalizedEmail.replace(/[^a-z0-9]/g, ''),
        email: normalizedEmail,
        username: normalizedEmail.split('@')[0],
        isAdmin: true,
        role: 'admin'
      };
      
      const token = generateToken(adminUser);
      
      return res.json({
        success: true,
        token,
        user: adminUser
      });
    }

    // For non-admin users, check if registered
    const existingUser = userDB.findByEmail(normalizedEmail);
    
    if (!existingUser) {
      recordLoginAttempt(normalizedEmail, false);
      // Generic error to prevent email enumeration
      return res.status(401).json({ success: false, error: 'メールアドレスまたはパスワードが正しくありません' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, existingUser.passwordHash);
    if (!isValidPassword) {
      recordLoginAttempt(normalizedEmail, false);
      return res.status(401).json({ success: false, error: 'メールアドレスまたはパスワードが正しくありません' });
    }

    recordLoginAttempt(normalizedEmail, true);
    
    // Update last login time
    userDB.update(normalizedEmail, { lastLoginAt: new Date().toISOString() });

    const userPayload = {
      id: existingUser.id,
      email: normalizedEmail,
      username: existingUser.username,
      isAdmin: false,
      role: 'user',
      createdAt: existingUser.createdAt
    };
    
    const token = generateToken(userPayload);

    return res.json({
      success: true,
      token,
      user: userPayload
    });

  } catch (err) {
    console.error('[auth] login error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Verify token and return user info (for session restoration)
app.get('/api/auth/me', authMiddleware, (req, res) => {
  // Token is already verified by middleware, user info is in req.user
  const user = req.user;
  
  // Check if token should be refreshed (less than 1 day remaining)
  const tokenExp = user.exp;
  const now = Math.floor(Date.now() / 1000);
  const shouldRefresh = tokenExp - now < JWT_REFRESH_THRESHOLD;
  
  const response = {
    success: true,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      isAdmin: user.isAdmin,
      role: user.role
    }
  };
  
  // Include new token if refresh is needed
  if (shouldRefresh) {
    response.token = generateToken(user);
    response.refreshed = true;
  }
  
  return res.json(response);
});

// Logout (optional - mainly for audit logging)
app.post('/api/auth/logout', optionalAuthMiddleware, (req, res) => {
  // With JWT, logout is handled client-side by removing the token
  // This endpoint can be used for audit logging
  if (req.user) {
    console.log(`[auth] User logged out: ${req.user.email}`);
  }
  return res.json({ success: true, message: 'ログアウトしました' });
});

// Check if email is an admin email (for UI hints)
app.get('/api/auth/check-admin', (req, res) => {
  const email = (req.query.email || '').toLowerCase().trim();
  const isAdmin = ADMIN_EMAILS.includes(email);
  return res.json({ isAdmin });
});

// ==================== Registration API ====================

// Step 1: Send verification code
app.post('/api/auth/send-code', codeSendLimiter, async (req, res) => {
  try {
    const { email, password } = req.body || {};
    
    if (!email) {
      return res.status(400).json({ success: false, error: 'メールアドレスが必要です' });
    }

    // Validate email format
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: 'メールアドレスの形式が正しくありません' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check if admin email (cannot register)
    if (ADMIN_EMAILS.includes(normalizedEmail)) {
      return res.status(400).json({ success: false, error: 'このメールアドレスは使用できません' });
    }

    // Check if email already registered
    if (userDB.emailExists(normalizedEmail)) {
      return res.status(400).json({ success: false, error: 'このメールアドレスは既に登録されています' });
    }

    // Validate password if provided (for storing temporarily)
    if (password) {
      const passwordErrors = validatePassword(password);
      if (passwordErrors.length > 0) {
        return res.status(400).json({ 
          success: false, 
          error: `パスワード要件: ${passwordErrors.join(', ')}` 
        });
      }
    }

    // Generate verification code
    const code = generateVerificationCode();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Hash password temporarily (will be used in registration)
    const tempPasswordHash = password ? await bcrypt.hash(password, 12) : null;

    // Store verification code in SQLite
    verificationDB.create(normalizedEmail, code, 'email_verify', tempPasswordHash);

    // Send verification email
    const emailResult = await sendVerificationEmail(normalizedEmail, code);
    
    // In development, allow registration even if email fails (for testing other addresses)
    const emailFailed = !emailResult.success && !emailResult.simulated;
    
    if (emailFailed && IS_PRODUCTION) {
      console.error(`[auth] Failed to send email to ${normalizedEmail}:`, emailResult.error);
      return res.status(500).json({ success: false, error: 'メールの送信に失敗しました。しばらく後に再試行してください。' });
    }

    // Log for debugging (remove in production)
    if (emailResult.simulated || emailFailed) {
      console.log(`[auth] Verification code for ${normalizedEmail}: ${code}`);
    }

    const response = { 
      success: true, 
      message: emailFailed 
        ? '確認コードを送信しました（開発モード：メール送信失敗のためコードを表示）'
        : '確認コードを送信しました'
    };

    // Include demo code in development when email is not configured OR email sending failed
    if (!IS_PRODUCTION && (!isEmailConfigured() || emailFailed)) {
      response.demoCode = code;
      if (emailFailed) {
        response.warning = 'Resendのテストモードでは、認証済みアカウントのメール宛のみ送信可能です。';
      }
    }

    return res.json(response);

  } catch (err) {
    console.error('[auth] send-code error:', err);
    return res.status(500).json({ success: false, error: 'サーバーエラーが発生しました' });
  }
});

// Step 2: Verify code
app.post('/api/auth/verify-code', authLimiter, async (req, res) => {
  try {
    const { email, code } = req.body || {};
    
    if (!email || !code) {
      return res.status(400).json({ success: false, error: 'メールアドレスと確認コードが必要です' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: 'メールアドレスの形式が正しくありません' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const storedData = verificationDB.find(normalizedEmail, 'email_verify');

    if (!storedData) {
      return res.status(400).json({ success: false, error: '確認コードが見つかりません。再度送信してください。' });
    }

    // Check expiry (already handled by SQL query, but double-check)
    if (new Date(storedData.expires_at) < new Date()) {
      verificationDB.delete(normalizedEmail, 'email_verify');
      return res.status(400).json({ success: false, error: '確認コードの有効期限が切れました。再度送信してください。' });
    }

    // Check attempt limit
    if (storedData.attempts >= MAX_CODE_ATTEMPTS) {
      verificationDB.delete(normalizedEmail, 'email_verify');
      return res.status(400).json({ success: false, error: '試行回数の上限に達しました。再度コードを送信してください。' });
    }

    // Timing-safe comparison to prevent timing attacks
    const codeBuffer = Buffer.from(code.padEnd(6, '0'));
    const storedBuffer = Buffer.from(storedData.code.padEnd(6, '0'));
    
    if (!crypto.timingSafeEqual(codeBuffer, storedBuffer)) {
      verificationDB.incrementAttempts(normalizedEmail, 'email_verify');
      const remaining = MAX_CODE_ATTEMPTS - (storedData.attempts + 1);
      return res.status(400).json({ 
        success: false, 
        error: `確認コードが正しくありません（残り${remaining}回）` 
      });
    }

    // Mark as verified
    verificationDB.markVerified(normalizedEmail, 'email_verify');

    return res.json({ success: true, message: 'メール認証が完了しました' });

  } catch (err) {
    console.error('[auth] verify-code error:', err);
    return res.status(500).json({ success: false, error: 'サーバーエラーが発生しました' });
  }
});

// Step 3: Complete registration
app.post('/api/auth/register', authLimiter, async (req, res) => {
  try {
    const { email, password, username } = req.body || {};
    
    if (!email || !password || !username) {
      return res.status(400).json({ success: false, error: '全ての項目を入力してください' });
    }

    // Validate email
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, error: 'メールアドレスの形式が正しくありません' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Validate password
    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `パスワード要件: ${passwordErrors.join(', ')}` 
      });
    }

    // Validate username
    const sanitizedUsername = sanitizeInput(username, 50);
    if (!validateUsername(sanitizedUsername)) {
      return res.status(400).json({ success: false, error: 'ユーザー名に使用できない文字が含まれています' });
    }

    // Check verification status
    const storedData = verificationDB.find(normalizedEmail, 'email_verify');
    if (!storedData || !storedData.verified) {
      return res.status(400).json({ success: false, error: 'メール認証が完了していません' });
    }

    // Double-check registration (race condition protection)
    if (userDB.emailExists(normalizedEmail)) {
      verificationDB.delete(normalizedEmail, 'email_verify');
      return res.status(400).json({ success: false, error: 'このメールアドレスは既に登録されています' });
    }

    // Hash password with higher cost factor for production
    const passwordHash = await bcrypt.hash(password, IS_PRODUCTION ? 12 : 10);

    // Create user with secure ID
    const newUser = {
      id: 'user-' + generateSecureToken(16),
      email: normalizedEmail,
      username: sanitizedUsername,
      passwordHash,
      createdAt: new Date().toISOString(),
      isEmailVerified: true
    };

    // Save user to SQLite
    userDB.create(newUser);

    // Clean up verification code
    verificationDB.delete(normalizedEmail, 'email_verify');

    console.log(`[auth] New user registered: ${normalizedEmail}`);

    const userPayload = {
      id: newUser.id,
      email: newUser.email,
      username: newUser.username,
      isAdmin: false,
      role: 'user',
      createdAt: newUser.createdAt
    };
    
    // Generate token for auto-login after registration
    const token = generateToken(userPayload);

    return res.json({
      success: true,
      token,
      user: userPayload
    });

  } catch (err) {
    console.error('[auth] register error:', err);
    return res.status(500).json({ success: false, error: 'サーバーエラーが発生しました' });
  }
});

// Check if email exists (rate limited to prevent enumeration)
app.get('/api/auth/check-email', authLimiter, (req, res) => {
  const email = (req.query.email || '').toLowerCase().trim();
  
  if (!isValidEmail(email)) {
    return res.status(400).json({ valid: false });
  }
  
  // Only return if it's an admin email (for UI to show password field)
  // Don't reveal if regular user exists (security)
  const isAdmin = ADMIN_EMAILS.includes(email);
  return res.json({ isAdmin });
});

// ==================== Password Reset Endpoints ====================

// Request password reset
app.post('/api/auth/forgot-password', codeSendLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ 
        success: false, 
        error: '有効なメールアドレスを入力してください' 
      });
    }
    
    const normalizedEmail = email.toLowerCase().trim();
    
    // Always return success to prevent email enumeration
    // But only send email if user exists
    const user = userDB.findByEmail(normalizedEmail);
    
    if (user) {
      // Generate reset token
      const token = generateResetToken();
      
      // Store token in SQLite
      resetTokenDB.create(token, normalizedEmail);
      
      // Create reset link
      const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
      const resetLink = `${baseUrl}?reset=${token}`;
      
      // Send email
      const emailResult = await sendPasswordResetEmail(normalizedEmail, resetLink);
      
      if (!emailResult.success) {
        console.error('[auth] Failed to send reset email:', emailResult.error);
      } else {
        console.log(`[auth] Password reset email sent to ${normalizedEmail}`);
      }
    }
    
    // Always return success (security: don't reveal if email exists)
    return res.json({
      success: true,
      message: 'アカウントが存在する場合、パスワードリセットのメールを送信しました'
    });
    
  } catch (err) {
    console.error('[auth] forgot-password error:', err);
    return res.status(500).json({ success: false, error: 'サーバーエラーが発生しました' });
  }
});

// Verify reset token (check if valid before showing reset form)
app.post('/api/auth/verify-reset-token', (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({ valid: false });
  }
  
  const resetData = resetTokenDB.find(token);
  
  if (!resetData) {
    return res.json({ valid: false });
  }
  
  return res.json({ valid: true, email: resetData.email });
});

// Reset password with token
app.post('/api/auth/reset-password', authLimiter, async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    
    if (!token || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        error: 'トークンと新しいパスワードが必要です' 
      });
    }
    
    // Validate password
    const passwordErrors = validatePassword(newPassword);
    if (passwordErrors.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `パスワード要件: ${passwordErrors.join(', ')}` 
      });
    }
    
    // Verify token
    const resetData = resetTokenDB.find(token);
    
    if (!resetData) {
      return res.status(400).json({ 
        success: false, 
        error: 'リセットリンクが無効または期限切れです' 
      });
    }
    
    const normalizedEmail = resetData.email;
    const user = userDB.findByEmail(normalizedEmail);
    
    if (!user) {
      resetTokenDB.delete(token);
      return res.status(400).json({ 
        success: false, 
        error: 'ユーザーが見つかりません' 
      });
    }
    
    // Hash new password
    const saltRounds = IS_PRODUCTION ? 12 : 10;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);
    
    // Update user password
    userDB.update(normalizedEmail, { passwordHash: newPasswordHash });
    
    // Delete used token
    resetTokenDB.markUsed(token);
    
    console.log(`[auth] Password reset successful for ${normalizedEmail}`);
    
    return res.json({
      success: true,
      message: 'パスワードがリセットされました。新しいパスワードでログインしてください。'
    });
    
  } catch (err) {
    console.error('[auth] reset-password error:', err);
    return res.status(500).json({ success: false, error: 'サーバーエラーが発生しました' });
  }
});

// ==================== Profile Management ====================

// Get current user profile
app.get('/api/auth/profile', authMiddleware, (req, res) => {
  try {
    const user = userDB.findByEmail(req.user.email);
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'ユーザーが見つかりません' });
    }
    
    return res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        avatar: user.avatar || null,
        bio: user.bio || '',
        createdAt: user.createdAt
      }
    });
  } catch (err) {
    console.error('[profile] get error:', err);
    return res.status(500).json({ success: false, error: 'サーバーエラーが発生しました' });
  }
});

// Update user profile
app.put('/api/auth/profile', authMiddleware, async (req, res) => {
  try {
    const { username, avatar, bio } = req.body;
    const userEmail = req.user.email;
    
    const user = userDB.findByEmail(userEmail);
    if (!user) {
      return res.status(404).json({ success: false, error: 'ユーザーが見つかりません' });
    }
    
    const updates = {};
    
    // Validate username if provided
    if (username !== undefined) {
      if (!validateUsername(username)) {
        return res.status(400).json({ 
          success: false, 
          error: 'ユーザー名は1〜50文字で入力してください' 
        });
      }
      updates.username = sanitizeInput(username, 50);
    }
    
    // Validate avatar URL if provided
    if (avatar !== undefined) {
      if (avatar && avatar.length > 500) {
        return res.status(400).json({ 
          success: false, 
          error: 'アバターURLが長すぎます' 
        });
      }
      // Allow null to clear avatar
      updates.avatar = avatar ? sanitizeInput(avatar, 500) : null;
    }
    
    // Validate bio if provided
    if (bio !== undefined) {
      if (bio && bio.length > 200) {
        return res.status(400).json({ 
          success: false, 
          error: '自己紹介は200文字以内で入力してください' 
        });
      }
      updates.bio = sanitizeInput(bio, 200);
    }
    
    userDB.update(userEmail, updates);
    
    // Fetch updated user
    const updatedUser = userDB.findByEmail(userEmail);
    
    console.log(`[profile] Updated for ${userEmail}`);
    
    // Generate new token with updated info
    const userPayload = {
      id: updatedUser.id,
      email: updatedUser.email,
      username: updatedUser.username,
      isAdmin: req.user.isAdmin,
      role: req.user.role
    };
    const newToken = generateToken(userPayload);
    
    return res.json({
      success: true,
      token: newToken,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        username: updatedUser.username,
        avatar: updatedUser.avatar || null,
        bio: updatedUser.bio || '',
        updatedAt: updatedUser.updatedAt
      }
    });
    
  } catch (err) {
    console.error('[profile] update error:', err);
    return res.status(500).json({ success: false, error: 'サーバーエラーが発生しました' });
  }
});

// Change password (while logged in)
app.post('/api/auth/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userEmail = req.user.email;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        error: '現在のパスワードと新しいパスワードを入力してください' 
      });
    }
    
    const user = userDB.findByEmail(userEmail);
    if (!user) {
      return res.status(404).json({ success: false, error: 'ユーザーが見つかりません' });
    }
    
    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValidPassword) {
      return res.status(400).json({ 
        success: false, 
        error: '現在のパスワードが正しくありません' 
      });
    }
    
    // Validate new password
    const passwordErrors = validatePassword(newPassword);
    if (passwordErrors.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `パスワード要件: ${passwordErrors.join(', ')}` 
      });
    }
    
    // Hash and save new password
    const saltRounds = IS_PRODUCTION ? 12 : 10;
    const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);
    userDB.update(userEmail, { passwordHash: newPasswordHash });
    
    console.log(`[profile] Password changed for ${userEmail}`);
    
    return res.json({
      success: true,
      message: 'パスワードが変更されました'
    });
    
  } catch (err) {
    console.error('[profile] change-password error:', err);
    return res.status(500).json({ success: false, error: 'サーバーエラーが発生しました' });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    if (!ai) {
      return res.status(503).json({ 
        error: 'Gemini service unavailable',
        userMessage: 'AI補完機能は現在利用できません。手動で入力してください。'
      });
    }

    const { inputName, inputDesc, knownCategories = [] } = req.body || {};
    if (!inputName || !inputDesc) {
      return res.status(400).json({ error: 'inputName and inputDesc are required' });
    }

    const model = 'gemini-1.5-flash';
    const categoryListString = Array.isArray(knownCategories) && knownCategories.length > 0
      ? knownCategories.join(', ')
      : 'None provided';

    const prompt = `
      You are a specialized content curator. Your task is to identify and categorize a recommendation based on user input. The input could be a physical product (gadget), but also a piece of music, a book, a concept, a service, a place, or a person.

      User Input:
      Name: "${inputName}"
      Description: "${inputDesc}"

      Context:
      Existing Theme Categories: [${categoryListString}]

      Instructions:
      1. **SEARCH**: Use Google Search to verify the existence and details of the recommendation target.
      2. **CLASSIFY**: Determine the 'recType' from the following options:
         - 'gadget': Physical electronics, tools, furniture.
         - 'music': Song, album, artist.
         - 'game': Video game, board game.
         - 'service': App, subscription, web service.
         - 'place': Restaurant, park, tourist spot.
         - 'concept': Book, philosophy, method, knowledge.
         - 'person': Creator, influencer, historical figure.
         - 'other': Anything else.
      3. **IDENTIFY**:
         - officialName: The correct official title.
         - maker: Manufacturer (for gadgets), Artist (for music), Author (for books), Developer (for games/services).
         - price: Estimated market price in Japanese Yen (JPY). Only if applicable (gadgets, books, games, services).
         - releaseDate: The release date or launch date in 'YYYY-MM-DD' format.
      4. **CATEGORIZE**:
         - Select an appropriate "Theme" (Category). If an existing one fits, use it. If not, propose a short, standard Japanese theme name (e.g., '仕事効率化', '癒し', '自己啓発', 'エンタメ').
      5. **CONFIDENCE**: Assign a score (0-100) based on how well the search matched the input.

      OUTPUT FORMAT:
      Return **ONLY** a valid JSON object.
      JSON Schema:
      {
        "officialName": "string",
        "recType": "string",
        "maker": "string",
        "category": "string",
        "tags": ["string", "string"],
        "summary": "string",
        "isSpecificModel": boolean,
        "confidenceScore": number,
        "feedbackMessage": "string",
        "price": number,
        "releaseDate": "string"
      }
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { tools: [{ googleSearch: {} }] }
    });

    const text = response.text;
    if (!text) return res.json(null);
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1) return res.json(null);
    const cleanJson = text.substring(firstBrace, lastBrace + 1);

    let result;
    try {
      result = JSON.parse(cleanJson);
    } catch {
      return res.json(null);
    }

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks && chunks.length > 0) {
      const webChunk = chunks.find((c) => c.web?.uri);
      if (webChunk) result.sourceUrl = webChunk.web.uri;
    }

    return res.json(result);
  } catch (err) {
    console.error('[server] /api/analyze error:', err);
    
    // Check if it's a quota error
    if (err.status === 429 || (err.message && err.message.includes('quota'))) {
      return res.status(429).json({ 
        error: 'Quota exceeded',
        userMessage: '⚠️ Gemini APIの無料枠を使い切りました。\n\n新しいAPIキーを取得するか、手動で入力してください。\n\nAPIキー取得先: https://aistudio.google.com/apikey'
      });
    }
    
    return res.status(500).json({ 
      error: 'Internal Server Error',
      userMessage: 'AI補完中にエラーが発生しました。手動で入力してください。'
    });
  }
});

// Serve built files in production
if (process.env.NODE_ENV === 'production') {
  const distDir = path.resolve(__dirname, '../dist');
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});
