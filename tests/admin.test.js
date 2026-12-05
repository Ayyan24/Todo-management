const request = require('supertest');

jest.mock('../src/models/user.model');

const app = require('../src/app');
const User = require('../src/models/user.model');
const { generateAccessToken } = require('../src/utils/jwt');

describe('Admin Module APIs', () => {
  const adminId = '65f1a2b3c4d5e6f7a8b9c0a1';
  const targetUserId = '65f1a2b3c4d5e6f7a8b9c0d1';

  const mockAdmin = {
    _id: adminId,
    name: 'Admin User',
    email: 'admin@example.com',
    role: 'admin',
    isActive: true,
    isVerified: true,
  };

  const mockRegularUser = {
    _id: targetUserId,
    name: 'Regular User',
    email: 'user@example.com',
    role: 'user',
    isActive: true,
    isVerified: true,
  };

  it('denies non-admin user access with 403', async () => {
    const userToken = generateAccessToken(mockRegularUser);
    User.findById.mockResolvedValue(mockRegularUser);

    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(403);
  });

  it('lists all users for admin (GET /api/admin/users)', async () => {
    const adminToken = generateAccessToken(mockAdmin);
    User.findById.mockResolvedValue(mockAdmin);

    const limitMock = jest.fn().mockResolvedValue([mockAdmin, mockRegularUser]);
    const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
    const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
    User.find.mockReturnValue({ sort: sortMock });
    User.countDocuments.mockResolvedValue(2);

    const res = await request(app)
      .get('/api/admin/users?page=1&limit=10')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.users).toHaveLength(2);
    expect(res.body.data.pagination.total).toBe(2);
  });

  it('deactivates a user (PATCH /api/admin/users/:id/deactivate)', async () => {
    const adminToken = generateAccessToken(mockAdmin);
    const target = {
      ...mockRegularUser,
      isActive: true,
      refreshTokenHash: 'token-hash',
      save: jest.fn().mockResolvedValue(true),
    };

    User.findById.mockResolvedValueOnce(mockAdmin).mockResolvedValueOnce(target);

    const res = await request(app)
      .patch(`/api/admin/users/${targetUserId}/deactivate`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(target.isActive).toBe(false);
    expect(target.refreshTokenHash).toBeUndefined();
    expect(target.save).toHaveBeenCalledTimes(1);
  });

  it('prevents admin from deactivating their own account', async () => {
    const adminToken = generateAccessToken(mockAdmin);
    User.findById.mockResolvedValue(mockAdmin);

    const res = await request(app)
      .patch(`/api/admin/users/${adminId}/deactivate`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
  });

  it('activates a deactivated user (PATCH /api/admin/users/:id/activate)', async () => {
    const adminToken = generateAccessToken(mockAdmin);
    const target = {
      ...mockRegularUser,
      isActive: false,
      save: jest.fn().mockResolvedValue(true),
    };

    User.findById.mockResolvedValueOnce(mockAdmin).mockResolvedValueOnce(target);

    const res = await request(app)
      .patch(`/api/admin/users/${targetUserId}/activate`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(target.isActive).toBe(true);
    expect(target.save).toHaveBeenCalledTimes(1);
  });
});
