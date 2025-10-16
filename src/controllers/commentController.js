// File: src/controllers/commentController.js
// Generated: 2025-10-16 10:23:08 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_qcbp9awr5lf9


const Comment = require('../models/Comment');


const Post = require('../models/Post');


const logger = require('../utils/logger');


const mongoose = require('mongoose');

/**
 * Validate if string is a valid MongoDB ObjectId
 * @param {string} id - ID to validate
 * @returns {boolean} - True if valid ObjectId
 */


const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

/**
 * Check if user is authorized to modify comment
 * @param {Object} comment - Comment document
 * @param {Object} req - Request object
 * @returns {boolean} - True if authorized
 */


const isAuthorized = (comment, req) => {
  // Check if user is authenticated and owns the comment
  if (!req.user) {
    return false;
  }

  // If comment has userId field, check against authenticated user
  if (comment.userId) {
    return comment.userId.toString() === req.user._id.toString();
  }

  // If comment uses email for identification, check against authenticated user email
  if (comment.email && req.user.email) {
    return comment.email === req.user.email;
  }

  // Admin override
  if (req.user.role === 'admin') {
    return true;
  }

  return false;
};

/**
 * Get comments by post ID with pagination
 * @route GET /api/posts/:postId/comments
 */
exports.getComments = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100); // Max 100 items per page
    const skip = (page - 1) * limit;

    // Validate postId
    if (!isValidObjectId(postId)) {
      logger.error('Invalid post ID format', { postId });
      return res.status(400).json({
        success: false,
        error: 'Invalid post ID format'
      });
    }

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      logger.error('Post not found', { postId });
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Fetch comments with pagination
    const comments = await Comment.find({ postId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination metadata
    const total = await Comment.countDocuments({ postId });
    const totalPages = Math.ceil(total / limit);

    logger.info('Fetched comments for post', {
      postId,
      count: comments.length,
      page,
      total
    });

    res.json({
      success: true,
      data: comments,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });
  } catch (error) {
    logger.error('Failed to fetch comments', {
      postId: req.params.postId,
      error: error.message
    });
    next(error);
  }
};

/**
 * Get comment by ID
 * @route GET /api/comments/:id
 */
exports.getCommentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate comment ID
    if (!isValidObjectId(id)) {
      logger.error('Invalid comment ID format', { commentId: id });
      return res.status(400).json({
        success: false,
        error: 'Invalid comment ID format'
      });
    }

    // Fetch comment and populate post title
    const comment = await Comment.findById(id)
      .populate('postId', 'title slug')
      .lean();

    if (!comment) {
      logger.error('Comment not found', { commentId: id });
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      });
    }

    logger.info('Fetched comment by ID', { commentId: id });

    res.json({
      success: true,
      data: comment
    });
  } catch (error) {
    logger.error('Failed to fetch comment', {
      commentId: req.params.id,
      error: error.message
    });
    next(error);
  }
};

/**
 * Create new comment
 * @route POST /api/posts/:postId/comments
 */
exports.createComment = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const { content, author, email } = req.body;

    // Validate postId
    if (!isValidObjectId(postId)) {
      logger.error('Invalid post ID format', { postId });
      return res.status(400).json({
        success: false,
        error: 'Invalid post ID format'
      });
    }

    // Validate required fields
    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Content is required and cannot be empty'
      });
    }

    if (!author || !author.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Author is required and cannot be empty'
      });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Email is required and cannot be empty'
      });
    }

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      logger.error('Post not found for comment creation', { postId });
      return res.status(404).json({
        success: false,
        error: 'Post not found'
      });
    }

    // Create comment with userId if authenticated
    const commentData = {
      postId,
      content: content.trim(),
      author: author.trim(),
      email: email.trim()
    };

    if (req.user) {
      commentData.userId = req.user._id;
    }

    const comment = await Comment.create(commentData);

    logger.info('Created new comment', {
      commentId: comment._id,
      postId,
      author: comment.author
    });

    res.status(201).json({
      success: true,
      data: comment,
      message: 'Comment created successfully'
    });
  } catch (error) {
    logger.error('Failed to create comment', {
      postId: req.params.postId,
      error: error.message
    });
    next(error);
  }
};

/**
 * Update comment
 * @route PUT /api/comments/:id
 */
exports.updateComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content, author } = req.body;

    // Validate comment ID
    if (!isValidObjectId(id)) {
      logger.error('Invalid comment ID format', { commentId: id });
      return res.status(400).json({
        success: false,
        error: 'Invalid comment ID format'
      });
    }

    // Validate at least one field to update
    if (!content && !author) {
      return res.status(400).json({
        success: false,
        error: 'At least one field (content or author) must be provided for update'
      });
    }

    // Find comment
    const comment = await Comment.findById(id);
    if (!comment) {
      logger.error('Comment not found for update', { commentId: id });
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      });
    }

    // Check authorization
    if (!isAuthorized(comment, req)) {
      logger.error('Unauthorized comment update attempt', {
        commentId: id,
        userId: req.user?._id
      });
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to update this comment'
      });
    }

    // Update fields
    if (content !== undefined) {
      const trimmedContent = content.trim();
      if (!trimmedContent) {
        return res.status(400).json({
          success: false,
          error: 'Content cannot be empty'
        });
      }
      comment.content = trimmedContent;
    }

    if (author !== undefined) {
      const trimmedAuthor = author.trim();
      if (!trimmedAuthor) {
        return res.status(400).json({
          success: false,
          error: 'Author cannot be empty'
        });
      }
      comment.author = trimmedAuthor;
    }

    // Save updated comment
    await comment.save();

    logger.info('Updated comment', {
      commentId: id,
      updatedFields: { content: !!content, author: !!author }
    });

    res.json({
      success: true,
      data: comment,
      message: 'Comment updated successfully'
    });
  } catch (error) {
    logger.error('Failed to update comment', {
      commentId: req.params.id,
      error: error.message
    });
    next(error);
  }
};

/**
 * Delete comment
 * @route DELETE /api/comments/:id
 */
exports.deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate comment ID
    if (!isValidObjectId(id)) {
      logger.error('Invalid comment ID format', { commentId: id });
      return res.status(400).json({
        success: false,
        error: 'Invalid comment ID format'
      });
    }

    // Find comment first to check authorization
    const comment = await Comment.findById(id);

    if (!comment) {
      logger.error('Comment not found for deletion', { commentId: id });
      return res.status(404).json({
        success: false,
        error: 'Comment not found'
      });
    }

    // Check authorization
    if (!isAuthorized(comment, req)) {
      logger.error('Unauthorized comment deletion attempt', {
        commentId: id,
        userId: req.user?._id
      });
      return res.status(403).json({
        success: false,
        error: 'You are not authorized to delete this comment'
      });
    }

    // Delete comment
    await Comment.findByIdAndDelete(id);

    logger.info('Deleted comment', {
      commentId: id,
      postId: comment.postId
    });

    res.json({
      success: true,
      message: 'Comment deleted successfully',
      data: { id }
    });
  } catch (error) {
    logger.error('Failed to delete comment', {
      commentId: req.params.id,
      error: error.message
    });
    next(error);
  }
};

module.exports = {
  getComments,
  getCommentById,
  createComment,
  updateComment,
  deleteComment
};
