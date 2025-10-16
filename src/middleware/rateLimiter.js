// File: src/middleware/rateLimiter.js
// Generated: 2025-10-16 10:22:59 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_25t1xko4sxv8


const config = require('../config/env');


const rateLimit = require('express-rate-limit');

async * Protects API endpoints from abuse by limiting requests per IP address.
 * Configuration is loaded from environment variables for flexibility.
 *
 * @module middleware/rateLimiter
 */

/**
 * Calculate human-readable retry time from milliseconds
 *
 * @param {number} windowMs - Time window in milliseconds
 * @returns {string} Human-readable time format
 */


function getRetryAfterMessage(windowMs) {
  const minutes = Math.ceil(windowMs / 60000);
  const hours = Math.ceil(windowMs / 3600000);

  if (minutes < 60) {
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  }
  return `${hours} hour${hours !== 1 ? 's' : ''}`;
}

/**
 * Default rate limit configuration values
 * Used as fallback when environment variables are not set
 */


const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes


const DEFAULT_MAX_REQUESTS = 100; // 100 requests per window

/**
 * Rate limiter configuration
 * Reads from environment variables with sensible defaults
 */


const windowMs = config.rateLimit.windowMs || DEFAULT_WINDOW_MS;


const maxRequests = config.rateLimit.max || DEFAULT_MAX_REQUESTS;

/**
 * Secure key generator that handles proxied requests
 * Extracts real IP address considering proxy headers
 *
 * @param {Object} req - Express request object
 * @returns {string} Client IP address
 */


function getClientIp(req) {
  // If behind a trusted proxy, use X-Forwarded-For
  if (Property does not exist in config && req.headers['x-forwarded-for']) {
    // Get the first IP in the chain (original client)
    const forwardedIps = req.headers['x-forwarded-for'].split(',');
    return forwardedIps[0].trim();
  }

  // Fallback to direct connection IP
  return req.ip || req.connection.remoteAddress || 'unknown';
}

/**
 * Custom handler for rate limit exceeded responses
 * Provides consistent error format with retry information
 *
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */


const rateLimitHandler = (req, res) => {
  const retryAfter = getRetryAfterMessage(windowMs);

  res.status(429).json({
    success: false,
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: retryAfter,
    limit: maxRequests,
    windowMs: windowMs
  });
};

/**
 * Main rate limiter middleware
 * Applies rate limiting based on IP address
 *
 * Configuration:
 * - windowMs: Time window for rate limiting (from env or 15 minutes default)
 * - max: Maximum number of requests per window (from env or 100 default)
 * - standardHeaders: Returns rate limit info in RateLimit-* headers
 * - legacyHeaders: Disables deprecated X-RateLimit-* headers
 * - handler: Custom response handler for exceeded limits
 * - skipSuccessfulRequests: false - counts all requests
 * - skipFailedRequests: false - counts all requests
 *
 * Headers set:
 * - RateLimit-Limit: Maximum requests allowed
 * - RateLimit-Remaining: Requests remaining in current window
 * - RateLimit-Reset: Time when the rate limit resets
 */


const rateLimiter = rateLimit({
  windowMs: windowMs,
  max: maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
  // Use secure IP address extraction as the key for rate limiting
  keyGenerator: getClientIp,
  // Skip rate limiting for certain conditions if needed
  skip: (req) => {
    // Can be extended to skip certain IPs or routes
    // For now, apply to all requests
    return false;
  }
});

/**
 * Strict rate limiter for sensitive endpoints (e.g., authentication)
 * More restrictive limits to prevent brute force attacks
 */


const strictRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Only 5 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      error: 'Too many attempts from this IP, please try again later.',
      retryAfter: '15 minutes'
    });
  },
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
  keyGenerator: getClientIp
});

/**
 * Lenient rate limiter for read-only operations
 * Higher limits for GET requests that don't modify data
 */


const lenientRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500, // 500 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
  skipSuccessfulRequests: false,
  skipFailedRequests: false,
  keyGenerator: getClientIp
});

/**
 * Factory function to create custom rate limiters
 * Useful for creating specialized limiters for specific routes
 *
 * @param {Object} options - Rate limiter configuration options
 * @param {number} options.windowMs - Time window in milliseconds
 * @param {number} options.max - Maximum requests per window
 * @param {string} options.message - Custom error message
 * @returns {Function} Configured rate limiter middleware
 */


function createRateLimiter(options = {}) {
  const {
    windowMs: customWindowMs = DEFAULT_WINDOW_MS,
    max: customMax = DEFAULT_MAX_REQUESTS,
    message = 'Too many requests from this IP, please try again later.'
  } = options;

  return rateLimit({
    windowMs: customWindowMs,
    max: customMax,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      const retryAfter = getRetryAfterMessage(customWindowMs);
      res.status(429).json({
        success: false,
        error: message,
        retryAfter: retryAfter
      });
    },
    keyGenerator: getClientIp
  });
}

// Export the rate limiters
module.exports = rateLimiter;
module.exports.strictRateLimiter = strictRateLimiter;
module.exports.lenientRateLimiter = lenientRateLimiter;
module.exports.createRateLimiter = createRateLimiter;
