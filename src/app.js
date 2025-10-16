// File: src/app.js
// Generated: 2025-10-16 10:24:22 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_tpmau0s5gdul


const configureSecurityMiddleware = require('./middleware/security');


const express = require('express');


const logger = require('./utils/logger');


const morgan = require('morgan');


const rateLimiter = require('./middleware/rateLimiter');


const routes = require('./routes');

const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import middleware

// Import routes

// Import logger

// Initialize Express app


const app = express();

// ============================================================================
// 1. SECURITY MIDDLEWARE (MUST BE FIRST)
// ============================================================================

/**
 * Apply security middleware
 * - helmet: Security headers
 * - cors: Cross-origin resource sharing
 * - mongoSanitize: NoSQL injection prevention
 * - hpp: HTTP parameter pollution prevention
 */
configureSecurityMiddleware(app);

// ============================================================================
// 2. BODY PARSERS
// ============================================================================

/**
 * Parse JSON request bodies
 * Limit payload size to prevent large body attacks
 */
app.use(express.json({ limit: '10mb' }));

/**
 * Parse URL-encoded request bodies
 * Extended true allows for rich objects and arrays
 */
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ============================================================================
// 3. HTTP REQUEST LOGGING
// ============================================================================

/**
 * Morgan HTTP request logger
 * Uses 'combined' format in production, 'dev' format in development
 * Streams logs to Winston logger instead of console
 */


const morganFormat = process.env.NODE_ENV === 'production' ? 'combined' : 'dev';

app.use(morgan(morganFormat, {
  stream: {
    write: (message) => {
      // Remove trailing newline from Morgan output
      logger.info(message.trim());
    }
  },
  // Skip logging for health check endpoint to reduce noise
  skip: (req) => req.url === '/health'
}));

// ============================================================================
// 4. RATE LIMITING
// ============================================================================

/**
 * Apply rate limiting to all routes
 * Prevents abuse and brute force attacks
 * Configuration loaded from environment variables
 */
app.use(rateLimiter);

// ============================================================================
// 5. HEALTH CHECK ENDPOINT
// ============================================================================

/**
 * Health check endpoint
 * Used by monitoring tools and load balancers
 * Returns 200 OK with timestamp
 */
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// ============================================================================
// 6. API ROUTES
// ============================================================================

/**
 * Mount all API routes under /api prefix
 * Routes are defined in src/routes/index.js
 */
app.use('/api', routes);

// ============================================================================
// 7. 404 HANDLER (MUST BE BEFORE ERROR HANDLER)
// ============================================================================

/**
 * Handle undefined routes
 * Catches all requests that don't match any route
 * Passes to error handler with 404 status
 */
app.use(notFound);

// ============================================================================
// 8. GLOBAL ERROR HANDLER (MUST BE LAST)
// ============================================================================

/**
 * Centralized error handling middleware
 * Catches all errors from routes and middleware
 * Formats error responses consistently
 * Logs errors with Winston
 * MUST BE THE LAST MIDDLEWARE
 */
app.use(errorHandler);

// ============================================================================
// EXPORT APP (DO NOT START SERVER HERE)
// ============================================================================

/**
 * Export the Express app instance
 * Server startup is handled in src/server.js
 * This allows for easier testing and separation of concerns
 */
module.exports = app;
