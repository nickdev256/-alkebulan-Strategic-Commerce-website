
import crypto from 'node:crypto';

import { supabase } from '../config/supabase.js';
import { sendAdminLoginOtpEmail } from '../services/emailService.js';

const OTP_SECRET = process.env.ADMIN_OTP_SECRET;
const OTP_LIFETIME_MS = 5 * 60 * 1000;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ADMIN_ROLES = ['owner', 'admin', 'editor'];

if (!OTP_SECRET || OTP_SECRET.length < 32) {
  throw new Error(
    'ADMIN_OTP_SECRET must contain at least 32 characters.'
  );
}

// ==========================================
// SESSION VALIDATION
// ==========================================

function getSessionId(token) {
  try {
    const parts = token.split('.');

    if (parts.length !== 3) {
      throw new Error('Invalid token structure.');
    }

    const payload = JSON.parse(
      Buffer.from(parts[1], 'base64url').toString('utf8')
    );

    const sessionId = payload.session_id;

    if (
      typeof sessionId !== 'string' ||
      !UUID_PATTERN.test(sessionId)
    ) {
      throw new Error('Invalid session ID.');
    }

    return sessionId;
  } catch {
    throw new Error('INVALID_SESSION');
  }
}

// ==========================================
// OTP HASHING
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
  const authorization = req.headers.authorization || '';

  if (!authorization.startsWith('Bearer ')) {
    throw new Error('AUTH_REQUIRED');
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data?.user) {
    console.error('Supabase authentication failed:', {
      message: error?.message,
      code: error?.code,
    });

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
    console.error('Admin lookup failed:', {
      message: adminError.message,
      code: adminError.code,
      details: adminError.details,
      hint: adminError.hint,
    });

    throw new Error('ADMIN_LOOKUP_FAILED');
  }

  if (
    !admin ||
    admin.status !== 'approved' ||
    !admin.email ||
    !user.email ||
    admin.email.trim().toLowerCase() !==
      user.email.trim().toLowerCase() ||
    !ADMIN_ROLES.includes(admin.role)
  ) {
    throw new Error('ADMIN_NOT_APPROVED');
  }

  return {
    user,
    admin,
    sessionId,
  };
}

// ==========================================
// AUTHENTICATION ERROR RESPONSES
// ==========================================

