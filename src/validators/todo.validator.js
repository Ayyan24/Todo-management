const Joi = require('joi');
const { TODO_STATUSES } = require('../models/todo.model');

const objectIdField = Joi.string()
  .trim()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .required()
  .messages({ 'string.pattern.base': 'id must be a valid MongoDB ObjectId' });

const todoIdParamSchema = {
  params: Joi.object({
    id: objectIdField,
  }),
};

const createTodoSchema = {
  body: Joi.object({
    title: Joi.string().trim().min(1).max(200).required(),
    description: Joi.string().trim().max(2000).allow('').optional(),
    status: Joi.string()
      .valid(...TODO_STATUSES)
      .optional(),
  }),
};

const updateTodoSchema = {
  params: Joi.object({
    id: objectIdField,
  }),
  body: Joi.object({
    title: Joi.string().trim().min(1).max(200).optional(),
    description: Joi.string().trim().max(2000).allow('').optional(),
    status: Joi.string()
      .valid(...TODO_STATUSES)
      .optional(),
  }).min(1),
};

const listTodosQuerySchema = {
  query: Joi.object({
    status: Joi.string()
      .valid(...TODO_STATUSES)
      .optional(),
    search: Joi.string().trim().max(100).allow('').optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
};

module.exports = {
  todoIdParamSchema,
  createTodoSchema,
  updateTodoSchema,
  listTodosQuerySchema,
};
