// File: src/controllers/postController.js
// Generated: 2025-10-16 10:26:21 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_wz8ovm98ba5b


const Comment = require('../models/Comment');


const Post = require('../models/Post');


const logger = require('../utils/logger');


const mongoose = require('mongoose');

/**
 * Get all posts with pagination, filtering, and sorting
 * @route GET /api/posts
 * @query {number} page - Page number (default: 1)
 * @query {number} limit - Items per page (default: 10)
 * @query {string} sortBy - Field to sort by (default: createdAt)
 * @query {string} sortOrder - Sort order: asc or desc (default: desc)
 * @query {string} author - Filter by author name
 * @query {string} status - Filter by status (draft/published)
 */


const getPosts = async (req, res, next) => {
  try {
    logger.info('Fetching all posts with filters', { query: req.query });

    // Extract query parameters with defaults
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    // Validate pagination parameters
    if (page < 1 || limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        error: 'Invalid pagination parameters. Page must be >= 1, limit must be between 1 and 100'
      });
    }

    // Validate sortBy parameter to prevent NoSQL injection
    const allowedSortFields = ['createdAt', 'updatedAt', 'title', 'author', 'status'];
    if (!allowedSortFields.includes(sortBy)) {
      return res.status(400).json({
        success: false,
        error: `Invalid sortBy field. Allowed fields: ${allowedSortFields.join(', ')}`
      });
    }

    // Build filter object
    const filter = {};
    if (req.query.author) {
      filter.author = { $regex: req.query.author, $options: 'i' };
    }
    if (req.query.status) {
      filter.status = req.query.status;
    }

    // Calculate skip for pagination
    const skip = (page - 1) * limit;

    // Query with pagination and sorting
    const posts = await Post.find(filter)
      .sort({ [sortBy]: sortOrder })
      .skip(skip)
      .limit(limit)
      .select('-__v');

    const total = await Post.countDocuments(filter);

    logger.info('Successfully fetched posts', {
      count: posts.length,
      total,
      page,
      limit
    });

    res.status(200).json({
      success: true,
      data: posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasMore: page * limit < total
      }
    });
  } catch (error) {
    logger.error('Error fetching posts', { error: error.message, stack: error.stack });
    next(error);
  }
};

/**
 * Get post by ID
 * @route GET /api/posts/:id
 * @param {string} id - Post ID
 */


const getPostById = async (req, res, next) => {
  try {
    const { id } = req.params;

    logger.info('Fetching post by ID', { postId: id });

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      logger.warn('Invalid post ID format', { postId: id });
      return res.status(400).json({
        success: false,
        error: 'Invalid post ID format'
      });
    }

    const post = await Post.findById(id).select('-__v');

    if (!post) {
      logger.warn('Post not found', { postId: id });
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    logger.info('Successfully fetched post', { postId: id });

    res.status(200).json({
      success: true,
      data: post
    });
  } catch (error) {
    logger.error('Error fetching post by ID', {
      postId: req.params.id,
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
};

/**
 * Create new post
 * @route POST /api/posts
 * @body {string} title - Post title (required)
 * @body {string} content - Post content (required)
 * @body {string} author - Post author (required)
 * @body {string} status - Post status (draft/published, default: draft)
 */


const createPost = async (req, res, next) => {
  try {
    const { title, content, author, status } = req.body;

    logger.info('Creating new post', { title, author });

    // Validate required fields
    if (!title || !content || !author) {
      logger.warn('Missing required fields for post creation', { title, content, author });
      return res.status(400).json({
        success: false,
        error: 'Title, content, and author are required'
      });
    }

    // Validate title length
    if (title.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: 'Title must be at least 3 characters long'
      });
    }

    // Validate content length
    if (content.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Content must be at least 10 characters long'
      });
    }

    // Validate status if provided
    if (status && !['draft', 'published'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Status must be either "draft" or "published"'
      });
    }

    const postData = {
      title: title.trim(),
      content: content.trim(),
      author: author.trim(),
      status: status || 'draft'
    };

    const post = await Post.create(postData);

    logger.info('Successfully created post', { postId: post._id, title: post.title });

    res.status(201).json({
      success: true,
      data: post,
      message: 'Post created successfully'
    });
  } catch (error) {
    logger.error('Error creating post', { error: error.message, stack: error.stack });
    next(error);
  }
};

/**
 * Update post by ID
 * @route PUT /api/posts/:id
 * @param {string} id - Post ID
 * @body {string} title - Post title
 * @body {string} content - Post content
 * @body {string} author - Post author
 * @body {string} status - Post status (draft/published)
 */


const updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    logger.info('Updating post', { postId: id, updates });

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      logger.warn('Invalid post ID format for update', { postId: id });
      return res.status(400).json({
        success: false,
        error: 'Invalid post ID format'
      });
    }

    // Check if post exists
    const existingPost = await Post.findById(id);
    if (!existingPost) {
      logger.warn('Post not found for update', { postId: id });
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Validate updates
    const allowedUpdates = ['title', 'content', 'author', 'status'];
    const updateKeys = Object.keys(updates);
    const isValidOperation = updateKeys.every(key => allowedUpdates.includes(key));

    if (!isValidOperation) {
      return res.status(400).json({
        success: false,
        error: 'Invalid updates. Allowed fields: title, content, author, status'
      });
    }

    // Validate title if provided
    if (updates.title && updates.title.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: 'Title must be at least 3 characters long'
      });
    }

    // Validate content if provided
    if (updates.content && updates.content.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Content must be at least 10 characters long'
      });
    }

    // Validate status if provided
    if (updates.status && !['draft', 'published'].includes(updates.status)) {
      return res.status(400).json({
        success: false,
        error: 'Status must be either "draft" or "published"'
      });
    }

    // Trim string fields
    if (updates.title) updates.title = updates.title.trim();
    if (updates.content) updates.content = updates.content.trim();
    if (updates.author) updates.author = updates.author.trim();

    const post = await Post.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).select('-__v');

    logger.info('Successfully updated post', { postId: id });

    res.status(200).json({
      success: true,
      data: post,
      message: 'Post updated successfully'
    });
  } catch (error) {
    logger.error('Error updating post', {
      postId: req.params.id,
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
};

/**
 * Delete post by ID (cascades to comments)
 * @route DELETE /api/posts/:id
 * @param {string} id - Post ID
 */


const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    logger.info('Deleting post', { postId: id });

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      logger.warn('Invalid post ID format for deletion', { postId: id });
      return res.status(400).json({
        success: false,
        error: 'Invalid post ID format'
      });
    }

    const post = await Post.findById(id);

    if (!post) {
      logger.warn('Post not found for deletion', { postId: id });
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Cascade delete comments
    const deletedComments = await Comment.deleteMany({ post: id });
    logger.info('Deleted associated comments', {
      postId: id,
      commentCount: deletedComments.deletedCount
    });

    await Post.findByIdAndDelete(id);

    logger.info('Successfully deleted post', {
      postId: id,
      commentsDeleted: deletedComments.deletedCount
    });

    res.status(200).json({
      success: true,
      message: 'Post and associated comments deleted successfully',
      data: {
        postId: id,
        commentsDeleted: deletedComments.deletedCount
      }
    });
  } catch (error) {
    logger.error('Error deleting post', {
      postId: req.params.id,
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
};

module.exports = {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost
};
