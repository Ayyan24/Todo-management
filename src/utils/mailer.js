const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: {
      user: env.smtp.user,
      pass: env.smtp.pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });

  return transporter;
};

const sendEmail = async ({ to, subject, text, html }) => {
  if (env.nodeEnv === 'test') {
    return { mocked: true, to, subject };
  }

  const mailTransporter = getTransporter();
  if (!mailTransporter) {
    console.warn(`[Mailer] SMTP not configured. Email to ${to} (${subject}): ${text}`);
    return { skipped: true, to, subject };
  }

  return mailTransporter.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });
};

const sendVerificationEmail = async ({ to, name, otp }) => {
  const subject = 'Verify Your Account - Todo REST API';
  const text = `Hello ${name},\n\nYour account verification code is: ${otp}\nThis code expires in ${env.otpExpiresMinutes} minutes.\n\nIf you did not sign up, please ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #111827;">Verify Your Account</h2>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Use the verification code below to activate your account:</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 20px; background: #f3f4f6; text-align: center; border-radius: 6px; margin: 20px 0;">
        ${otp}
      </div>
      <p style="color: #6b7280; font-size: 14px;">This code expires in ${env.otpExpiresMinutes} minutes.</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html });
};

const sendPasswordResetEmail = async ({ to, name, otp }) => {
  const subject = 'Password Reset Code - Todo REST API';
  const text = `Hello ${name},\n\nYour password reset code is: ${otp}\nThis code expires in ${env.otpExpiresMinutes} minutes.\n\nIf you did not request a password reset, please ignore this email.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #111827;">Reset Your Password</h2>
      <p>Hello <strong>${name}</strong>,</p>
      <p>Use the code below to reset your password:</p>
      <div style="font-size: 28px; font-weight: bold; letter-spacing: 6px; padding: 14px 20px; background: #f3f4f6; text-align: center; border-radius: 6px; margin: 20px 0;">
        ${otp}
      </div>
      <p style="color: #6b7280; font-size: 14px;">This code expires in ${env.otpExpiresMinutes} minutes.</p>
    </div>
  `;

  return sendEmail({ to, subject, text, html });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
};
