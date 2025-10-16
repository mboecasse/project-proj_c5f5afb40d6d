// File: src/routes/postRoutes.js
// Generated: 2025-10-16 10:22:18 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_17sygld910kf


const express = require('express');

const { Validator } = require('../middleware/validator');

const { getPosts, getPostById, createPost, updatePost, deletePost } = require('../controllers/postController');

async * - DELETE /:id    - Delete post
 */


const router = express.Router();

// Initialize validator instance


const validator = new Validator();

/**
 * GET /
 * Retrieve all posts
 */
router.get('/', getPosts);

/**
 * GET /:id
 * Retrieve a single post by ID
 */
router.get('/:id', validator.validateId(), getPostById);

/**
 * POST /
 * Create a new post
 * Applies validation middleware before controller
 */
router.post('/', validator.validatePostCreation(), createPost);

/**
 * PUT /:id
 * Update an existing post
 * Applies validation middleware before controller
 */
router.put('/:id', validator.validatePostUpdate(), updatePost);

/**
 * DELETE /:id
 * Delete a post by ID
 */
router.delete('/:id', validator.validateId(), deletePost);

module.exports = router;
