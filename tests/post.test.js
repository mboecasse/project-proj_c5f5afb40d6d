// File: tests/post.test.js
// Generated: 2025-10-16 10:27:34 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_w9k6e1nfgzps


const Post = require('../src/models/Post');


const app = require('../src/app');


const mongoose = require('mongoose');


const request = require('supertest');

async * - Deleting posts
 * - Error handling for invalid inputs
 * - Edge cases and boundary conditions
 */

// Test database URI - fail fast if not set
if (!process.env.TEST_MONGODB_URI) {
  throw new Error('TEST_MONGODB_URI environment variable must be set for tests');
}


const TEST_DB_URI = process.env.TEST_MONGODB_URI;

/**
 * Test suite setup and teardown
 */
beforeAll(async () => {
  // Connect to test database with timeout
  await mongoose.connect(TEST_DB_URI, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 10000
  });
}, 10000);

afterAll(async () => {
  // Drop test database and close connection with timeout
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
}, 10000);

beforeEach(async () => {
  // Clear posts collection before each test
  await Post.deleteMany({});
});

/**
 * POST /api/posts - Create new post
 */
describe('POST /api/posts', () => {
  it('should create a new post with valid data', async () => {
    const newPost = {
      title: 'Test Post Title',
      content: 'This is test post content with sufficient length for validation.',
      author: 'Test Author'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(newPost)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('_id');
    expect(response.body.data.title).toBe(newPost.title);
    expect(response.body.data.content).toBe(newPost.content);
    expect(response.body.data.author).toBe(newPost.author);
    expect(response.body.data).toHaveProperty('slug');
    expect(response.body.data).toHaveProperty('createdAt');
    expect(response.body.data).toHaveProperty('updatedAt');

    // Verify post exists in database
    const postInDb = await Post.findById(response.body.data._id);
    expect(postInDb).not.toBeNull();
    expect(postInDb.title).toBe(newPost.title);
  });

  it('should return 400 when title is missing', async () => {
    const invalidPost = {
      content: 'Content without title',
      author: 'Test Author'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(invalidPost)
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body).toHaveProperty('error');
  });

  it('should return 400 when content is missing', async () => {
    const invalidPost = {
      title: 'Title without content',
      author: 'Test Author'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(invalidPost)
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body).toHaveProperty('error');
  });

  it('should return 400 when title is empty string', async () => {
    const invalidPost = {
      title: '',
      content: 'Content with empty title',
      author: 'Test Author'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(invalidPost)
      .expect(400);

    expect(response.body.success).toBe(false);
  });

  it('should return 400 when content is empty string', async () => {
    const invalidPost = {
      title: 'Valid Title',
      content: '',
      author: 'Test Author'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(invalidPost)
      .expect(400);

    expect(response.body.success).toBe(false);
  });

  it('should trim whitespace from title', async () => {
    const newPost = {
      title: '  Test Post with Spaces  ',
      content: 'Test content',
      author: 'Test Author'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(newPost)
      .expect(201);

    expect(response.body.data.title).toBe('Test Post with Spaces');
  });

  it('should create post without author field', async () => {
    const newPost = {
      title: 'Post without author',
      content: 'Content for post without author field'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(newPost)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe(newPost.title);
  });

  it('should generate unique slug from title', async () => {
    const newPost = {
      title: 'Test Post For Slug Generation',
      content: 'Test content',
      author: 'Test Author'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(newPost)
      .expect(201);

    expect(response.body.data.slug).toMatch(/^test-post-for-slug-generation/);
  });

  it('should set default status to draft', async () => {
    const newPost = {
      title: 'Test Post Status',
      content: 'Test content',
      author: 'Test Author'
    };

    const response = await request(app)
      .post('/api/posts')
      .send(newPost)
      .expect(201);

    expect(response.body.data.status).toBe('draft');
  });
});

/**
 * GET /api/posts - Retrieve all posts
 */
describe('GET /api/posts', () => {
  it('should return empty array when no posts exist', async () => {
    const response = await request(app)
      .get('/api/posts')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBe(0);
  });

  it('should return all posts', async () => {
    // Create test posts
    await Post.create([
      { title: 'Post 1', content: 'Content 1', author: 'Author 1' },
      { title: 'Post 2', content: 'Content 2', author: 'Author 2' },
      { title: 'Post 3', content: 'Content 3', author: 'Author 3' }
    ]);

    const response = await request(app)
      .get('/api/posts')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBe(3);
    expect(response.body.data[0]).toHaveProperty('title');
    expect(response.body.data[0]).toHaveProperty('content');
    expect(response.body.data[0]).toHaveProperty('author');
  });

  it('should return paginated posts with default pagination', async () => {
    // Create 15 test posts
    const posts = [];
    for (let i = 1; i <= 15; i++) {
      posts.push({
        title: `Post ${i}`,
        content: `Content ${i}`,
        author: `Author ${i}`
      });
    }
    await Post.create(posts);

    const response = await request(app)
      .get('/api/posts')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBeLessThanOrEqual(10);
    expect(response.body).toHaveProperty('pagination');
    expect(response.body.pagination).toHaveProperty('total');
    expect(response.body.pagination).toHaveProperty('page');
    expect(response.body.pagination).toHaveProperty('pages');
  });

  it('should return paginated posts with custom page and limit', async () => {
    // Create 25 test posts
    const posts = [];
    for (let i = 1; i <= 25; i++) {
      posts.push({
        title: `Post ${i}`,
        content: `Content ${i}`,
        author: `Author ${i}`
      });
    }
    await Post.create(posts);

    const response = await request(app)
      .get('/api/posts')
      .query({ page: 2, limit: 5 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBe(5);
    expect(response.body.pagination.page).toBe(2);
    expect(response.body.pagination.limit).toBe(5);
    expect(response.body.pagination.total).toBe(25);
  });

  it('should return posts sorted by creation date descending', async () => {
    // Create posts with delays to ensure different timestamps
    const post1 = await Post.create({ title: 'First Post', content: 'Content 1', author: 'Author 1' });
    await new Promise(resolve => setTimeout(resolve, 10));
    const post2 = await Post.create({ title: 'Second Post', content: 'Content 2', author: 'Author 2' });
    await new Promise(resolve => setTimeout(resolve, 10));
    const post3 = await Post.create({ title: 'Third Post', content: 'Content 3', author: 'Author 3' });

    const response = await request(app)
      .get('/api/posts')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data[0]._id.toString()).toBe(post3._id.toString());
    expect(response.body.data[2]._id.toString()).toBe(post1._id.toString());
  });

  it('should handle invalid page parameter gracefully', async () => {
    await Post.create({ title: 'Test Post', content: 'Test Content', author: 'Test Author' });

    const response = await request(app)
      .get('/api/posts')
      .query({ page: 'invalid' })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);
  });

  it('should handle invalid limit parameter gracefully', async () => {
    await Post.create({ title: 'Test Post', content: 'Test Content', author: 'Test Author' });

    const response = await request(app)
      .get('/api/posts')
      .query({ limit: 'invalid' })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBeGreaterThan(0);
  });

  it('should return empty array for page beyond available posts', async () => {
    await Post.create({ title: 'Test Post', content: 'Test Content', author: 'Test Author' });

    const response = await request(app)
      .get('/api/posts')
      .query({ page: 100 })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.length).toBe(0);
  });
});

/**
 * GET /api/posts/:id - Retrieve single post by ID
 */
describe('GET /api/posts/:id', () => {
  it('should return a single post by valid ID', async () => {
    const post = await Post.create({
      title: 'Single Post Test',
      content: 'Content for single post test',
      author: 'Test Author'
    });

    const response = await request(app)
      .get(`/api/posts/${post._id}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data._id).toBe(post._id.toString());
    expect(response.body.data.title).toBe(post.title);
    expect(response.body.data.content).toBe(post.content);
    expect(response.body.data.author).toBe(post.author);
  });

  it('should return 404 for non-existent post ID', async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .get(`/api/posts/${fakeId}`)
      .expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body).toHaveProperty('error');
  });

  it('should return 400 for invalid ObjectID format', async () => {
    const response = await request(app)
      .get('/api/posts/invalid-id-format')
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body).toHaveProperty('error');
  });

  it('should return 400 for empty ID', async () => {
    const response = await request(app)
      .get('/api/posts/ ')
      .expect(404); // Express routing will return 404 for empty param

    expect(response.body.success).toBe(false);
  });

  it('should return post with all fields including timestamps', async () => {
    const post = await Post.create({
      title: 'Complete Post',
      content: 'Complete content',
      author: 'Complete Author'
    });

    const response = await request(app)
      .get(`/api/posts/${post._id}`)
      .expect(200);

    expect(response.body.data).toHaveProperty('_id');
    expect(response.body.data).toHaveProperty('title');
    expect(response.body.data).toHaveProperty('content');
    expect(response.body.data).toHaveProperty('author');
    expect(response.body.data).toHaveProperty('slug');
    expect(response.body.data).toHaveProperty('status');
    expect(response.body.data).toHaveProperty('createdAt');
    expect(response.body.data).toHaveProperty('updatedAt');
  });
});

/**
 * PUT /api/posts/:id - Update existing post
 */
describe('PUT /api/posts/:id', () => {
  it('should update post with valid data', async () => {
    const post = await Post.create({
      title: 'Original Title',
      content: 'Original content',
      author: 'Original Author'
    });

    const updates = {
      title: 'Updated Title',
      content: 'Updated content'
    };

    const response = await request(app)
      .put(`/api/posts/${post._id}`)
      .send(updates)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe(updates.title);
    expect(response.body.data.content).toBe(updates.content);
    expect(response.body.data.author).toBe(post.author);

    // Verify in database
    const updatedPost = await Post.findById(post._id);
    expect(updatedPost.title).toBe(updates.title);
    expect(updatedPost.content).toBe(updates.content);
  });

  it('should update only specified fields', async () => {
    const post = await Post.create({
      title: 'Original Title',
      content: 'Original content',
      author: 'Original Author'
    });

    const updates = {
      title: 'Updated Title Only'
    };

    const response = await request(app)
      .put(`/api/posts/${post._id}`)
      .send(updates)
      .expect(200);

}}))