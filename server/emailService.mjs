// Email Service - Send verification codes via Resend
import { Resend } from 'resend';

const APP_NAME = 'RecommendWeb';

let resend = null;
let initialized = false;

/**
 * Initialize Resend client (called lazily on first use)
 */
function initResend() {
  if (initialized) return;
  initialized = true;
  
  const RESEND_API_KEY = process.env.RESEND_API_KEY;
  if (RESEND_API_KEY) {
    resend = new Resend(RESEND_API_KEY);
    console.log('[email] Resend configured successfully');
  } else {
    console.warn('[email] RESEND_API_KEY not set. Email sending will be simulated.');
  }
}

function getEmailFrom() {
  return process.env.EMAIL_FROM || 'RecommendWeb <noreply@recommendweb.local>';
}

/**
 * Send verification code email
 * @param {string} to - Recipient email address
 * @param {string} code - 6-digit verification code
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
export async function sendVerificationEmail(to, code) {
  // Initialize on first use (after dotenv has loaded)
  initResend();
  
  // If Resend is not configured, simulate sending
  if (!resend) {
    console.log(`[email] SIMULATED: Verification code ${code} would be sent to ${to}`);
    return { success: true, simulated: true };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: getEmailFrom(),
      to: [to],
      subject: `【${APP_NAME}】メール認証コード`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px;">
          <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0; font-size: 24px;">🎉 ${APP_NAME}</h1>
            </div>
            
            <h2 style="color: #1f2937; margin: 0 0 16px; font-size: 20px;">メール認証コード</h2>
            
            <p style="color: #6b7280; margin: 0 0 24px; line-height: 1.6;">
              アカウント登録を完了するために、以下の確認コードを入力してください。
            </p>
            
            <div style="background: linear-gradient(135deg, #2563eb 0%, #3b82f6 100%); border-radius: 8px; padding: 24px; text-align: center; margin-bottom: 24px;">
              <span style="font-family: monospace; font-size: 36px; font-weight: bold; color: white; letter-spacing: 8px;">
                ${code}
              </span>
            </div>
            
            <p style="color: #9ca3af; font-size: 14px; margin: 0 0 16px;">
              ⏰ このコードは <strong>10分間</strong> 有効です。
            </p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">
            
            <p style="color: #9ca3af; font-size: 12px; margin: 0; text-align: center;">
              このメールに心当たりがない場合は、無視してください。<br>
              © ${new Date().getFullYear()} ${APP_NAME}
            </p>
          </div>
        </body>
        </html>
      `,
      text: `【${APP_NAME}】メール認証コード\n\n確認コード: ${code}\n\nこのコードは10分間有効です。\n\nこのメールに心当たりがない場合は、無視してください。`
    });

    if (error) {
      console.error('[email] Send failed:', error);
      return { success: false, error: error.message };
    }

    console.log(`[email] Verification code sent to ${to}, messageId: ${data.id}`);
    return { success: true, messageId: data.id };

  } catch (err) {
    console.error('[email] Send error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Send password reset email
 * @param {string} to - Recipient email address
 * @param {string} resetLink - Password reset link
 * @returns {Promise<{success: boolean, messageId?: string, error?: string}>}
 */
export async function sendPasswordResetEmail(to, resetLink) {
  // Initialize on first use (after dotenv has loaded)
  initResend();
  
  if (!resend) {
    console.log(`[email] SIMULATED: Password reset link would be sent to ${to}`);
    return { success: true, simulated: true };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: getEmailFrom(),
      to: [to],
      subject: `【${APP_NAME}】パスワードリセット`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f5f5f5; margin: 0; padding: 20px;">
          <div style="max-width: 480px; margin: 0 auto; background: white; border-radius: 12px; padding: 40px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #2563eb; margin: 0; font-size: 24px;">🔐 ${APP_NAME}</h1>
            </div>
            
            <h2 style="color: #1f2937; margin: 0 0 16px; font-size: 20px;">パスワードリセット</h2>
            
            <p style="color: #6b7280; margin: 0 0 24px; line-height: 1.6;">
              パスワードリセットのリクエストを受け付けました。<br>
              以下のボタンをクリックして、新しいパスワードを設定してください。
            </p>
            
            <div style="text-align: center; margin-bottom: 24px;">
              <a href="${resetLink}" style="display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #3b82f6 100%); color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                パスワードをリセット
              </a>
            </div>
            
            <p style="color: #9ca3af; font-size: 14px; margin: 0 0 16px;">
              ⏰ このリンクは <strong>1時間</strong> 有効です。
            </p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">
            
            <p style="color: #9ca3af; font-size: 12px; margin: 0; text-align: center;">
              このメールに心当たりがない場合は、無視してください。<br>
              © ${new Date().getFullYear()} ${APP_NAME}
            </p>
          </div>
        </body>
        </html>
      `,
      text: `【${APP_NAME}】パスワードリセット\n\nパスワードをリセットするには、以下のリンクをクリックしてください:\n${resetLink}\n\nこのリンクは1時間有効です。\n\nこのメールに心当たりがない場合は、無視してください。`
    });

    if (error) {
      console.error('[email] Send failed:', error);
      return { success: false, error: error.message };
    }

    console.log(`[email] Password reset email sent to ${to}, messageId: ${data.id}`);
    return { success: true, messageId: data.id };

  } catch (err) {
    console.error('[email] Send error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Check if email service is configured
 * @returns {boolean}
 */
export function isEmailConfigured() {
  initResend();
  return !!resend;
}
