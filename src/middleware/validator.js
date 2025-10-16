// File: src/middleware/validator.js
// Generated: 2025-10-16 10:20:34 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_x88bgkzbhy7w


const logger = require('../utils/logger');

const { body, param, validationResult } = require('express-validator');

/**
 * Validation chain for post creation
 * Validates title, content, and author fields
 */
exports.validatePostCreation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters')
    .escape(),

  body('content')
    .trim()
    .notEmpty()
    .withMessage('Content is required')
    .isLength({ min: 10 })
    .withMessage('Content must be at least 10 characters long')
    .escape(),

  body('author')
    .trim()
    .notEmpty()
    .withMessage('Author is required')
    .escape()
];

/**
 * Validation chain for post updates
 * All fields optional but at least one required
 */
exports.validatePostUpdate = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 200 })
    .withMessage('Title must be between 3 and 200 characters')
    .escape(),

  body('content')
    .optional()
    .trim()
    .isLength({ min: 10 })
    .withMessage('Content must be at least 10 characters long')
    .escape(),

  body('author')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Author cannot be empty')
    .escape(),

  body()
    .custom((value) => {
      const hasAtLeastOneField = Object.keys(value).length > 0;
      if (!hasAtLeastOneField) {
        throw new Error('At least one field must be provided for update');
      }
      return true;
    })
];

/**
 * Validation chain for comment creation
 * Validates content, author, and postId fields
 */
exports.validateCommentCreation = [
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Content is required')
    .isLength({ min: 5, max: 1000 })
    .withMessage('Content must be between 5 and 1000 characters')
    .escape(),

  body('author')
    .trim()
    .notEmpty()
    .withMessage('Author is required')
    .escape(),

  body('postId')
    .notEmpty()
    .withMessage('Post ID is required')
    .isMongoId()
    .withMessage('Invalid post ID format')
];

/**
 * Validation chain for comment updates
 * Content field optional but must meet requirements if provided
 */
exports.validateCommentUpdate = [
  body('content')
    .optional()
    .trim()
    .isLength({ min: 5, max: 1000 })
    .withMessage('Content must be between 5 and 1000 characters')
    .escape(),

  body()
    .custom((value) => {
      const hasAtLeastOneField = Object.keys(value).length > 0;
      if (!hasAtLeastOneField) {
        throw new Error('At least one field must be provided for update');
      }
      return true;
    })
];

/**
 * Validation chain for MongoDB ObjectId parameters
 * Validates route parameters like :id, :postId, :commentId
 */
exports.validateObjectId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid ID format')
];

/**
 * Validation chain for postId parameter
 */
exports.validatePostId = [
  param('postId')
    .isMongoId()
    .withMessage('Invalid post ID format')
];

/**
 * Validation chain for commentId parameter
 */
exports.validateCommentId = [
  param('commentId')
    .isMongoId()
    .withMessage('Invalid comment ID format')
];

/**
 * Middleware to handle validation results
 * Checks for validation errors and returns formatted error response
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} 400 response with validation errors or calls next()
 */
exports.handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(err => ({
      field: err.path || err.param,
      message: err.msg,
      value: err.value
    }));

    logger.warn('Validation failed', {
      path: req.path,
      method: req.method,
      errors: formattedErrors
    });

    return res.status(400).json({
      success: false,
      errors: formattedErrors
    });
  }

  next();
};

/**
 * Convenience middleware that combines validation and error handling
 * Can be used as a single middleware in routes
 *
 * Usage: router.post('/posts', validate(validatePostCreation), controller)
 *
 * @param {Array} validations - Array of express-validator validation chains
 * @returns {Function} Middleware function
 */
exports.validate = (validations) => {
  return async (req, res, next) => {
    // Run all validations
    await Promise.all(validations.map(validation => validation.run(req)));

    // Check for errors
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const formattedErrors = errors.array().map(err => ({
        field: err.path || err.param,
        message: err.msg,
        value: err.value
      }));

      logger.warn('Validation failed', {
        path: req.path,
        method: req.method,
        errors: formattedErrors
      });

      return res.status(400).json({
        success: false,
        errors: formattedErrors
      });
    }

    next();
  };
};

/**
 * Export validator instance for compatibility
 */


const Validator = {
  validatePostCreation: exports.validatePostCreation,
  validatePostUpdate: exports.validatePostUpdate,
  validateCommentCreation: exports.validateCommentCreation,
  validateCommentUpdate: exports.validateCommentUpdate,
  validateObjectId: exports.validateObjectId,
  validatePostId: exports.validatePostId,
  validateCommentId: exports.validateCommentId,
  handleValidationErrors: exports.handleValidationErrors,
  validate: exports.validate
};

module.exports = { Validator };
