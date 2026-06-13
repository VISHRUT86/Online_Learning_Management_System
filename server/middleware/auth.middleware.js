const jwt = require('jsonwebtoken');
const User = require('../models/User');

// @desc  Protect routes — verify JWT access token
exports.protect = async (req, res, next) => {
  try {
    let token;

    // Extract token from Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Access token expired. Please refresh your token.',
          code: 'TOKEN_EXPIRED',
        });
      }
      if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          message: 'Invalid token. Please log in again.',
          code: 'TOKEN_INVALID',
        });
      }
      return res.status(401).json({
        success: false,
        message: 'Token verification failed.',
      });
    }

    // Fetch user from DB (ensures user still exists and is active)
    const user = await User.findById(decoded.id).select(
      '-password -refreshToken -emailVerifyToken -resetPasswordToken -resetPasswordExpire'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User belonging to this token no longer exists.',
      });
    }

    // Block disabled accounts (using isEmailVerified as active flag)
    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: 'Your account is not verified or has been disabled.',
        code: 'ACCOUNT_DISABLED',
      });
    }

    // Attach user to request object
    req.user = user;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error during authentication.',
    });
  }
};

// @desc  Optional auth — attaches user if token present, but does NOT block if absent
//        Used for public routes that show extra data to logged-in users
exports.optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select(
        '-password -refreshToken -emailVerifyToken'
      );
      req.user = user || null;
    } catch {
      req.user = null;
    }

    next();
  } catch (err) {
    req.user = null;
    next();
  }
};