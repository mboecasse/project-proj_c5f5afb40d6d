// File: src/routes/commentRoutes.js
// Generated: 2025-10-16 10:22:25 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_bg9234nfhtb3


const express = require('express');


const logger = require('../utils/logger');

const { Validator } = require('../middleware/validator');

const { authenticate, authorize } = require('../middleware/auth');

const { rateLimiter } = require('../middleware/rateLimiter');

async * - DELETE /comments/:id - Delete comment
 */


const router = express.Router();

const {
  getComments,
  getCommentById,
  createComment,
  updateComment,
  deleteComment
} = require('../controllers/commentController');

// Initialize validator instance


const validator = new Validator();

/**
 * GET /posts/:postId/comments
 * Retrieve all comments for a specific post
 */
router.get('/posts/:postId/comments',
  validator.validatePostId(),
  validator.handleValidationErrors,
  getComments
);

/**
 * GET /comments/:id
 * Retrieve a single comment by ID
 */
router.get('/comments/:id',
  validator.validateCommentId(),
  validator.handleValidationErrors,
  getCommentById
);

/**
 * POST /posts/:postId/comments
 * Create a new comment on a post
 */
router.post('/posts/:postId/comments',
  authenticate,
  rateLimiter,
  validator.validatePostId(),
  validator.validateCommentCreation(),
  validator.handleValidationErrors,
  createComment
);

/**
 * PUT /comments/:id
 * Update an existing comment
 */
router.put('/comments/:id',
  authenticate,
  authorize('comment'),
  rateLimiter,
  validator.validateCommentId(),
  validator.validateCommentUpdate(),
  validator.handleValidationErrors,
  updateComment
);

/**
 * DELETE /comments/:id
 * Delete a comment
 */
router.delete('/comments/:id',
  authenticate,
  authorize('comment'),
  rateLimiter,
  validator.validateCommentId(),
  validator.handleValidationErrors,
  deleteComment
);

module.exports = router;
