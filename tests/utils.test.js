const { generateOtp, hashOtp, verifyOtpHash } = require('../src/utils/otp');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
} = require('../src/utils/jwt');
const ApiError = require('../src/utils/ApiError');
const ApiResponse = require('../src/utils/ApiResponse');

describe('Utility Modules', () => {
  describe('OTP utilities', () => {
    it('generates a 6-digit numeric OTP', () => {
      const otp = generateOtp(6);
      expect(otp).toMatch(/^\d{6}$/);
    });

    it('hashes and verifies an OTP correctly', () => {
      const otp = '482910';
      const hashed = hashOtp(otp);

      expect(hashed).toHaveLength(64);
      expect(verifyOtpHash(otp, hashed)).toBe(true);
      expect(verifyOtpHash('000000', hashed)).toBe(false);
      expect(verifyOtpHash(otp, 'invalidhash')).toBe(false);
    });
  });

  describe('JWT utilities', () => {
    const mockUser = {
      _id: '65f1a2b3c4d5e6f7a8b9c0d1',
      email: 'test@example.com',
      role: 'user',
    };

    it('signs and verifies access tokens', () => {
      const token = generateAccessToken(mockUser);
      const decoded = verifyAccessToken(token);

      expect(decoded.sub).toBe(mockUser._id);
      expect(decoded.email).toBe(mockUser.email);
      expect(decoded.role).toBe('user');
    });

    it('signs and verifies refresh tokens', () => {
      const token = generateRefreshToken(mockUser);
      const decoded = verifyRefreshToken(token);

      expect(decoded.sub).toBe(mockUser._id);
      expect(decoded.type).toBe('refresh');
    });

    it('hashes tokens deterministically with sha256', () => {
      const h1 = hashToken('sample-token');
      const h2 = hashToken('sample-token');
      expect(h1).toBe(h2);
      expect(h1).toHaveLength(64);
    });
  });

  describe('ApiError and ApiResponse', () => {
    it('constructs ApiError with statusCode and errors array', () => {
      const err = new ApiError(400, 'Bad input', [{ field: 'email', message: 'Invalid' }]);
      expect(err).toBeInstanceOf(Error);
      expect(err.statusCode).toBe(400);
      expect(err.success).toBe(false);
      expect(err.errors).toHaveLength(1);
    });

    it('constructs ApiResponse with success flag based on statusCode', () => {
      const ok = new ApiResponse(201, 'Created', { id: 1 });
      expect(ok.success).toBe(true);
      expect(ok.data).toEqual({ id: 1 });

      const noData = new ApiResponse(200, 'OK');
      expect(noData.data).toBeUndefined();
    });
  });
});
