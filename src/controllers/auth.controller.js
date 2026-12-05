const env = require('../config/env');
const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { generateOtp, hashOtp, verifyOtpHash } = require('../utils/otp');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/jwt');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/mailer');

const getOtpExpiry = () => new Date(Date.now() + env.otpExpiresMinutes * 60 * 1000);

const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'Email is already registered');
  }

  const otp = generateOtp(6);
  const user = await User.create({
    name,
    email,
    password,
    verificationCodeHash: hashOtp(otp),
    verificationCodeExpires: getOtpExpiry(),
  });

  let emailSent = true;
  try {
    await sendVerificationEmail({ to: user.email, name: user.name, otp });
  } catch (err) {
    emailSent = false;
    console.error('[Auth] Failed to send verification email:', err.message);
  }

  res.status(201).json(
    new ApiResponse(201, 'Signup successful. Please verify your account with the code sent to your email.', {
      user,
      emailSent,
    })
  );
});

const verifyAccount = asyncHandler(async (req, res) => {
  const { email, code } = req.body;

  const user = await User.findOne({ email }).select(
    '+verificationCodeHash +verificationCodeExpires'
  );
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.isVerified) {
    throw new ApiError(400, 'Account is already verified');
  }

  if (
    !user.verificationCodeHash ||
    !user.verificationCodeExpires ||
    user.verificationCodeExpires < new Date()
  ) {
    throw new ApiError(400, 'Verification code has expired. Please request a new code.');
  }

  if (!verifyOtpHash(code, user.verificationCodeHash)) {
    throw new ApiError(400, 'Invalid verification code');
  }

  user.isVerified = true;
  user.verificationCodeHash = undefined;
  user.verificationCodeExpires = undefined;
  await user.save();

  res.status(200).json(new ApiResponse(200, 'Account verified successfully', { user }));
});

const resendVerificationCode = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.isVerified) {
    throw new ApiError(400, 'Account is already verified');
  }

  const otp = generateOtp(6);
  user.verificationCodeHash = hashOtp(otp);
  user.verificationCodeExpires = getOtpExpiry();
  await user.save();

  let emailSent = true;
  try {
    await sendVerificationEmail({ to: user.email, name: user.name, otp });
  } catch (err) {
    emailSent = false;
    console.error('[Auth] Failed to resend verification email:', err.message);
  }

  res.status(200).json(
    new ApiResponse(200, 'Verification code sent successfully', {
      emailSent,
    })
  );
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  if (!user.isVerified) {
    throw new ApiError(403, 'Account not verified. Please verify your account before logging in.');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.status(200).json(
    new ApiResponse(200, 'Login successful', {
      user,
      accessToken,
      refreshToken,
    })
  );
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (user && user.isActive) {
    const otp = generateOtp(6);
    user.resetPasswordCodeHash = hashOtp(otp);
    user.resetPasswordCodeExpires = getOtpExpiry();
    await user.save();

    try {
      await sendPasswordResetEmail({ to: user.email, name: user.name, otp });
    } catch (err) {
      console.error('[Auth] Failed to send password reset email:', err.message);
    }
  }

  res.status(200).json(
    new ApiResponse(
      200,
      'If an active account with that email exists, a password reset code has been sent.'
    )
  );
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, code, newPassword } = req.body;

  const user = await User.findOne({ email }).select(
    '+resetPasswordCodeHash +resetPasswordCodeExpires +password'
  );
  if (!user) {
    throw new ApiError(400, 'Invalid password reset request');
  }

  if (
    !user.resetPasswordCodeHash ||
    !user.resetPasswordCodeExpires ||
    user.resetPasswordCodeExpires < new Date()
  ) {
    throw new ApiError(400, 'Password reset code has expired. Please request a new one.');
  }

  if (!verifyOtpHash(code, user.resetPasswordCodeHash)) {
    throw new ApiError(400, 'Invalid password reset code');
  }

  user.password = newPassword;
  user.resetPasswordCodeHash = undefined;
  user.resetPasswordCodeExpires = undefined;
  user.refreshTokenHash = undefined;
  await user.save();

  res.status(200).json(
    new ApiResponse(200, 'Password reset successfully. Please log in with your new password.')
  );
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Refresh token has expired');
    }
    throw new ApiError(401, 'Invalid refresh token');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw new ApiError(401, 'Invalid or revoked refresh token');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated');
  }

  if (!user.isVerified) {
    throw new ApiError(403, 'Account is not verified');
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  res.status(200).json(
    new ApiResponse(200, 'Tokens refreshed successfully', {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    })
  );
});

const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, {
    $unset: { refreshTokenHash: 1 },
  });

  res.status(200).json(new ApiResponse(200, 'Logged out successfully'));
});

module.exports = {
  signup,
  verifyAccount,
  resendVerificationCode,
  login,
  forgotPassword,
  resetPassword,
  refreshAccessToken,
  logout,
};
