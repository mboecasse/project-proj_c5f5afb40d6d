// File: src/models/Post.js
// Generated: 2025-10-16 10:20:59 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_akjp0na7suuu


const mongoose = require('mongoose');


const Schema = mongoose.Schema;

/**
 * Post Schema
 * Defines the structure for blog posts with title, content, author, slug, and status
 */


const postSchema = new Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
    minlength: [1, 'Title cannot be empty']
  },
  content: {
    type: String,
    required: [true, 'Content is required'],
    minlength: [1, 'Content cannot be empty']
  },
  author: {
    type: String,
    default: 'Anonymous',
    trim: true
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    index: true,
    trim: true
  },
  status: {
    type: String,
    enum: {
      values: ['draft', 'published'],
      message: 'Status must be either draft or published'
    },
    default: 'draft'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

/**
 * Virtual field for content excerpt
 * Returns first 150 characters of content with ellipsis
 */
postSchema.virtual('excerpt').get(function() {
  if (!this.content) return '';
  return this.content.length > 150
    ? this.content.substring(0, 150) + '...'
    : this.content;
});

/**
 * Pre-save hook to generate slug from title
 * Only generates slug if:
 * - Document is new, OR
 * - Title has been modified
 * - Slug is not manually provided
 *
 * Handles slug uniqueness by appending numbers if duplicate exists
 */
postSchema.pre('save', async function(next) {
  const MAX_SLUG_ATTEMPTS = 1000;

  try {
    // Only generate slug if it's a new post or title has changed
    if (this.isNew || this.isModified('title')) {
      if (!this.slug) {
        // Generate base slug from title
        // Convert to lowercase, replace non-alphanumeric with hyphens, remove leading/trailing hyphens
        let baseSlug = this.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');

        // Handle empty slug after sanitization
        if (!baseSlug) {
          baseSlug = 'post';
        }

        // Ensure slug uniqueness with atomic operation
        let slug = baseSlug;
        let counter = 1;
        let slugFound = false;

        // Check if slug already exists (excluding current document) with retry limit
        while (!slugFound && counter <= MAX_SLUG_ATTEMPTS) {
          try {
            const existing = await this.constructor.findOne({
              slug,
              _id: { $ne: this._id }
            }).select('_id').lean().maxTimeMS(5000);

            if (!existing) {
              slugFound = true;
            } else {
              slug = `${baseSlug}-${counter}`;
              counter++;
            }
          } catch (queryError) {
            // If query fails, throw error to prevent infinite loop
            throw new Error(`Failed to check slug uniqueness: ${queryError.message}`);
          }
        }

        if (!slugFound) {
          throw new Error(`Unable to generate unique slug after ${MAX_SLUG_ATTEMPTS} attempts`);
        }

        this.slug = slug;
      }
    }
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Compound index for efficient querying of published posts by date
 * Optimizes queries like: Post.find({ status: 'published' }).sort({ createdAt: -1 })
 */
postSchema.index({ status: 1, createdAt: -1 });

/**
 * Text index for search functionality
 * Enables full-text search on title and content fields
 */
postSchema.index({ title: 'text', content: 'text' });

/**
 * Instance method to publish a post
 * Changes status to 'published' and saves
 * @returns {Promise<Post>} The updated post document
 */
postSchema.methods.publish = function() {
  this.status = 'published';
  return this.save();
};

/**
 * Instance method to unpublish a post
 * Changes status to 'draft' and saves
 * @returns {Promise<Post>} The updated post document
 */
postSchema.methods.unpublish = function() {
  this.status = 'draft';
  return this.save();
};

/**
 * Static method to find all published posts
 * Returns posts sorted by creation date (newest first)
 * @returns {Promise<Post[]>} Array of published posts
 */
postSchema.statics.findPublished = function() {
  return this.find({ status: 'published' }).sort({ createdAt: -1 });
};

/**
 * Static method to find post by slug
 * @param {string} slug - The post slug to search for
 * @returns {Promise<Post|null>} The post document or null if not found
 */
postSchema.statics.findBySlug = function(slug) {
  // Sanitize slug input to prevent NoSQL injection
  if (typeof slug !== 'string') {
    return Promise.resolve(null);
  }

  // Ensure slug is treated as a string literal
  const sanitizedSlug = String(slug);

  return this.findOne({ slug: sanitizedSlug });
};

/**
 * Static method to find published posts with pagination
 * @param {number} page - Page number (1-indexed)
 * @param {number} limit - Number of posts per page
 * @returns {Promise<Object>} Object containing posts array and pagination info
 */
postSchema.statics.findPublishedPaginated = async function(page = 1, limit = 10) {
  const skip = (page - 1) * limit;

  const [posts, total] = await Promise.all([
    this.find({ status: 'published' })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    this.countDocuments({ status: 'published' })
  ]);

  return {
    posts,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  };
};


const Post = mongoose.model('Post', postSchema);

module.exports = Post;
