const Todo = require('../models/todo.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const createTodo = asyncHandler(async (req, res) => {
  const { title, description, status } = req.body;

  const todo = await Todo.create({
    title,
    description,
    status,
    user: req.user._id,
  });

  res.status(201).json(new ApiResponse(201, 'Todo created successfully', { todo }));
});

const getAllTodos = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.validatedQuery || req.query;

  const filter = { user: req.user._id };
  if (status) {
    filter.status = status;
  }
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const skip = (page - 1) * limit;
  const [todos, total] = await Promise.all([
    Todo.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Todo.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Todos fetched successfully', {
      todos,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    })
  );
});

const getTodoById = asyncHandler(async (req, res) => {
  const todo = await Todo.findOne({ _id: req.params.id, user: req.user._id });
  if (!todo) {
    throw new ApiError(404, 'Todo not found');
  }

  res.status(200).json(new ApiResponse(200, 'Todo fetched successfully', { todo }));
});

const updateTodo = asyncHandler(async (req, res) => {
  const { title, description, status } = req.body;

  const todo = await Todo.findOne({ _id: req.params.id, user: req.user._id });
  if (!todo) {
    throw new ApiError(404, 'Todo not found');
  }

  if (title !== undefined) todo.title = title;
  if (description !== undefined) todo.description = description;
  if (status !== undefined) todo.status = status;

  await todo.save();

  res.status(200).json(new ApiResponse(200, 'Todo updated successfully', { todo }));
});

const deleteTodo = asyncHandler(async (req, res) => {
  const todo = await Todo.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!todo) {
    throw new ApiError(404, 'Todo not found');
  }

  res.status(200).json(new ApiResponse(200, 'Todo deleted successfully', { id: todo._id }));
});

module.exports = {
  createTodo,
  getAllTodos,
  getTodoById,
  updateTodo,
  deleteTodo,
};
