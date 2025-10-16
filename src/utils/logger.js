// File: src/utils/logger.js
// Generated: 2025-10-16 10:21:03 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_loybnnkdpmfx


const fs = require('fs').promises;


const fsSync = require('fs');


const path = require('path');


const winston = require('winston');

async * - All files import from here - NO console.log anywhere
 *
 * Usage in other files:
 *   const logger = require('./utils/logger');
 *   logger.info('Message', { metadata });
 *   logger.error('Error', { error: err.message });
 */

// Ensure logs directory exists asynchronously


const logsDir = path.join(__dirname, '../../logs');


const initPromise = (async () => {
  try {
    await fs.mkdir(logsDir, { recursive: true });
  } catch (err) {
    // Directory might already exist or creation failed
    if (err.code !== 'EEXIST') {
      console.error('Failed to create logs directory:', err);
    }
  }
})();

// Fallback synchronous check for immediate use
if (!fsSync.existsSync(logsDir)) {
  try {
    fsSync.mkdirSync(logsDir, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') {
      console.error('Failed to create logs directory synchronously:', err);
    }
  }
}

/**
 * Custom format for adding context to logs
 */


const customFormat = winston.format.printf(({ timestamp, level, message, ...meta }) => {
  let metaString = '';

  // Format metadata
  if (Object.keys(meta).length > 0) {
    // Remove empty objects
    const cleanMeta = Object.keys(meta).reduce((acc, key) => {
      if (meta[key] !== undefined && meta[key] !== null && meta[key] !== '') {
        acc[key] = meta[key];
      }
      return acc;
    }, {});

    if (Object.keys(cleanMeta).length > 0) {
      metaString = JSON.stringify(cleanMeta);
    }
  }

  return `${timestamp} [${level}]: ${message} ${metaString}`;
});

/**
 * JSON format for file logs (production)
 * Includes timestamp, level, message, and all metadata
 */


const jsonFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

/**
 * Console format for development
 * Colorized output with human-readable format
 */


const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  customFormat
);

/**
 * Determine log level based on environment
 * - development: debug (most verbose)
 * - test: error (minimal logging)
 * - production: info (standard logging)
 */


const getLogLevel = () => {
  const env = process.env.NODE_ENV || 'development';

  if (env === 'test') {
    return 'error';
  }

  if (env === 'production') {
    return 'info';
  }

  return 'debug';
};

/**
 * Create Winston logger instance
 * Single instance used throughout the application
 */


const logger = winston.createLogger({
  level: getLogLevel(),
  format: jsonFormat,
  defaultMeta: { service: 'blog-api' },
  transports: [
    // Error log - only errors
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      tailable: true
    }),

    // Combined log - all logs
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
      tailable: true
    })
  ],

  // Handle exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'exceptions.log'),
      maxsize: 5242880,
      maxFiles: 5
    })
  ],

  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'rejections.log'),
      maxsize: 5242880,
      maxFiles: 5
    })
  ],

  // Don't exit on handled exceptions
  exitOnError: false
});

/**
 * Add console transport for non-production environments
 * Provides colorized, human-readable output during development
 */
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: consoleFormat,
    handleExceptions: true,
    handleRejections: true
  }));
}

/**
 * Stream object for Morgan HTTP logger integration
 * Allows Morgan to write HTTP logs through Winston
 *
 * Usage in app.js:
 *   const morgan = require('morgan');
 *   app.use(morgan('combined', { stream: logger.stream }));
 */
logger.stream = {
  write: (message) => {
    // Remove trailing newline from Morgan
    logger.info(message.trim());
  }
};

/**
 * Helper method to log with additional context
 * Useful for adding request context to logs
 *
 * @param {string} level - Log level (info, error, warn, debug)
 * @param {string} message - Log message
 * @param {Object} meta - Additional metadata
 */
logger.logWithContext = (level, message, meta = {}) => {
  logger.log(level, message, meta);
};

/**
 * Helper method to sanitize sensitive data before logging
 * Removes passwords, tokens, and other sensitive fields
 * Handles nested objects and arrays recursively
 *
 * @param {*} data - Data to sanitize
 * @returns {*} Sanitized data
 */
logger.sanitize = (data) => {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const sensitiveFields = ['password', 'token', 'accessToken', 'refreshToken', 'secret', 'apiKey'];

  // Handle arrays
  if (Array.isArray(data)) {
    return data.map(item => logger.sanitize(item));
  }

  // Handle objects - deep copy and recursively sanitize
  const sanitized = {};

  for (const key in data) {
    if (data.hasOwnProperty(key)) {
      // Check if field is sensitive
      if (sensitiveFields.includes(key)) {
        sanitized[key] = '[REDACTED]';
      } else if (data[key] && typeof data[key] === 'object') {
        // Recursively sanitize nested objects and arrays
        sanitized[key] = logger.sanitize(data[key]);
      } else {
        sanitized[key] = data[key];
      }
    }
  }

  return sanitized;
};

module.exports = logger;
