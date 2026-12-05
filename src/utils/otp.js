const crypto = require('crypto');
const env = require('../config/env');

const generateOtp = (digits = 6) => {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return crypto.randomInt(min, max).toString();
};

const hashOtp = (otp) => {
  return crypto
    .createHmac('sha256', env.otpSecret)
    .update(String(otp))
    .digest('hex');
};

const verifyOtpHash = (otp, expectedHash) => {
  if (!otp || !expectedHash) return false;
  const candidateHash = hashOtp(otp);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

module.exports = {
  generateOtp,
  hashOtp,
  verifyOtpHash,
};
