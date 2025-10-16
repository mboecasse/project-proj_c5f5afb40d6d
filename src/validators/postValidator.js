// File: src/validators/postValidator.js
// Generated: 2025-10-16 10:20:25 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_l6e4vpyaei9i


const { body, param, validationResult } = require('express-validator');

/**
 * Validation rules for creating a new post
 *
 * Validates:
 * - title: Required, 3-200 characters, trimmed
 * - content: Required, minimum 10 characters, trimmed
 *
 * @type {Array}
 */


const validateCreatePost = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  body('content')
    .trim()
    .notEmpty().withMessage('Content is required')
    .isLength({ min: 10 }).withMessage('Content must be at least 10 characters long'),
];

/**
 * Validation rules for updating an existing post
 *
 * Validates (all fields optional, but at least one required):
 * - title: If provided, 3-200 characters, trimmed
 * - content: If provided, minimum 10 characters, trimmed
 *
 * @type {Array}
 */


const validateUpdatePost = [
  body('title')
    .optional()
    .trim()
    .notEmpty().withMessage('Title cannot be empty if provided')
    .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters'),
  body('content')
    .optional()
    .trim()
    .notEmpty().withMessage('Content cannot be empty if provided')
    .isLength({ min: 10 }).withMessage('Content must be at least 10 characters long'),
  body().custom((value, { req }) => {
    if (!req.body.title && !req.body.content) {
      throw new Error('At least one field (title or content) must be provided');
    }
    return true;
  }),
];

/**
 * Validation rules for post ID parameter
 *
 * Validates:
 * - id: Required, valid MongoDB ObjectId format (24 hex characters)
 *
 * @type {Array}
 */


const validatePostId = [
  param('id')
    .trim()
    .notEmpty().withMessage('Post ID is required')
    .isMongoId().withMessage('Invalid post ID format'),
];

/**
 * Middleware to handle validation errors
 *
 * Checks validation results and returns 400 error with formatted error messages
 * if validation fails. Calls next() if validation passes.
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} JSON response with validation errors or calls next()
 */


const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

module.exports = {
  validateCreatePost,
  validateUpdatePost,
  validatePostId,
  handleValidationErrors,
};
