// File: src/middleware/security.js
// Generated: 2025-10-16 10:20:40 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_46f89o1qwioh


const cors = require('cors');


const helmet = require('helmet');


const hpp = require('hpp');


const logger = require('../utils/logger');


const mongoSanitize = require('express-mongo-sanitize');

/**
 * Configure and apply security middleware to Express app
 *
 * @param {Express.Application} app - Express application instance
 */


const configureSecurityMiddleware = (app) => {
  try {
    // Environment configuration
    const isDevelopment = process.env.NODE_ENV === 'development';
    const allowedOrigins = process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
      : ['http://localhost:3000', 'http://localhost:3001'];

    // ============================================================================
    // 1. HELMET - Security Headers
    // ============================================================================

    /**
     * Helmet configuration for API
     * - Disables contentSecurityPolicy for API flexibility
     * - Allows cross-origin resource sharing for API endpoints
     * - Enables other security headers (XSS protection, frameguard, etc.)
     */
    const helmetConfig = helmet({
      contentSecurityPolicy: false, // Disabled for API - not serving HTML
      crossOriginEmbedderPolicy: false, // Allow embedding for API responses
      crossOriginResourcePolicy: { policy: 'cross-origin' } // Allow cross-origin requests
    });

    app.use(helmetConfig);
    logger.info('Helmet security headers configured');

    // ============================================================================
    // 2. CORS - Cross-Origin Resource Sharing
    // ============================================================================

    /**
     * CORS configuration
     * - Development: Allow all origins for easier testing
     * - Production: Strict whitelist of allowed origins
     * - Credentials: Enabled for cookie/auth header support
     * - Methods: Standard REST methods
     */
    const corsOptions = {
      origin: function (origin, callback) {
        // Development mode - allow all origins
        if (isDevelopment) {
          return callback(null, true);
        }

        // Allow requests with no origin only in development (mobile apps, Postman, etc.)
        if (!origin) {
          logger.warn('CORS request with no origin blocked in production');
          return callback(new Error('Not allowed by CORS'));
        }

        // Production mode - check whitelist
        if (allowedOrigins.indexOf(origin) !== -1) {
          callback(null, true);
        } else {
          logger.warn('CORS request blocked', { origin });
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true, // Allow cookies and authorization headers
      optionsSuccessStatus: 200, // Some legacy browsers choke on 204
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      exposedHeaders: ['Content-Range', 'X-Content-Range'],
      maxAge: 86400 // Cache preflight requests for 24 hours
    };

    app.use(cors(corsOptions));
    logger.info('CORS configured', {
      mode: isDevelopment ? 'development' : 'production',
      allowedOrigins: isDevelopment ? 'all' : allowedOrigins
    });

    // ============================================================================
    // 3. MONGO SANITIZE - NoSQL Injection Prevention
    // ============================================================================

    /**
     * MongoDB sanitization configuration
     * - Removes MongoDB operators ($, .) from user input
     * - Prevents NoSQL injection attacks
     * - Replaces prohibited characters with underscore
     * - Logs sanitization events for security monitoring
     */
    const mongoSanitizeConfig = {
      replaceWith: '_', // Replace prohibited characters with underscore
      onSanitize: ({ req, key }) => {
        logger.warn('Request data sanitized - potential NoSQL injection attempt', {
          path: req.path,
          method: req.method,
          sanitizedKey: key,
          ip: req.ip
        });
      }
    };

    app.use(mongoSanitize(mongoSanitizeConfig));
    logger.info('MongoDB sanitization configured');

    // ============================================================================
    // 4. HPP - HTTP Parameter Pollution Protection
    // ============================================================================

    /**
     * HPP configuration
     * - Protects against parameter pollution attacks
     * - Whitelist parameters that legitimately need to be arrays
     * - For blog API: tags and categories can be arrays for filtering
     */
    const hppConfig = {
      whitelist: [
        'tags',        // Allow multiple tags for post filtering
        'categories',  // Allow multiple categories for post filtering
        'sort',        // Allow multiple sort criteria
        'fields'       // Allow multiple field selections
      ]
    };

    app.use(hpp(hppConfig));
    logger.info('HPP protection configured', { whitelist: hppConfig.whitelist });

    // ============================================================================
    // Security Configuration Summary
    // ============================================================================

    logger.info('All security middleware configured successfully', {
      helmet: true,
      cors: true,
      mongoSanitize: true,
      hpp: true,
      environment: process.env.NODE_ENV || 'development'
    });

  } catch (error) {
    logger.error('Failed to configure security middleware', {
      error: error.message,
      stack: error.stack
    });
    throw error;
  }
};

module.exports = configureSecurityMiddleware;
