const request = require('supertest');

jest.mock('../src/models/user.model');
jest.mock('../src/utils/mailer', () => ({
  sendVerificationEmail: jest.fn().mockResolvedValue({ mocked: true }),
  sendPasswordResetEmail: jest.fn().mockResolvedValue({ mocked: true }),
}));

const app = require('../src/app');
const User = require('../src/models/user.model');
const { hashOtp } = require('../src/utils/otp');
const { generateAccessToken, generateRefreshToken, hashToken } = require('../src/utils/jwt');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../src/utils/mailer');

describe('Auth & Core API', () => {
  const userId = '65f1a2b3c4d5e6f7a8b9c0d1';

  describe('GET /api/health & Swagger & 404', () => {
    it('returns health check status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('serves OpenAPI spec JSON at /api-docs.json', async () => {
      const res = await request(app).get('/api-docs.json');
      expect(res.status).toBe(200);
      expect(res.body.openapi).toBe('3.0.0');
      expect(res.body.paths['/api/auth/signup']).toBeDefined();
    });

    it('returns 404 JSON for unknown routes', async () => {
      const res = await request(app).get('/api/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/signup', () => {
    it('registers a new user and sends verification OTP', async () => {
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue({
        _id: userId,
        name: 'Alice',
        email: 'alice@example.com',
        role: 'user',
        isVerified: false,
        isActive: true,
      });

      const res = await request(app).post('/api/auth/signup').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('alice@example.com');
      expect(sendVerificationEmail).toHaveBeenCalledTimes(1);
    });

    it('returns 409 if email is already registered', async () => {
      User.findOne.mockResolvedValue({ _id: userId, email: 'alice@example.com' });

      const res = await request(app).post('/api/auth/signup').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('returns 400 on invalid signup payload', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('POST /api/auth/verify-account', () => {
    it('verifies user account with valid OTP', async () => {
      const mockUser = {
        _id: userId,
        email: 'alice@example.com',
        isVerified: false,
        verificationCodeHash: hashOtp('123456'),
        verificationCodeExpires: new Date(Date.now() + 60000),
        save: jest.fn().mockResolvedValue(true),
      };
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/verify-account').send({
        email: 'alice@example.com',
        code: '123456',
      });

      expect(res.status).toBe(200);
      expect(mockUser.isVerified).toBe(true);
      expect(mockUser.save).toHaveBeenCalledTimes(1);
    });

    it('rejects invalid OTP code', async () => {
      const mockUser = {
        _id: userId,
        email: 'alice@example.com',
        isVerified: false,
        verificationCodeHash: hashOtp('123456'),
        verificationCodeExpires: new Date(Date.now() + 60000),
      };
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/verify-account').send({
        email: 'alice@example.com',
        code: '999999',
      });

      expect(res.status).toBe(400);
    });

    it('rejects expired OTP code', async () => {
      const mockUser = {
        _id: userId,
        email: 'alice@example.com',
        isVerified: false,
        verificationCodeHash: hashOtp('123456'),
        verificationCodeExpires: new Date(Date.now() - 1000),
      };
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/verify-account').send({
        email: 'alice@example.com',
        code: '123456',
      });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/resend-verification', () => {
    it('resends verification OTP for unverified user', async () => {
      const mockUser = {
        _id: userId,
        name: 'Alice',
        email: 'alice@example.com',
        isVerified: false,
        save: jest.fn().mockResolvedValue(true),
      };
      User.findOne.mockResolvedValue(mockUser);

      const res = await request(app).post('/api/auth/resend-verification').send({
        email: 'alice@example.com',
      });

      expect(res.status).toBe(200);
      expect(mockUser.save).toHaveBeenCalledTimes(1);
      expect(sendVerificationEmail).toHaveBeenCalledTimes(1);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in verified active user and returns access & refresh tokens', async () => {
      const mockUser = {
        _id: userId,
        name: 'Alice',
        email: 'alice@example.com',
        role: 'user',
        isVerified: true,
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(true),
        save: jest.fn().mockResolvedValue(true),
      };
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(mockUser.refreshTokenHash).toBe(hashToken(res.body.data.refreshToken));
    });

    it('blocks unverified user login with 403', async () => {
      const mockUser = {
        _id: userId,
        isVerified: false,
        isActive: true,
        comparePassword: jest.fn().mockResolvedValue(true),
      };
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(403);
    });

    it('blocks deactivated user login with 403', async () => {
      const mockUser = {
        _id: userId,
        isVerified: true,
        isActive: false,
        comparePassword: jest.fn().mockResolvedValue(true),
      };
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(403);
    });

    it('returns 401 on wrong password', async () => {
      const mockUser = {
        _id: userId,
        comparePassword: jest.fn().mockResolvedValue(false),
      };
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'WrongPassword',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/forgot-password & /reset-password', () => {
    it('sends password reset OTP when active user exists', async () => {
      const mockUser = {
        _id: userId,
        name: 'Alice',
        email: 'alice@example.com',
        isActive: true,
        save: jest.fn().mockResolvedValue(true),
      };
      User.findOne.mockResolvedValue(mockUser);

      const res = await request(app).post('/api/auth/forgot-password').send({
        email: 'alice@example.com',
      });

      expect(res.status).toBe(200);
      expect(mockUser.save).toHaveBeenCalledTimes(1);
      expect(sendPasswordResetEmail).toHaveBeenCalledTimes(1);
    });

    it('resets password with valid OTP and invalidates refresh token', async () => {
      const mockUser = {
        _id: userId,
        email: 'alice@example.com',
        resetPasswordCodeHash: hashOtp('654321'),
        resetPasswordCodeExpires: new Date(Date.now() + 60000),
        refreshTokenHash: 'old-hash',
        save: jest.fn().mockResolvedValue(true),
      };
      User.findOne.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/reset-password').send({
        email: 'alice@example.com',
        code: '654321',
        newPassword: 'NewPassword123!',
      });

      expect(res.status).toBe(200);
      expect(mockUser.password).toBe('NewPassword123!');
      expect(mockUser.refreshTokenHash).toBeUndefined();
    });
  });

  describe('POST /api/auth/refresh-token & /logout', () => {
    it('rotates refresh token and returns new token pair', async () => {
      const baseUser = {
        _id: userId,
        email: 'alice@example.com',
        role: 'user',
        isActive: true,
        isVerified: true,
      };
      const validRefresh = generateRefreshToken(baseUser);
      const mockUser = {
        ...baseUser,
        refreshTokenHash: hashToken(validRefresh),
        save: jest.fn().mockResolvedValue(true),
      };

      User.findById.mockReturnValue({
        select: jest.fn().mockResolvedValue(mockUser),
      });

      const res = await request(app).post('/api/auth/refresh-token').send({
        refreshToken: validRefresh,
      });

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(mockUser.save).toHaveBeenCalledTimes(1);
    });

    it('logs out authenticated user and clears refreshTokenHash', async () => {
      const mockUser = {
        _id: userId,
        email: 'alice@example.com',
        role: 'user',
        isActive: true,
        isVerified: true,
      };
      const token = generateAccessToken(mockUser);
      User.findById.mockResolvedValue(mockUser);
      User.findByIdAndUpdate.mockResolvedValue(mockUser);

      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(userId, {
        $unset: { refreshTokenHash: 1 },
      });
    });
  });
});
