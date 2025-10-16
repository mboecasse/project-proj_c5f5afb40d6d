// File: src/models/Comment.js
// Generated: 2025-10-16 10:20:32 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_2mi51rlaosd7


const logger = require('../utils/logger');


const mongoose = require('mongoose');

/**
 * Comment Schema
 * Represents a comment on a blog post
 */


const commentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: [true, 'Post ID is required'],
      index: true,
      validate: {
        validator: async function(v) {
          const Post = mongoose.model('Post');
          const post = await Post.findById(v);
          return post !== null;
        },
        message: 'Referenced post does not exist'
      }
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      minlength: [2, 'Author name must be at least 2 characters'],
      maxlength: [100, 'Author name cannot exceed 100 characters']
    },
    content: {
      type: String,
      required: [true, 'Comment content is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [1000, 'Comment cannot exceed 1000 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      validate: {
        validator: function(v) {
          return /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(v);
        },
        message: props => `${props.value} is not a valid email address`
      }
    }
  },
  {
    timestamps: true
  }
);

/**
 * Indexes for performance optimization
 */
commentSchema.index({ postId: 1, createdAt: -1 });

/**
 * Pre-deleteOne hook for cleanup operations
 */
commentSchema.pre('deleteOne', { document: true, query: false }, async function(next) {
  try {
    logger.info('Comment pre-deleteOne hook triggered', { commentId: this._id });
    next();
  } catch (error) {
    logger.error('Error in comment pre-deleteOne hook', {
      commentId: this._id,
      error: error.message
    });
    next(error);
  }
});

/**
 * Pre-findOneAndDelete hook for cleanup operations
 */
commentSchema.pre('findOneAndDelete', async function(next) {
  try {
    logger.info('Comment pre-findOneAndDelete hook triggered');
    next();
  } catch (error) {
    logger.error('Error in comment pre-findOneAndDelete hook', {
      error: error.message
    });
    next(error);
  }
});

/**
 * Static method to delete all comments for a specific post
 * Used for cascade delete when a post is removed
 * @param {ObjectId} postId - The ID of the post
 * @returns {Promise} Delete operation result
 */
commentSchema.statics.deleteByPostId = async function(postId) {
  try {
    const result = await this.deleteMany({ postId });
    logger.info('Deleted comments for post', {
      postId,
      deletedCount: result.deletedCount
    });
    return result;
  } catch (error) {
    logger.error('Failed to delete comments by post ID', {
      postId,
      error: error.message
    });
    throw error;
  }
};

/**
 * Virtual property for formatted creation date
 */
commentSchema.virtual('formattedDate').get(function() {
  return this.createdAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
});

/**
 * Ensure virtuals are included when converting to JSON
 */
commentSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.__v;
    return ret;
  }
});

commentSchema.set('toObject', {
  virtuals: true
});

/**
 * Instance method to check if comment belongs to a specific post
 * @param {ObjectId} postId - The ID of the post to check
 * @returns {Boolean} True if comment belongs to the post
 */
commentSchema.methods.belongsToPost = function(postId) {
  return this.postId.toString() === postId.toString();
};

/**
 * Static method to get comments count for a post
 * @param {ObjectId} postId - The ID of the post
 * @returns {Promise<Number>} Number of comments
 */
commentSchema.statics.getCommentCount = async function(postId) {
  try {
    const count = await this.countDocuments({ postId });
    return count;
  } catch (error) {
    logger.error('Failed to get comment count', {
      postId,
      error: error.message
    });
    throw error;
  }
};

/**
 * Static method to get recent comments for a post
 * @param {ObjectId} postId - The ID of the post
 * @param {Number} limit - Maximum number of comments to return
 * @returns {Promise<Array>} Array of comments
 */
commentSchema.statics.getRecentComments = async function(postId, limit = 10) {
  try {
    const comments = await this.find({ postId })
      .sort({ createdAt: -1 })
      .limit(limit);
    return comments;
  } catch (error) {
    logger.error('Failed to get recent comments', {
      postId,
      limit,
      error: error.message
    });
    throw error;
  }
};


const Comment = mongoose.model('Comment', commentSchema);

module.exports = Comment;
