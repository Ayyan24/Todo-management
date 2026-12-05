const request = require('supertest');

jest.mock('../src/models/user.model');
jest.mock('../src/models/todo.model', () => {
  const actual = jest.requireActual('../src/models/todo.model');
  const mockModel = {
    create: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
    findOne: jest.fn(),
    findOneAndDelete: jest.fn(),
  };
  mockModel.TODO_STATUSES = actual.TODO_STATUSES;
  return mockModel;
});

const app = require('../src/app');
const User = require('../src/models/user.model');
const Todo = require('../src/models/todo.model');
const { generateAccessToken } = require('../src/utils/jwt');

describe('Todo Module APIs', () => {
  const userId = '65f1a2b3c4d5e6f7a8b9c0d1';
  const todoId = '65f1a2b3c4d5e6f7a8b9c0e2';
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

  it('rejects unauthenticated access to /api/todos', async () => {
    const res = await request(app).get('/api/todos');
    expect(res.status).toBe(401);
  });

  it('creates a todo (POST /api/todos)', async () => {
    const createdTodo = {
      _id: todoId,
      title: 'Write unit tests',
      description: 'Cover all endpoints',
      status: 'pending',
      user: userId,
    };
    Todo.create.mockResolvedValue(createdTodo);

    const res = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Write unit tests',
        description: 'Cover all endpoints',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.todo.title).toBe('Write unit tests');
  });

  it('validates todo creation payload', async () => {
    const res = await request(app)
      .post('/api/todos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: '',
        status: 'invalid-status',
      });

    expect(res.status).toBe(400);
  });

  it('fetches paginated todos (GET /api/todos)', async () => {
    const todos = [{ _id: todoId, title: 'Task 1', status: 'pending', user: userId }];
    const limitMock = jest.fn().mockResolvedValue(todos);
    const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
    const sortMock = jest.fn().mockReturnValue({ skip: skipMock });
    Todo.find.mockReturnValue({ sort: sortMock });
    Todo.countDocuments.mockResolvedValue(1);

    const res = await request(app)
      .get('/api/todos?status=pending&page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.todos).toHaveLength(1);
    expect(res.body.data.pagination.total).toBe(1);
  });

  it('fetches todo by ID (GET /api/todos/:id)', async () => {
    Todo.findOne.mockResolvedValue({ _id: todoId, title: 'Task 1', user: userId });

    const res = await request(app)
      .get(`/api/todos/${todoId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.todo._id).toBe(todoId);
  });

  it('returns 400 for invalid todo ID format', async () => {
    const res = await request(app)
      .get('/api/todos/invalid-id')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it('updates a todo (PATCH /api/todos/:id)', async () => {
    const mockTodo = {
      _id: todoId,
      title: 'Old title',
      description: 'Old desc',
      status: 'pending',
      user: userId,
      save: jest.fn().mockResolvedValue(true),
    };
    Todo.findOne.mockResolvedValue(mockTodo);

    const res = await request(app)
      .patch(`/api/todos/${todoId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' });

    expect(res.status).toBe(200);
    expect(mockTodo.status).toBe('completed');
    expect(mockTodo.save).toHaveBeenCalledTimes(1);
  });

  it('deletes a todo (DELETE /api/todos/:id)', async () => {
    Todo.findOneAndDelete.mockResolvedValue({ _id: todoId });

    const res = await request(app)
      .delete(`/api/todos/${todoId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(todoId);
  });

  it('returns 404 when deleting non-existent todo', async () => {
    Todo.findOneAndDelete.mockResolvedValue(null);

    const res = await request(app)
      .delete(`/api/todos/${todoId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});
