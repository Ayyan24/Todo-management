const ApiError = require('../utils/ApiError');

const validate = (schemas) => (req, _res, next) => {
  const validationErrors = [];

  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;
    const { error, value } = schemas[key].validate(req[key], {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      for (const detail of error.details) {
        validationErrors.push({
          field: detail.path.join('.'),
          location: key,
          message: detail.message.replace(/"/g, ''),
        });
      }
    } else if (key === 'query') {
      req.validatedQuery = value;
    } else {
      req[key] = value;
    }
  }

  if (validationErrors.length > 0) {
    return next(new ApiError(400, 'Validation failed', validationErrors));
  }

  return next();
};

module.exports = validate;
