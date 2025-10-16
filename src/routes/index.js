// File: src/routes/index.js
// Generated: 2025-10-16 10:20:23 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_svyby7wfg5q8


const express = require('express');


const router = express.Router();


let postRoutes, commentRoutes, healthRoutes;

let logger;

// Safely import logger
try {
  logger = require('../utils/logger');
} catch (error) {
  console.error('Failed to load logger:', error.message);
  logger = {
    info: () => {},
    error: () => {},
    warn: () => {},
    debug: () => {}
  };
}

// Import route modules with error handling
try {
  postRoutes = require('./postRoutes');
} catch (error) {
  logger.error('Failed to load postRoutes:', error.message);
  postRoutes = express.Router();
  postRoutes.use((req, res) => res.status(503).json({ error: 'Posts service unavailable' }));
}

try {
  commentRoutes = require('./commentRoutes');
} catch (error) {
  logger.error('Failed to load commentRoutes:', error.message);
  commentRoutes = express.Router();
  commentRoutes.use((req, res) => res.status(503).json({ error: 'Comments service unavailable' }));
}

try {
  healthRoutes = require('./healthRoutes');
} catch (error) {
  logger.error('Failed to load healthRoutes:', error.message);
  healthRoutes = express.Router();
  healthRoutes.get('/', (req, res) => res.status(200).json({ status: 'ok', warning: 'Health route module failed to load' }));
}

/**
 * Validate that a module is a valid Express router
 */


function isValidRouter(module) {
  return module && typeof module === 'function' && typeof module.use === 'function';
}

/**
 * Mount route modules with prefixes
 * Routes are mounted in order: health check first, then versioned API routes
 */

// Health check route (unversioned, public)
if (isValidRouter(healthRoutes)) {
  router.use('/health', healthRoutes);
} else {
  logger.warn('healthRoutes is not a valid router, skipping mount');
  router.get('/health', (req, res) => res.status(200).json({ status: 'ok', warning: 'Health route invalid' }));
}

// API v1 routes (versioned)
if (isValidRouter(postRoutes)) {
  router.use('/api/v1/posts', postRoutes);
} else {
  logger.warn('postRoutes is not a valid router, skipping mount');
  router.use('/api/v1/posts', (req, res) => res.status(503).json({ error: 'Posts service unavailable' }));
}

if (isValidRouter(commentRoutes)) {
  router.use('/api/v1/comments', commentRoutes);
} else {
  logger.warn('commentRoutes is not a valid router, skipping mount');
  router.use('/api/v1/comments', (req, res) => res.status(503).json({ error: 'Comments service unavailable' }));
}

// Defer logging to route initialization
router.use((req, res, next) => {
  if (!router._loggedRoutes) {
    try {
      logger.info('Routes mounted successfully', {
        routes: [
          '/health',
          '/api/v1/posts',
          '/api/v1/comments'
        ]
      });
      router._loggedRoutes = true;
    } catch (error) {
      console.error('Failed to log routes:', error.message);
    }
  }
  next();
});

module.exports = router;
