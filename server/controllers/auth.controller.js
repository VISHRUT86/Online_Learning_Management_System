const bcrypt      = require('bcryptjs')
const crypto      = require('crypto')
const jwt         = require('jsonwebtoken')
const User        = require('../models/User')
const {
  generateAccessToken,
  generateRefreshToken,
} = require('../utils/generateToken')
const { sendEmail } = require('../utils/sendEmail')

// ─── COOKIE OPTIONS ───────────────────────────────────────────────────────────
// secure: false in development (HTTP localhost), true in production (HTTPS)
const getCookieOptions = () => ({
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production', // ← KEY FIX
  sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax', // ← KEY FIX
  maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days
  path:     '/',
})

// @desc    Register new user
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' })
    }

    const allowedRoles = ['student', 'instructor']
    const userRole     = allowedRoles.includes(role) ? role : 'student'

    const existing = await User.findOne({ email })
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' })
    }

    const hashed     = await bcrypt.hash(password, 12)
    const rawToken   = crypto.randomBytes(32).toString('hex')
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex')

    const user = await User.create({
      name,
      email,
      password:         hashed,
      role:             userRole,
      emailVerifyToken: hashedToken,
    })

    const verifyURL = `${process.env.CLIENT_URL}/verify-email/${rawToken}`

    await sendEmail({
      to:      user.email,
      subject: 'Verify your LMS account',
      html: `
        <h2>Welcome to LMS, ${user.name}!</h2>
        <p>Click the button below to verify your email address:</p>
        <a href="${verifyURL}"
           style="background:#4f46e5;color:#fff;padding:12px 24px;
                  border-radius:6px;text-decoration:none;display:inline-block;">
          Verify Email
        </a>
        <p>This link expires in 24 hours.</p>
      `,
    })

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account.',
    })
  } catch (err) {
    console.error('Register error:', err)
    res.status(500).json({ message: 'Server error during registration' })
  }
}

// @desc    Verify email
// @route   GET /api/auth/verify-email/:token
exports.verifyEmail = async (req, res) => {
  try {
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex')

    const user = await User.findOne({ emailVerifyToken: hashedToken })
    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification token' })
    }

    user.isEmailVerified  = true
    user.emailVerifyToken = undefined
    await user.save()

    res.json({ success: true, message: 'Email verified successfully. You can now log in.' })
  } catch (err) {
    res.status(500).json({ message: 'Server error during email verification' })
  }
}

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }

    const user = await User.findOne({ email }).select('+password +refreshToken')
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        message: 'Please verify your email before logging in',
      })
    }

    const accessToken  = generateAccessToken(user._id)
    const refreshToken = generateRefreshToken(user._id)

    // Store hashed refresh token in DB
    user.refreshToken = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex')
    await user.save()

    // Set httpOnly cookie with correct flags for dev vs prod
    res.cookie('refreshToken', refreshToken, getCookieOptions())

    res.json({
      success: true,
      accessToken,
      user: {
        _id:             user._id,
        name:            user.name,
        email:           user.email,
        role:            user.role,
        avatar:          user.avatar,
        isEmailVerified: user.isEmailVerified,
      },
    })
  } catch (err) {
    console.error('Login error:', err)
    res.status(500).json({ message: 'Server error during login' })
  }
}

// @desc    Logout user
// @route   POST /api/auth/logout
exports.logout = async (req, res) => {
  try {
    const token = req.cookies.refreshToken
    if (token) {
      const hashed = crypto.createHash('sha256').update(token).digest('hex')
      await User.findOneAndUpdate(
        { refreshToken: hashed },
        { refreshToken: undefined }
      )
    }

    res.clearCookie('refreshToken', getCookieOptions())
    res.json({ success: true, message: 'Logged out successfully' })
  } catch (err) {
    res.status(500).json({ message: 'Server error during logout' })
  }
}

// @desc    Refresh access token
// @route   POST /api/auth/refresh-token
exports.refreshToken = async (req, res) => {
  try {
    // Try cookie first, then body as fallback for Postman testing
    const token = req.cookies.refreshToken || req.body.refreshToken

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No refresh token provided. Please log in again.',
        code:    'NO_REFRESH_TOKEN',
      })
    }

    let decoded
    try {
      decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET)
    } catch (err) {
      return res.status(403).json({
        success: false,
        message: 'Refresh token expired or invalid. Please log in again.',
        code:    'REFRESH_TOKEN_INVALID',
      })
    }

    const hashed = crypto.createHash('sha256').update(token).digest('hex')
    const user   = await User.findOne({ _id: decoded.id, refreshToken: hashed })

    if (!user) {
      return res.status(403).json({
        success: false,
        message: 'Refresh token not recognised. Please log in again.',
        code:    'REFRESH_TOKEN_NOT_FOUND',
      })
    }

    const newAccessToken = generateAccessToken(user._id)

    res.json({ success: true, accessToken: newAccessToken })
  } catch (err) {
    res.status(500).json({ message: 'Server error during token refresh' })
  }
}

// @desc    Get current logged-in user
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      '-password -refreshToken -emailVerifyToken -resetPasswordToken -resetPasswordExpire'
    )
    res.json({ success: true, user })
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
}

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body
    const user      = await User.findOne({ email })

    if (!user) {
      return res.status(404).json({ message: 'No account found with that email' })
    }

    const rawToken   = crypto.randomBytes(32).toString('hex')
    user.resetPasswordToken  = crypto.createHash('sha256').update(rawToken).digest('hex')
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000 // 15 minutes
    await user.save()

    const resetURL = `${process.env.CLIENT_URL}/reset-password/${rawToken}`

    await sendEmail({
      to:      user.email,
      subject: 'Password Reset Request',
      html: `
        <h2>Password Reset</h2>
        <p>You requested a password reset. Click below to set a new password:</p>
        <a href="${resetURL}"
           style="background:#4f46e5;color:#fff;padding:12px 24px;
                  border-radius:6px;text-decoration:none;display:inline-block;">
          Reset Password
        </a>
        <p>This link expires in 15 minutes.</p>
      `,
    })

    res.json({ success: true, message: 'Password reset email sent' })
  } catch (err) {
    res.status(500).json({ message: 'Server error sending reset email' })
  }
}

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
exports.resetPassword = async (req, res) => {
  try {
    const { password } = req.body
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }

    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex')

    const user = await User.findOne({
      resetPasswordToken:  hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    })

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' })
    }

    user.password            = await bcrypt.hash(password, 12)
    user.resetPasswordToken  = undefined
    user.resetPasswordExpire = undefined
    user.refreshToken        = undefined // invalidate all sessions
    await user.save()

    res.json({ success: true, message: 'Password reset successful. Please log in.' })
  } catch (err) {
    res.status(500).json({ message: 'Server error during password reset' })
  }
}

// @desc    Update profile
// @route   PUT /api/auth/update-profile
exports.updateProfile = async (req, res) => {
  try {
    const { name } = req.body
    const updateData = {}
    if (name)     updateData.name   = name
    if (req.file) updateData.avatar = req.file.path

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password -refreshToken')

    res.json({ success: true, user })
  } catch (err) {
    res.status(500).json({ message: 'Server error updating profile' })
  }
}

// @desc    Change password
// @route   PUT /api/auth/change-password
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    const user = await User.findById(req.user._id).select('+password')

    const isMatch = await bcrypt.compare(currentPassword, user.password)
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' })
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' })
    }

    user.password = await bcrypt.hash(newPassword, 12)
    await user.save()

    res.json({ success: true, message: 'Password changed successfully' })
  } catch (err) {
    res.status(500).json({ message: 'Server error changing password' })
  }
}