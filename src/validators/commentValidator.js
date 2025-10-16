// File: src/validators/commentValidator.js
// Generated: 2025-10-16 10:20:59 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_d4a11l5j4g14


const logger = require('../utils/logger');

const { body, param, validationResult } = require('express-validator');

async * and prevent invalid data from reaching the database layer.
 *
 * @module validators/commentValidator
 */

/**
 * Helper middleware to check validation results
 * Aggregates validation errors and returns them in a consistent format
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object|void} Returns error response or calls next()
 */


const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => ({
      field: err.param,
      message: err.msg
    }));

    logger.warn('Validation failed', {
      path: req.path,
      errors: errorMessages
    });

    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      errors: errorMessages
    });
  }

  return next();
};

/**
 * Validation rules for creating a new comment
 *
 * Validates:
 * - postId: Required, must be a valid MongoDB ObjectId
 * - author: Required, 2-50 characters, trimmed and sanitized
 * - content: Required, 1-1000 characters, trimmed and sanitized
 * - email: Required, valid email format, normalized
 *
 * @type {Array<ValidationChain>}
 */


const validateCreateComment = [
  body('postId')
    .trim()
    .notEmpty()
    .withMessage('Post ID is required')
    .isMongoId()
    .withMessage('Invalid post ID format - must be a valid MongoDB ObjectId'),

  body('author')
    .trim()
    .notEmpty()
    .withMessage('Author name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Author name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Author name can only contain letters, spaces, hyphens, and apostrophes')
    .escape(),

  body('content')
    .trim()
    .notEmpty()
    .withMessage('Comment content is required')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment content must be between 1 and 1000 characters')
    .escape(),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail()
    .isLength({ max: 100 })
    .withMessage('Email must not exceed 100 characters'),

  handleValidationErrors
];

/**
 * Validation rules for updating an existing comment
 *
 * Validates:
 * - author: Optional, 2-50 characters if provided, trimmed and sanitized
 * - content: Optional, 1-1000 characters if provided, trimmed and sanitized
 * - email: Optional, valid email format if provided, normalized
 * - Ensures at least one field is provided for update
 *
 * @type {Array<ValidationChain>}
 */


const validateUpdateComment = [
  body('author')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Author name cannot be empty if provided')
    .isLength({ min: 2, max: 50 })
    .withMessage('Author name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Author name can only contain letters, spaces, hyphens, and apostrophes')
    .escape(),

  body('content')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Comment content cannot be empty if provided')
    .isLength({ min: 1, max: 1000 })
    .withMessage('Comment content must be between 1 and 1000 characters')
    .escape(),

  body('email')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Email cannot be empty if provided')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail()
    .isLength({ max: 100 })
    .withMessage('Email must not exceed 100 characters'),

  body()
    .custom((value, { req }) => {
      const hasAuthor = req.body.author !== undefined && req.body.author !== null;
      const hasContent = req.body.content !== undefined && req.body.content !== null;
      const hasEmail = req.body.email !== undefined && req.body.email !== null;

      if (!hasAuthor && !hasContent && !hasEmail) {
        throw new Error('At least one field (author, content, or email) must be provided for update');
      }

      return true;
    }),

  handleValidationErrors
];

/**
 * Validation rules for comment ID parameter
 *
 * Validates:
 * - id: Required, must be a valid MongoDB ObjectId
 *
 * Used in routes that require a comment ID in the URL parameters
 * (e.g., GET /comments/:id, PUT /comments/:id, DELETE /comments/:id)
 *
 * @type {Array<ValidationChain>}
 */


const validateCommentId = [
  param('id')
    .trim()
    .notEmpty()
    .withMessage('Comment ID is required')
    .isMongoId()
    .withMessage('Invalid comment ID format - must be a valid MongoDB ObjectId'),

  handleValidationErrors
];

/**
 * Validation rules for post ID parameter
 *
 * Validates:
 * - postId: Required, must be a valid MongoDB ObjectId
 *
 * Used in routes that require a post ID in the URL parameters
 * (e.g., POST /posts/:postId/comments, GET /posts/:postId/comments)
 *
 * @type {Array<ValidationChain>}
 */


const validatePostId = [
  param('postId')
    .trim()
    .notEmpty()
    .withMessage('Post ID is required')
    .isMongoId()
    .withMessage('Invalid post ID format - must be a valid MongoDB ObjectId'),

  handleValidationErrors
];

module.exports = {
  validateCreateComment,
  validateUpdateComment,
  validateCommentId,
  validatePostId
};
