const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Check express-validator errors and throw a formatted ApiError if invalid.
 */
const validateRequest = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new ApiError(400, errors[0].message, errors));
  }
  return next();
};

/**
 * Validate MongoDB ObjectId route parameter(s).
 */
const validateObjectId = (...paramNames) => (req, res, next) => {
  const paramsToCheck = paramNames.length > 0 ? paramNames : ['id'];
  for (const name of paramsToCheck) {
    const val = req.params[name];
    if (val && !mongoose.Types.ObjectId.isValid(val)) {
      return next(new ApiError(400, `Invalid identifier format for '${name}'.`));
    }
  }
  return next();
};

module.exports = { validateRequest, validateObjectId };
