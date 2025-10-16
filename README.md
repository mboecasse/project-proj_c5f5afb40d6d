# 📝 Blog API

A production-ready RESTful API for managing blog posts and comments, built with Node.js, Express.js, and MongoDB. Features comprehensive validation, security middleware, rate limiting, and full CRUD operations.

## ✨ Key Features

- 🔐 **Secure by Default** - Helmet security headers, CORS, NoSQL injection prevention, rate limiting
- 📊 **Complete CRUD Operations** - Full create, read, update, delete for posts and comments
- ✅ **Input Validation** - Comprehensive request validation with express-validator
- 🔍 **Advanced Querying** - Pagination, sorting, and filtering support
- 📝 **Structured Logging** - Winston logger with file rotation and environment-aware levels
- 🧪 **Test Coverage** - Jest integration tests with MongoDB Memory Server
- 🚀 **Production Ready** - Graceful shutdown, error handling, health checks
- 🔄 **Auto-Generated Slugs** - URL-friendly slugs with uniqueness guarantees
- 🗃️ **Cascade Deletes** - Automatic cleanup of related data

## 📋 Prerequisites

- **Node.js**: >= 18.0.0
- **npm**: >= 9.0.0
- **MongoDB**: >= 4.4 (local installation or MongoDB Atlas account)

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd blog-api
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your configuration (see Environment Variables section below).

### 4. Set Up MongoDB

**Option A: Local MongoDB**
```bash
# Ensure MongoDB is running on localhost:27017
mongod
```

**Option B: MongoDB Atlas**
- Create a free cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
- Get your connection string
- Update `MONGODB_URI` in `.env`

## ⚙️ Environment Variables

Create a `.env` file in the root directory with the following variables:

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NODE_ENV` | Application environment | `development`, `production`, `test` |
| `PORT` | Server port number | `3000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/blog_db` |
| `JWT_ACCESS_SECRET` | JWT access token secret (min 32 chars) | Generate with: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `JWT_REFRESH_SECRET` | JWT refresh token secret (min 32 chars) | Generate with: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `LOG_LEVEL` | Logging verbosity | `debug` (dev), `info` (prod) |
| `RATE_LIMIT_WINDOW_MS` | Rate limit time window (ms) | `900000` (15 min) |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | `100` |
| `JWT_ACCESS_EXPIRY` | Access token expiration | `15m` |
| `JWT_REFRESH_EXPIRY` | Refresh token expiration | `7d` |
| `ALLOWED_ORIGINS` | CORS allowed origins (comma-separated) | `*` (all origins) |
| `DEFAULT_PAGE_SIZE` | Default pagination limit | `10` |
| `MAX_PAGE_SIZE` | Maximum pagination limit | `100` |
| `REDIS_URL` | Redis connection URL (optional) | - |
| `REDIS_PASSWORD` | Redis password (optional) | - |

### Example `.env` File

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/blog_db
JWT_ACCESS_SECRET=your-super-secret-access-key-min-32-characters-long
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-characters-long
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
LOG_LEVEL=debug
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

## 🏃 How to Run

### Development Mode

Runs with auto-reload on file changes:

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

### Run Tests

Execute all tests with coverage:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run unit tests only:

```bash
npm run test:unit
```

Run integration tests only:

```bash
npm run test:integration
```

## 📡 API Endpoints

### Health Check

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/health` | Basic health check | ❌ |
| GET | `/health/ready` | Readiness check with DB status | ❌ |

### Posts

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/v1/posts` | Get all posts (paginated) | ❌ |
| GET | `/api/v1/posts/:id` | Get post by ID | ❌ |
| POST | `/api/v1/posts` | Create new post | ❌ |
| PUT | `/api/v1/posts/:id` | Update post | ❌ |
| DELETE | `/api/v1/posts/:id` | Delete post (cascades to comments) | ❌ |

**Query Parameters for GET /api/v1/posts:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)
- `sortBy` - Field to sort by (default: `createdAt`)
- `sortOrder` - Sort order: `asc` or `desc` (default: `desc`)
- `author` - Filter by author name (case-insensitive)
- `status` - Filter by status: `draft` or `published`

### Comments

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/api/v1/posts/:postId/comments` | Get all comments for a post | ❌ |
| GET | `/api/v1/comments/:id` | Get comment by ID | ❌ |
| POST | `/api/v1/posts/:postId/comments` | Create new comment | ❌ |
| PUT | `/api/v1/comments/:id` | Update comment | ❌ |
| DELETE | `/api/v1/comments/:id` | Delete comment | ❌ |

### Example Requests

**Create a Post:**
```bash
curl -X POST http://localhost:3000/api/v1/posts \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Blog Post",
    "content": "This is the content of my blog post with sufficient length.",
    "author": "John Doe",
    "status": "published"
  }'
```

**Get Posts with Pagination:**
```bash
curl "http://localhost:3000/api/v1/posts?page=1&limit=10&sortBy=createdAt&sortOrder=desc"
```

**Create a Comment:**
```bash
curl -X POST http://localhost:3000/api/v1/posts/{postId}/comments \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Great post!",
    "author": "Jane Smith",
    "email": "jane@example.com"
  }'
```

## 🏗️ Architecture Overview

### Project Structure

