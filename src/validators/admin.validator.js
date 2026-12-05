const Joi = require('joi');

const userIdParamSchema = {
  params: Joi.object({
    id: Joi.string()
      .trim()
      .pattern(/^[0-9a-fA-F]{24}$/)
      .required()
      .messages({ 'string.pattern.base': 'id must be a valid MongoDB ObjectId' }),
  }),
};

const listUsersQuerySchema = {
  query: Joi.object({
    role: Joi.string().valid('user', 'admin').optional(),
    isActive: Joi.boolean().optional(),
    isVerified: Joi.boolean().optional(),
    search: Joi.string().trim().max(100).allow('').optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
  }),
};

module.exports = {
  userIdParamSchema,
  listUsersQuerySchema,
};
