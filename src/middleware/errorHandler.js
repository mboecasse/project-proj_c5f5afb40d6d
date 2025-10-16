// File: src/middleware/errorHandler.js
// Generated: 2025-10-16 10:22:57 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_ihkl4u0h0o68


const logger = require('../utils/logger');

/**
 * Custom AppError class for operational errors
 * @class AppError
 * @extends Error
 */
class AppError extends Error {
  /**
   * Create an AppError
   * @param {string} message - Error message
   * @param {number} statusCode - HTTP status code
   */
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Handle Mongoose Validation Errors
 * @param {Error} err - Mongoose ValidationError
 * @returns {Object} Formatted error object
 */


const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map(e => e.message);
  const message = `Validation Error: ${errors.join(', ')}`;
  return { message, statusCode: 400 };
};

/**
 * Handle Mongoose Cast Errors (Invalid ObjectId)
 * @param {Error} err - Mongoose CastError
 * @returns {Object} Formatted error object
 */


const handleCastError = (err) => {
  const message = `Invalid ${err.path}: [REDACTED]`;
  return { message, statusCode: 400 };
};

/**
 * Handle Mongoose Duplicate Key Errors
 * @param {Error} err - MongoDB E11000 error
 * @returns {Object} Formatted error object
 */


const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyPattern)[0];
  const message = `Duplicate value for field '${field}'. Please use another value.`;
  return { message, statusCode: 409 };
};

/**
 * Handle JWT Errors
 * @param {Error} err - JWT error
 * @returns {Object} Formatted error object
 */


const handleJWTError = () => {
  return { message: 'Invalid token. Please log in again.', statusCode: 401 };
};

/**
 * Handle JWT Expired Errors
 * @param {Error} err - JWT expired error
 * @returns {Object} Formatted error object
 */


const handleJWTExpiredError = () => {
  return { message: 'Your token has expired. Please log in again.', statusCode: 401 };
};

/**
 * Sanitize error message for production
 * @param {string} message - Original error message
 * @returns {string} Sanitized message
 */


const sanitizeErrorMessage = (message) => {
  // Remove sensitive information from error messages
  const sensitivePatterns = [
    /password[^\s]*/gi,
    /token[^\s]*/gi,
    /secret[^\s]*/gi,
    /api[_-]?key[^\s]*/gi,
    /authorization[^\s]*/gi,
    /bearer\s+[^\s]+/gi,
    /key[=:]\s*[^\s,}]+/gi
  ];

  let sanitized = message;
  sensitivePatterns.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  });

  return sanitized;
};

/**
 * Sanitize request body for logging
 * @param {Object} body - Request body
 * @returns {Object} Sanitized body
 */


const sanitizeBody = (body) => {
  if (!body || typeof body !== 'object') return body;

  const sensitiveFields = ['password', 'token', 'secret', 'apiKey', 'api_key', 'authorization', 'creditCard', 'ssn'];
  const sanitized = { ...body };

  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });

  return sanitized;
};

/**
 * Global error handling middleware
 * Catches all errors, logs them, and returns consistent error responses
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */


const errorHandler = (err, req, res, next) => {
  // Create error object with default values
  let error = {
    message: err.message || 'Server Error',
    statusCode: err.statusCode || 500,
    isOperational: err.isOperational || false
  };

  // Sanitize error message before logging
  const sanitizedMessage = sanitizeErrorMessage(err.message || 'Server Error');

  // Log error with context (sanitized)
  const logLevel = error.statusCode >= 500 ? 'error' : 'warn';
  logger[logLevel](`${err.name || 'Error'}: ${sanitizedMessage}`, {
    statusCode: error.statusCode,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userId: req.userId || req.user?._id,
    body: sanitizeBody(req.body),
    params: req.params,
    query: req.query
  });

  // Handle specific Mongoose errors
  if (err.name === 'ValidationError') {
    const handled = handleValidationError(err);
    error.message = handled.message;
    error.statusCode = handled.statusCode;
  }

  if (err.name === 'CastError') {
    const handled = handleCastError(err);
    error.message = handled.message;
    error.statusCode = handled.statusCode;
  }

  // Handle MongoDB duplicate key error
  if (err.code === 11000) {
    const handled = handleDuplicateKeyError(err);
    error.message = handled.message;
    error.statusCode = handled.statusCode;
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    const handled = handleJWTError();
    error.message = handled.message;
    error.statusCode = handled.statusCode;
  }

  if (err.name === 'TokenExpiredError') {
    const handled = handleJWTExpiredError();
    error.message = handled.message;
    error.statusCode = handled.statusCode;
  }

  // Sanitize error message
  error.message = sanitizeErrorMessage(error.message);

  // Return generic message for 5xx errors in production
  if (process.env.NODE_ENV === 'production' && error.statusCode >= 500) {
    error.message = 'An internal server error occurred. Please try again later.';
  }

  // Build response object
  const response = {
    success: false,
    error: {
      message: error.message,
      statusCode: error.statusCode
    }
  };

  // Include limited details in development (no sensitive data)
  if (process.env.NODE_ENV === 'development') {
    response.error.stack = err.stack;
    response.error.name = err.name;
  }

  // Send error response
  res.status(error.statusCode).json(response);
};

/**
 * 404 Not Found handler
 * Handles requests to undefined routes
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 */


const notFound = (req, res, next) => {
  const message = `Route not found: ${req.method} ${req.originalUrl}`;

  logger.warn('404 Not Found', {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip
  });

  const error = new AppError(message, 404);
  next(error);
};

/**
 * Async handler wrapper to catch errors in async route handlers
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Wrapped function with error handling
 */


const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = {
  errorHandler,
  notFound,
  AppError,
  asyncHandler
};