```
blog-api/
├── src/
│   ├── app.js                   # Express app configuration
│   ├── server.js                # HTTP server with graceful shutdown
│   ├── config/
│   │   ├── database.js          # MongoDB connection with retry logic
│   │   └── env.js               # Environment validation
│   ├── controllers/
│   │   ├── postController.js    # Post business logic
│   │   └── commentController.js # Comment business logic
│   ├── middleware/
│   │   ├── errorHandler.js      # Centralized error handling
│   │   ├── rateLimiter.js       # Rate limiting configuration
│   │   ├── security.js          # Security middleware (helmet, cors, etc.)
│   │   └── validator.js         # Request validation
│   ├── models/
│   │   ├── Post.js              # Post mongoose schema
│   │   └── Comment.js           # Comment mongoose schema
│   ├── routes/
│   │   ├── index.js             # Route aggregator
│   │   ├── postRoutes.js        # Post endpoints
│   │   ├── commentRoutes.js     # Comment endpoints
│   │   └── healthRoutes.js      # Health check endpoints
│   ├── utils/
│   │   └── logger.js            # Winston logger configuration
│   └── validators/
│       ├── postValidator.js     # Post validation rules
│       └── commentValidator.js  # Comment validation rules
├── tests/
│   ├── setup.js                 # Test environment setup
│   ├── post.test.js             # Post integration tests
│   └── comment.test.js          # Comment integration tests
├── logs/                        # Application logs (auto-generated)
├── .env.example                 # Environment variables template
├── jest.config.js               # Jest configuration
└── package.json                 # Dependencies and scripts
```

### Data Flow

1. **Request** → Security Middleware (Helmet, CORS, Sanitization)
2. **Rate Limiter** → Prevents abuse
3. **Routes** → Maps endpoints to controllers
4. **Validation** → Validates request data
5. **Controller** → Business logic
6. **Model** → Database operations
7. **Response** → Formatted JSON response
8. **Error Handler** → Catches and formats errors

### Technology Stack

- **Express.js** - Fast, unopinionated web framework
- **MongoDB** - NoSQL database for flexible document storage
- **Mongoose** - Elegant MongoDB object modeling
- **Winston** - Professional logging with file rotation
- **Helmet** - Security headers
- **express-validator** - Request validation and sanitization
- **express-rate-limit** - Rate limiting middleware
- **Jest** - Testing framework
- **Supertest** - HTTP assertions for tests

### Key Design Decisions

- **Separation of Concerns** - Routes, controllers, models, and middleware are separate
- **Centralized Error Handling** - Single error handler for consistent responses
- **Singleton Database Connection** - One connection instance shared across app
- **Graceful Shutdown** - Proper cleanup on process termination
- **Environment-Aware Logging** - Different log levels for dev/prod
- **Input Sanitization** - Prevents NoSQL injection and XSS attacks
- **Cascade Deletes** - Comments are deleted when parent post is deleted

## 🐛 Common Issues & Troubleshooting

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::3000`

**Solution:**
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>

# Or use a different port
PORT=3001 npm start
```

### Database Connection Failed

**Error:** `Failed to connect to MongoDB`

**Solutions:**

1. **MongoDB not running:**
   ```bash
   # Start MongoDB
   mongod
   ```

2. **Wrong connection string:**
   - Check `MONGODB_URI` in `.env`
   - Ensure database name is included: `mongodb://localhost:27017/blog_db`
   - For Atlas: Whitelist your IP address

3. **Authentication failed:**
   - Verify username/password in connection string
   - Check user has correct permissions

### Environment Variables Not Loading

**Error:** `Missing required environment variable: MONGODB_URI`

**Solution:**
- Ensure `.env` file exists in root directory
- Check file is named exactly `.env` (not `.env.txt`)
- Verify all required variables are set
- Restart the server after changing `.env`

### Validation Errors

**Error:** `Validation failed`

**Solution:**
- Check request body matches required format
- Ensure all required fields are present
- Verify data types (strings, numbers, etc.)
- Check field length constraints

### JWT Secret Too Short

**Error:** `JWT_SECRET must be at least 32 characters long`

**Solution:**
```bash
# Generate secure secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Add to .env
JWT_ACCESS_SECRET=<generated-secret>
JWT_REFRESH_SECRET=<different-generated-secret>
```

### Tests Failing

**Error:** Various test failures

**Solutions:**

1. **MongoDB Memory Server timeout:**
   ```bash
   # Increase Jest timeout
   jest --testTimeout=30000
   ```

2. **Port conflicts:**
   - Stop development server before running tests
   - Tests use in-memory database (no conflict)

3. **Clear test database:**
   ```bash
   # Tests auto-clear, but if issues persist:
   npm test -- --clearCache
   ```

### Rate Limit Exceeded

**Error:** `429 Too Many Requests`

**Solution:**
- Wait for rate limit window to reset (default: 15 minutes)
- Adjust `RATE_LIMIT_MAX_REQUESTS` in `.env` for development
- Use different IP address or clear rate limiter cache

### Logs Directory Permissions

**Error:** `Failed to create logs directory`

**Solution:**
```bash
# Create logs directory manually
mkdir logs

# Set correct permissions
chmod 755 logs
```

## 📝 License

This project is licensed under the **ISC License**.

---

**Built with ❤️ using Node.js, Express, and MongoDB**