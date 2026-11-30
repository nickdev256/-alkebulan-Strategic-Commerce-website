
import crypto from 'node:crypto';

import { supabase } from '../config/supabase.js';
import {
  sendAdminLoginOtpEmail,
} from '../services/emailService.js';

const OTP_SECRET = process.env.ADMIN_OTP_SECRET;
const OTP_LIFETIME_MS = 5 * 60 * 1000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

if (!OTP_SECRET || OTP_SECRET.length < 32) {
  throw new Error(
    'ADMIN_OTP_SECRET must contain at least 32 characters.'
  );
}

// ==========================================
// GET AND VALIDATE SUPABASE SESSION ID
// ==========================================

function getSessionId(token) {
  try {
    const parts = token.split('.');

    if (parts.length !== 3) {
      throw new Error('INVALID_SESSION');
    }

    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8')
    );

    const sessionId = payload.session_id;

    if (
      typeof sessionId !== 'string' ||
      !UUID_PATTERN.test(sessionId)
    ) {
      throw new Error('INVALID_SESSION');
    }

    return sessionId;
  } catch {
    throw new Error('INVALID_SESSION');
  }
}

// ==========================================
// HASH OTP
// ==========================================

function hashOtp(userId, sessionId, otp) {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${userId}:${sessionId}:${otp}`)
    .digest('hex');
}

// ==========================================
// AUTHENTICATE APPROVED ADMINISTRATOR
// ==========================================

async function authenticateApprovedAdmin(req) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    throw new Error('AUTH_REQUIRED');
  }

  const token = header.slice(7).trim();

  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  // Supabase verifies the access token.
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    throw new Error('INVALID_SESSION');
  }

  const user = data.user;
  const sessionId = getSessionId(token);

  const { data: admin, error: adminError } = await supabase
    .from('admin_users')
    .select('id, email, role, status')
    .eq('id', user.id)
    .maybeSingle();

  if (adminError) {
    console.error('Admin lookup failed:', adminError);
    throw new Error('ADMIN_LOOKUP_FAILED');
  }

  if (!admin || admin.status !== 'approved') {
    throw new Error('ADMIN_NOT_APPROVED');
  }

  if (
    !user.email ||
    !admin.email ||
    user.email.trim().toLowerCase() !==
      admin.email.trim().toLowerCase()
  ) {
    throw new Error('ADMIN_NOT_APPROVED');
  }

  if (!['owner', 'admin', 'editor'].includes(admin.role)) {
    throw new Error('ADMIN_NOT_APPROVED');
  }

  return {
    user,
    admin,
    sessionId,
  };
}

// ==========================================
// MAP AUTHENTICATION ERRORS
// ==========================================

function getAuthenticationErrorResponse(error) {
  switch (error.message) {
    case 'AUTH_REQUIRED':
    case 'INVALID_SESSION':
      return {
        status: 401,
        message: 'Your login session is invalid or has expired. Please sign in again.',
      };

    case 'ADMIN_NOT_APPROVED':
      return {
        status: 403,
        message: 'Your administrator account is not approved.',
      };

    case 'ADMIN_LOOKUP_FAILED':
      return {
        status: 500,
        message: 'Could not verify administrator access.',
      };

    default:
      return {
        status: 500,
        message: 'An authentication error occurred.',
      };
  }
}

// ==========================================
// REQUEST ADMIN OTP
// ==========================================

export async function requestAdminOtp(req, res) {
  let challengeId = null;

  try {
    const { user, sessionId } =
      await authenticateApprovedAdmin(req);

    // Do not issue a new OTP after this session
    // has already completed verification.
    const { data: existingVerified, error: verifiedError } =
      await supabase
        .from('admin_login_otp')
        .select('id')
        .eq('user_id', user.id)
        .eq('session_id', sessionId)
        .not('verified_at', 'is', null)
        .maybeSingle();

    if (verifiedError) {
      throw verifiedError;
    }

    if (existingVerified) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_VERIFIED',
        message: 'This login session has already been verified.',
      });
    }

    // Generate a cryptographically secure six-digit code.
    const otp = crypto.randomInt(100000, 1000000).toString();

    const expiresAt = new Date(
      Date.now() + OTP_LIFETIME_MS
    ).toISOString();

    const otpHash = hashOtp(
      user.id,
      sessionId,
      otp
    );

    // Replace the previous unverified challenge for this session.
    // Requires the unique index from the SQL migration.
    const { data: challenge, error: upsertError } =
      await supabase
        .from('admin_login_otp')
        .upsert(
          {
            user_id: user.id,
            session_id: sessionId,
            otp_hash: otpHash,
            expires_at: expiresAt,
            attempts: 0,
            verified_at: null,
          },
          {
            onConflict: 'user_id,session_id',
          }
        )
        .select('id')
        .single();

    if (upsertError) {
      throw upsertError;
    }

    challengeId = challenge.id;

    // Send the OTP to the registered administrator email.
    try {
      await sendAdminLoginOtpEmail(user.email, otp);
    } catch (emailError) {
      // Invalidate the challenge if delivery fails.
      const { error: cleanupError } = await supabase
        .from('admin_login_otp')
        .delete()
        .eq('id', challengeId);

      if (cleanupError) {
        console.error(
          'Failed to remove undelivered OTP:',
          cleanupError
        );
      }

      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: 'A verification code has been sent to your email.',
      expiresIn: 300,
    });

  } catch (error) {
    console.error('OTP request failed:', error);

    const response = getAuthenticationErrorResponse(error);

    // Database and email failures should not be disguised
    // as authentication failures.
    if (
      ![
        'AUTH_REQUIRED',
        'INVALID_SESSION',
        'ADMIN_NOT_APPROVED',
        'ADMIN_LOOKUP_FAILED',
      ].includes(error.message)
    ) {
      return res.status(500).json({
        success: false,
        message: 'Unable to send your verification code. Please try again later.',
      });
    }

    return res.status(response.status).json({
      success: false,
      message: response.message,
    });
  }
}

// ==========================================
// VERIFY ADMIN OTP
// ==========================================

export async function verifyAdminOtp(req, res) {
  try {
    const { user, sessionId } =
      await authenticateApprovedAdmin(req);

    const otp = String(req.body?.otp || '').trim();

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Enter the six-digit verification code.',
      });
    }

    // Calculate the submitted HMAC.
    // The database function locks the challenge row and
    // atomically checks attempts, expiry and verification.
    const suppliedHash = hashOtp(
      user.id,
      sessionId,
      otp
    );

    const { data: verificationResult, error } =
      await supabase.rpc('verify_admin_login_otp', {
        p_user_id: user.id,
        p_session_id: sessionId,
        p_supplied_hash: suppliedHash,
      });

    if (error) {
      console.error('OTP database verification failed:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to verify your code. Please try again.',
      });
    }

    switch (verificationResult) {
      case 'verified':
        return res.status(200).json({
          success: true,
          message: 'Administrator login verified.',
        });

      case 'already_verified':
        return res.status(409).json({
          success: false,
          message: 'This verification code has already been used.',
        });

      case 'incorrect':
        return res.status(400).json({
          success: false,
          message: 'Incorrect verification code.',
        });

      case 'locked':
        return res.status(429).json({
          success: false,
          message: 'Too many incorrect attempts. Request a new code.',
        });

      case 'expired':
        return res.status(400).json({
          success: false,
          message: 'Your code has expired. Request a new one.',
        });

      case 'not_found':
        return res.status(400).json({
          success: false,
          message: 'No verification code was found. Request a new one.',
        });

      default:
        console.error(
          'Unexpected OTP verification result:',
          verificationResult
        );

        return res.status(500).json({
          success: false,
          message: 'Unexpected verification response.',
        });
    }

  } catch (error) {
    console.error('OTP verification failed:', error);

    const response = getAuthenticationErrorResponse(error);

    return res.status(response.status).json({
      success: false,
      message: response.message,
    });
  }
}

// ==========================================
// GET ADMIN OTP STATUS
// ==========================================

export async function getAdminOtpStatus(req, res) {
  try {
    const { user, sessionId } =
      await authenticateApprovedAdmin(req);

    const { data, error } = await supabase
      .from('admin_login_otp')
      .select('id, verified_at')
      .eq('user_id', user.id)
      .eq('session_id', sessionId)
      .not('verified_at', 'is', null)
      .maybeSingle();

    if (error) {
      console.error('OTP status lookup failed:', error);

      return res.status(500).json({
        success: false,
        verified: false,
        message: 'Unable to check verification status.',
      });
    }

    return res.status(200).json({
      success: true,
      verified: Boolean(data?.verified_at),
    });

  } catch (error) {
    console.error('OTP status check failed:', error);

    const response = getAuthenticationErrorResponse(error);

    return res.status(response.status).json({
      success: false,
      verified: false,
      message: response.message,
    });
  }
}
