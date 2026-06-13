const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// ─── GENERATE JWT ACCESS TOKEN ────────────────────────────────────────────────
// Short-lived (15 minutes) — sent in response body, stored in memory/localStorage

exports.generateAccessToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '15m',
      issuer: 'lms-platform',
      audience: 'lms-users',
    }
  );
};

// ─── GENERATE JWT REFRESH TOKEN ───────────────────────────────────────────────
// Long-lived (7 days) — sent as httpOnly cookie, hashed copy stored in DB

exports.generateRefreshToken = (userId) => {
  if (!process.env.REFRESH_TOKEN_SECRET) {
    throw new Error('REFRESH_TOKEN_SECRET is not defined in environment variables');
  }
  return jwt.sign(
    { id: userId },
    process.env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRE || '7d',
      issuer: 'lms-platform',
      audience: 'lms-users',
    }
  );
};

// ─── VERIFY ACCESS TOKEN ──────────────────────────────────────────────────────

exports.verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET, {
    issuer: 'lms-platform',
    audience: 'lms-users',
  });
};

// ─── VERIFY REFRESH TOKEN ─────────────────────────────────────────────────────

exports.verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET, {
    issuer: 'lms-platform',
    audience: 'lms-users',
  });
};

// ─── GENERATE RANDOM TOKEN (for email verify / password reset) ────────────────
// Returns { rawToken, hashedToken }
// rawToken  → sent to user via email URL
// hashedToken → stored in DB (never store raw tokens)

exports.generateRandomToken = () => {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto
    .createHash('sha256')
    .update(rawToken)
    .digest('hex');
  return { rawToken, hashedToken };
};

// ─── HASH A TOKEN ─────────────────────────────────────────────────────────────

exports.hashToken = (rawToken) => {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
};

// ─── DECODE TOKEN WITHOUT VERIFYING (for debugging/logging only) ──────────────

exports.decodeToken = (token) => {
  return jwt.decode(token);
};