const Joi = require('joi');

const emailField = Joi.string().trim().lowercase().email().required();
const passwordField = Joi.string().min(6).max(128).required();
const otpCodeField = Joi.string()
  .trim()
  .pattern(/^\d{6}$/)
  .required()
  .messages({ 'string.pattern.base': 'code must be a 6-digit numeric OTP' });

const signupSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(80).required(),
    email: emailField,
    password: passwordField,
  }),
};

const loginSchema = {
  body: Joi.object({
    email: emailField,
    password: Joi.string().required(),
  }),
};

const verifyAccountSchema = {
  body: Joi.object({
    email: emailField,
    code: otpCodeField,
  }),
};

const resendVerificationSchema = {
  body: Joi.object({
    email: emailField,
  }),
};

const forgotPasswordSchema = {
  body: Joi.object({
    email: emailField,
  }),
};

const resetPasswordSchema = {
  body: Joi.object({
    email: emailField,
    code: otpCodeField,
    newPassword: passwordField,
  }),
};

const refreshTokenSchema = {
  body: Joi.object({
    refreshToken: Joi.string().trim().required(),
  }),
};

module.exports = {
  signupSchema,
  loginSchema,
  verifyAccountSchema,
  resendVerificationSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshTokenSchema,
};