function getAuthenticationErrorResponse(error) {
  switch (error.message) {
    case 'AUTH_REQUIRED':
    case 'INVALID_SESSION':
      return {
        status: 401,
        message:
          'Your login session is invalid or has expired. Please sign in again.',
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

function logDatabaseError(label, error) {
  console.error(label, {
    message: error?.message,
    code: error?.code,
    details: error?.details,
    hint: error?.hint,
  });
}

// ==========================================
// REQUEST ADMIN OTP
// ==========================================

export async function requestAdminOtp(req, res) {
  let challengeId = null;

  try {
    const { user, sessionId } =
      await authenticateApprovedAdmin(req);

    // Check whether this session is already verified.
    const {
      data: existingVerified,
      error: verifiedError,
    } = await supabase
      .from('admin_login_otp')
      .select('id')
      .eq('user_id', user.id)
      .eq('session_id', sessionId)
      .not('verified_at', 'is', null)
      .maybeSingle();

    if (verifiedError) {
      logDatabaseError(
        'Existing OTP verification lookup failed:',
        verifiedError
      );

      throw new Error('OTP_DATABASE_ERROR');
    }

    if (existingVerified) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_VERIFIED',
        message:
          'This login session has already been verified.',
      });
    }

    // Generate a secure six-digit OTP.
    const otp = crypto.randomInt(100000, 1000000).toString();

    const expiresAt = new Date(
      Date.now() + OTP_LIFETIME_MS
    ).toISOString();

    const otpHash = hashOtp(
      user.id,
      sessionId,
      otp
    );

    // Store one OTP challenge per user and session.
    const {
      data: challenge,
      error: upsertError,
    } = await supabase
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
      logDatabaseError(
        'OTP challenge creation failed:',
        upsertError
      );

      throw new Error('OTP_DATABASE_ERROR');
    }

    if (!challenge?.id) {
      throw new Error('OTP_CHALLENGE_CREATION_FAILED');
    }

    challengeId = challenge.id;

    // Deliver the OTP to the registered email address.
    try {
      await sendAdminLoginOtpEmail(user.email, otp);
    } catch (emailError) {
      console.error('OTP email delivery failed:', {
        message: emailError?.message,
        name: emailError?.name,
      });

      const { error: cleanupError } = await supabase
        .from('admin_login_otp')
        .delete()
        .eq('id', challengeId);

      if (cleanupError) {
        logDatabaseError(
          'Failed to remove undelivered OTP:',
          cleanupError
        );
      }

      return res.status(500).json({
        success: false,
        message:
          'Unable to deliver your verification code. Please try again.',
      });
    }

    return res.status(200).json({
      success: true,
      message:
        'A verification code has been sent to your email.',
      expiresIn: 300,
    });
  } catch (error) {
    console.error('OTP request failed:', error);

    if (
      [
        'AUTH_REQUIRED',
        'INVALID_SESSION',
        'ADMIN_NOT_APPROVED',
        'ADMIN_LOOKUP_FAILED',
      ].includes(error.message)
    ) {
      const response =
        getAuthenticationErrorResponse(error);

      return res.status(response.status).json({
        success: false,
        message: response.message,
      });
    }

    return res.status(500).json({
      success: false,
      message:
        'Unable to send your verification code. Please try again later.',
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

    const suppliedHash = hashOtp(
      user.id,
      sessionId,
      otp
    );

    // Atomically verify OTP using the Supabase RPC function.
    const {
      data: verificationResult,
      error: verificationError,
    } = await supabase.rpc('verify_admin_login_otp', {
      p_user_id: user.id,
      p_session_id: sessionId,
      p_supplied_hash: suppliedHash,
    });

    if (verificationError) {
      logDatabaseError(
        'OTP database verification failed:',
        verificationError
      );

      return res.status(500).json({
        success: false,
        code: 'OTP_DATABASE_ERROR',
        message:
          'Unable to verify your code. Please try again.',
      });
    }

    // Ensure the RPC returns an expected result.
    if (typeof verificationResult !== 'string') {
      console.error(
        'Unexpected OTP RPC response type:',
        typeof verificationResult
      );

      return res.status(500).json({
        success: false,
        message: 'Unexpected verification response.',
      });
    }

    switch (verificationResult) {
      case 'verified':
        return res.status(200).json({
          success: true,
          verified: true,
          message: 'Administrator login verified.',
        });

      case 'already_verified':
        return res.status(409).json({
          success: false,
          code: 'ALREADY_VERIFIED',
          message:
            'This login session has already been verified.',
        });

      case 'incorrect':
        return res.status(400).json({
          success: false,
          code: 'INCORRECT_OTP',
          message: 'Incorrect verification code.',
        });

      case 'locked':
        return res.status(429).json({
          success: false,
          code: 'OTP_LOCKED',
          message:
            'Too many incorrect attempts. Request a new code.',
        });

      case 'expired':
        return res.status(400).json({
          success: false,
          code: 'OTP_EXPIRED',
          message:
            'Your code has expired. Request a new one.',
        });

      case 'not_found':
        return res.status(400).json({
          success: false,
          code: 'OTP_NOT_FOUND',
          message:
            'No verification code was found. Request a new one.',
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

    const response =
      getAuthenticationErrorResponse(error);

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
      logDatabaseError(
        'OTP status lookup failed:',
        error
      );

      return res.status(500).json({
        success: false,
        verified: false,
        message:
          'Unable to check verification status.',
      });
    }

    return res.status(200).json({
      success: true,
      verified: Boolean(data?.verified_at),
    });
  } catch (error) {
    console.error('OTP status check failed:', error);

    const response =
      getAuthenticationErrorResponse(error);

    return res.status(response.status).json({
      success: false,
      verified: false,
      message: response.message,
    });
  }
}
