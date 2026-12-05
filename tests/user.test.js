const request = require('supertest');

jest.mock('../src/models/user.model');

const app = require('../src/app');
const User = require('../src/models/user.model');
const { generateAccessToken } = require('../src/utils/jwt');

describe('User Module APIs', () => {
  const userId = '65f1a2b3c4d5e6f7a8b9c0d1';
  const mockUser = {
    _id: userId,
    name: 'Alice',
    email: 'alice@example.com',
    role: 'user',
    isActive: true,
    isVerified: true,
  };
  let token;

  beforeEach(() => {
    token = generateAccessToken(mockUser);
    User.findById.mockResolvedValue(mockUser);
  });

  it('fetches current user profile (GET /api/users/profile)', async () => {
    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('alice@example.com');
  });

  it('updates user profile (PUT /api/users/profile)', async () => {
    const updatedUser = { ...mockUser, name: 'Alice Updated' };
    User.findByIdAndUpdate.mockResolvedValue(updatedUser);

    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Alice Updated' });

    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('Alice Updated');
  });

  it('changes password when currentPassword matches (PUT /api/users/change-password)', async () => {
    const userWithPassword = {
      ...mockUser,
      comparePassword: jest.fn().mockResolvedValue(true),
      save: jest.fn().mockResolvedValue(true),
    };

    User.findById
      .mockResolvedValueOnce(mockUser)
      .mockReturnValueOnce({
        select: jest.fn().mockResolvedValue(userWithPassword),
      });

    const res = await request(app)
      .put('/api/users/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123!',
      });

    expect(res.status).toBe(200);
    expect(userWithPassword.password).toBe('NewPassword123!');
    expect(userWithPassword.save).toHaveBeenCalledTimes(1);
  });

  it('rejects password change when currentPassword is wrong', async () => {
    const userWithPassword = {
      ...mockUser,
      comparePassword: jest.fn().mockResolvedValue(false),
    };

    User.findById
      .mockResolvedValueOnce(mockUser)
      .mockReturnValueOnce({
        select: jest.fn().mockResolvedValue(userWithPassword),
      });

    const res = await request(app)
      .put('/api/users/change-password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'WrongPassword!',
        newPassword: 'NewPassword123!',
      });

    expect(res.status).toBe(400);
  });
});
