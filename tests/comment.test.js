// File: tests/comment.test.js
// Generated: 2025-10-16 10:27:06 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_3dg0ckxwtklv


const Comment = require('../src/models/Comment');


const Post = require('../src/models/Post');


const app = require('../src/app');


const mongoose = require('mongoose');


const request = require('supertest');

async * - Deleting comments
 * - Cascade delete when parent post is deleted
 * - Post relationship validation
 * - Error handling for invalid data
 */

describe('Comment API Integration Tests', () => {
  let testPost;
  let anotherTestPost;

  /**
   * Connect to test database before all tests
   */
  beforeAll(async () => {
    // Use test database URI from environment or default
    const testDbUri = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/blog-api-test';

    // Close existing connection if any
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }

    await mongoose.connect(testDbUri);
  });

  /**
   * Clear collections and create test fixtures before each test
   */
  beforeEach(async () => {
    try {
      await Comment.deleteMany({});
      await Post.deleteMany({});
    } catch (error) {
      console.error('Error cleaning up test data:', error);
      throw error;
    }

    // Create test posts
    testPost = await Post.create({
      title: 'Test Post for Comments',
      content: 'This is a test post to attach comments to',
      author: 'Test Author',
      status: 'published'
    });

    anotherTestPost = await Post.create({
      title: 'Another Test Post',
      content: 'Another post for testing',
      author: 'Another Author',
      status: 'published'
    });
  });

  /**
   * Close database connection after all tests
   */
  afterAll(async () => {
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await mongoose.connection.close();
  });

  /**
   * CREATE Comment Tests
   */
  describe('POST /api/comments', () => {
    it('should create a new comment with valid data', async () => {
      const commentData = {
        content: 'This is a great post!',
        author: 'John Doe',
        email: 'john@example.com',
        postId: testPost._id.toString()
      };

      const response = await request(app)
        .post('/api/comments')
        .send(commentData)
        .expect('Content-Type', /json/)
        .expect(201);

      expect(response.body).toHaveProperty('_id');
      expect(response.body.content).toBe(commentData.content);
      expect(response.body.author).toBe(commentData.author);
      expect(response.body.email).toBe(commentData.email);
      expect(response.body.postId).toBe(commentData.postId);
      expect(response.body).toHaveProperty('createdAt');
      expect(response.body).toHaveProperty('updatedAt');

      // Verify comment was saved in database
      const savedComment = await Comment.findById(response.body._id);
      expect(savedComment).toBeTruthy();
      expect(savedComment.content).toBe(commentData.content);
    });

    it('should return 400 when postId references non-existent post', async () => {
      const invalidComment = {
        content: 'Comment on non-existent post',
        author: 'John Doe',
        email: 'john@example.com',
        postId: new mongoose.Types.ObjectId().toString()
      };

      const response = await request(app)
        .post('/api/comments')
        .send(invalidComment)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/post.*not found/i);
    });

    it('should return 400 when content is missing', async () => {
      const invalidComment = {
        author: 'John Doe',
        email: 'john@example.com',
        postId: testPost._id.toString()
      };

      const response = await request(app)
        .post('/api/comments')
        .send(invalidComment)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when author is missing', async () => {
      const invalidComment = {
        content: 'Great post!',
        email: 'john@example.com',
        postId: testPost._id.toString()
      };

      const response = await request(app)
        .post('/api/comments')
        .send(invalidComment)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when email is missing', async () => {
      const invalidComment = {
        content: 'Great post!',
        author: 'John Doe',
        postId: testPost._id.toString()
      };

      const response = await request(app)
        .post('/api/comments')
        .send(invalidComment)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when email is invalid', async () => {
      const invalidComment = {
        content: 'Great post!',
        author: 'John Doe',
        email: 'invalid-email',
        postId: testPost._id.toString()
      };

      const response = await request(app)
        .post('/api/comments')
        .send(invalidComment)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when postId is missing', async () => {
      const invalidComment = {
        content: 'Great post!',
        author: 'John Doe',
        email: 'john@example.com'
      };

      const response = await request(app)
        .post('/api/comments')
        .send(invalidComment)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 when postId is invalid ObjectId', async () => {
      const invalidComment = {
        content: 'Great post!',
        author: 'John Doe',
        email: 'john@example.com',
        postId: 'invalid-id'
      };

      const response = await request(app)
        .post('/api/comments')
        .send(invalidComment)
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  /**
   * READ Comments Tests
   */
  describe('GET /api/comments', () => {
    beforeEach(async () => {
      // Create multiple comments for pagination testing
      await Comment.create([
        { content: 'First comment', author: 'User1', email: 'user1@example.com', postId: testPost._id },
        { content: 'Second comment', author: 'User2', email: 'user2@example.com', postId: testPost._id },
        { content: 'Third comment', author: 'User3', email: 'user3@example.com', postId: testPost._id },
        { content: 'Fourth comment', author: 'User4', email: 'user4@example.com', postId: anotherTestPost._id },
        { content: 'Fifth comment', author: 'User5', email: 'user5@example.com', postId: anotherTestPost._id }
      ]);
    });

    it('should retrieve all comments with default pagination', async () => {
      const response = await request(app)
        .get('/api/comments')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body).toHaveProperty('comments');
      expect(response.body).toHaveProperty('totalPages');
      expect(response.body).toHaveProperty('currentPage');
      expect(response.body).toHaveProperty('totalComments');
      expect(Array.isArray(response.body.comments)).toBe(true);
      expect(response.body.comments.length).toBeGreaterThan(0);
      expect(response.body.totalComments).toBe(5);
    });

    it('should retrieve comments with custom pagination', async () => {
      const response = await request(app)
        .get('/api/comments?page=1&limit=2')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.comments).toHaveLength(2);
      expect(response.body.currentPage).toBe(1);
      expect(response.body.totalPages).toBe(3);
      expect(response.body.totalComments).toBe(5);
    });

    it('should retrieve second page of comments', async () => {
      const response = await request(app)
        .get('/api/comments?page=2&limit=2')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.comments).toHaveLength(2);
      expect(response.body.currentPage).toBe(2);
    });

    it('should return empty array for page beyond available data', async () => {
      const response = await request(app)
        .get('/api/comments?page=10&limit=2')
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.comments).toHaveLength(0);
      expect(response.body.currentPage).toBe(10);
    });

    it('should sort comments by newest first', async () => {
      const response = await request(app)
        .get('/api/comments')
        .expect('Content-Type', /json/)
        .expect(200);

      const comments = response.body.comments;
      expect(comments.length).toBeGreaterThan(1);

      // Verify descending order by createdAt
      for (let i = 0; i < comments.length - 1; i++) {
        const current = new Date(comments[i].createdAt);
        const next = new Date(comments[i + 1].createdAt);
        expect(current.getTime()).toBeGreaterThanOrEqual(next.getTime());
      }
    });
  });

  describe('GET /api/comments/:id', () => {
    let testComment;

    beforeEach(async () => {
      testComment = await Comment.create({
        content: 'Test comment for retrieval',
        author: 'Test User',
        email: 'test@example.com',
        postId: testPost._id
      });
    });

    it('should retrieve a single comment by ID', async () => {
      const response = await request(app)
        .get(`/api/comments/${testComment._id}`)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body._id).toBe(testComment._id.toString());
      expect(response.body.content).toBe(testComment.content);
      expect(response.body.author).toBe(testComment.author);
      expect(response.body.email).toBe(testComment.email);
      expect(response.body.postId).toBe(testPost._id.toString());
    });

    it('should return 404 for non-existent comment ID', async () => {
      const fakeId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .get(`/api/comments/${fakeId}`)
        .expect('Content-Type', /json/)
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toMatch(/not found/i);
    });

    it('should return 400 for invalid comment ID format', async () => {
      const response = await request(app)
        .get('/api/comments/invalid-id')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/posts/:postId/comments', () => {
    beforeEach(async () => {
      // Create comments for both posts
      await Comment.create([
        { content: 'Comment 1 on testPost', author: 'User1', email: 'user1@example.com', postId: testPost._id },
        { content: 'Comment 2 on testPost', author: 'User2', email: 'user2@example.com', postId: testPost._id },
        { content: 'Comment 3 on testPost', author: 'User3', email: 'user3@example.com', postId: testPost._id },
        { content: 'Comment on anotherTestPost', author: 'User4', email: 'user4@example.com', postId: anotherTestPost._id }
      ]);
    });

    it('should retrieve all comments for a specific post', async () => {
      const response = await request(app)
        .get(`/api/posts/${testPost._id}/comments`)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(3);

      // Verify all comments belong to testPost
      response.body.forEach(comment => {
        expect(comment.postId).toBe(testPost._id.toString());
      });
    });

    it('should return empty array for post with no comments', async () => {
      const newPost = await Post.create({
        title: 'Post without comments',
        content: 'No comments here',
        author: 'Author'
      });

      const response = await request(app)
        .get(`/api/posts/${newPost._id}/comments`)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(0);
    });

    it('should return 404 for non-existent post ID', async () => {
      const fakePostId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .get(`/api/posts/${fakePostId}/comments`)
        .expect('Content-Type', /json/)
        .expect(404);

      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 for invalid post ID format', async () => {
      const response = await request(app)
        .get('/api/posts/invalid-id/comments')
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('error');
    });
  });

  /**
   * UPDATE Comment Tests
   */
  describe('PUT /api/comments/:id', () => {
    let testComment;

    beforeEach(async () => {
      testComment = await Comment.create({
        content: 'Original comment content',
        author: 'Original Author',
        email: 'original@example.com',
        postId: testPost._id
      });
    });

    it('should update comment content and author', async () => {
      const updates = {
        content: 'Updated comment content',
        author: 'Updated Author'
      };

      const response = await request(app)
        .put(`/api/comments/${testComment._id}`)
        .send(updates)
        .expect('Content-Type', /json/)
        .expect(200);

      expect(response.body.content).toBe

}}})))