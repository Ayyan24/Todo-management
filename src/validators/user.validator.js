const Joi = require('joi');

const updateProfileSchema = {
  body: Joi.object({
    name: Joi.string().trim().min(2).max(80).required(),
  }),
};

const changePasswordSchema = {
  body: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).max(128).required(),
  }),
};

module.exports = {
  updateProfileSchema,
  changePasswordSchema,
};
