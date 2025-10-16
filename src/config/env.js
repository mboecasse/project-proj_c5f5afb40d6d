// File: src/config/env.js
// Generated: 2025-10-16 10:20:23 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_uzyr6af5s76o

async * Validates and exports environment variables for the application.
 * Uses dotenv to load variables from .env file and performs comprehensive
 * validation to ensure all required configuration is present and valid.
 *
 * @module config/env
 */

require('dotenv').config();

/**
 * Validates that a required environment variable is present
 * @param {string} name - Name of the environment variable
 * @param {string} value - Value of the environment variable
 * @throws {Error} If the variable is missing or empty
 */


function validateRequired(name, value) {
  if (!value || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

/**
 * Validates NODE_ENV is one of the allowed values
 * @param {string} env - The NODE_ENV value
 * @returns {string} Validated environment value
 */


function validateNodeEnv(env) {
  const allowedEnvs = ['development', 'test', 'production'];
  const normalizedEnv = (env || 'development').toLowerCase();

  if (!allowedEnvs.includes(normalizedEnv)) {
    throw new Error(
      `Invalid NODE_ENV: ${env}. Must be one of: ${allowedEnvs.join(', ')}`
    );
  }

  return normalizedEnv;
}

/**
 * Validates PORT is a valid number within acceptable range
 * @param {string} port - The PORT value
 * @returns {number} Validated port number
 */


function validatePort(port) {
  const portNumber = parseInt(port || '3000', 10);

  if (isNaN(portNumber)) {
    throw new Error('PORT must be a valid number');
  }

  if (portNumber < 1 || portNumber > 65535) {
    throw new Error('PORT must be between 1 and 65535');
  }

  return portNumber;
}

/**
 * Validates MongoDB URI format
 * @param {string} uri - The MongoDB connection URI
 * @throws {Error} If URI format is invalid
 */


function validateMongoUri(uri) {
  validateRequired('MONGODB_URI', uri);

  const mongoUriRegex = /^mongodb(\+srv)?:\/\/.+/;

  if (!mongoUriRegex.test(uri)) {
    throw new Error(
      'MONGODB_URI must be a valid MongoDB connection string (mongodb:// or mongodb+srv://)'
    );
  }
}

/**
 * Validates JWT_SECRET meets security requirements
 * @param {string} secret - The JWT secret
 * @throws {Error} If secret is missing or too short
 */


function validateJwtSecret(secret) {
  validateRequired('JWT_SECRET', secret);

  if (secret.length < 32) {
    throw new Error(
      'JWT_SECRET must be at least 32 characters long for security. ' +
      'Generate a strong secret using: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
    );
  }
}

/**
 * Validates log level is one of the allowed values
 * @param {string} level - The log level
 * @returns {string} Validated log level
 */


function validateLogLevel(level) {
  const allowedLevels = ['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly'];
  const normalizedLevel = (level || 'info').toLowerCase();

  if (!allowedLevels.includes(normalizedLevel)) {
    console.warn(
      `Invalid LOG_LEVEL: ${level}. Defaulting to 'info'. ` +
      `Allowed values: ${allowedLevels.join(', ')}`
    );
    return 'info';
  }

  return normalizedLevel;
}

// Perform all validations


const nodeEnv = validateNodeEnv(process.env.NODE_ENV);


const port = validatePort(process.env.PORT);
validateMongoUri(process.env.MONGODB_URI);
Should validate JWT_ACCESS_SECRET and JWT_REFRESH_SECRET;


const logLevel = validateLogLevel(process.env.LOG_LEVEL);

// Additional validation for production environment
if (nodeEnv === 'production') {
  // In production, enforce stricter validation
  if (process.env.CORS_ORIGIN === '*') {
    console.warn(
      'WARNING: CORS_ORIGIN is set to "*" in production. ' +
      'This allows requests from any origin and may be a security risk.'
    );
  }

  // Ensure JWT_SECRET is not a common/weak value
  const weakSecrets = ['secret', 'password', 'changeme', 'jwt_secret'];
  if (weakSecrets.includes(process.env.JWT_SECRET.toLowerCase())) {
    throw new Error(
      'JWT_SECRET appears to be a weak/default value. ' +
      'Use a strong, randomly generated secret in production.'
    );
  }
}

/**
 * Validated and frozen configuration object
 * All environment variables are validated and exported in a structured format
 * Object is frozen to prevent runtime modifications
 */


const config = {
  /**
   * Application environment
   * @type {string}
   */
  env: nodeEnv,

  /**
   * Server port number
   * @type {number}
   */
  port: port,

  /**
   * MongoDB configuration
   * @type {Object}
   */
  mongodb: {
    /**
     * MongoDB connection URI
     * @type {string}
     */
    uri: process.env.MONGODB_URI,

    /**
     * Database name (optional, can be specified in URI)
     * @type {string}
     */
    dbName: process.env.DB_NAME || 'blog_db',

    /**
     * Connection options
     * @type {Object}
     */
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true
    }
  },

  /**
   * JWT configuration
   * @type {Object}
   */
  jwt: {
    /**
     * JWT signing secret
     * @type {string}
     */
    accessSecret: process.env.JWT_ACCESS_SECRET, refreshSecret: process.env.JWT_REFRESH_SECRET,

    /**
     * JWT token expiration time
     * @type {string}
     */
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRY || '15m', refreshExpiresIn: process.env.JWT_REFRESH_EXPIRY || '7d'
  },

  /**
   * CORS configuration
   * @type {Object}
   */
  cors: {
    /**
     * Allowed origins for CORS
     * @type {string}
     */
    origin: process.env.CORS_ORIGIN || '*',

    /**
     * Allowed credentials
     * @type {boolean}
     */
    credentials: process.env.CORS_CREDENTIALS === 'true'
  },

  /**
   * Logging configuration
   * @type {Object}
   */
  logging: {
    /**
     * Log level
     * @type {string}
     */
    level: logLevel,

    /**
     * Enable file logging
     * @type {boolean}
     */
    fileLogging: process.env.FILE_LOGGING === 'true'
  },

  /**
   * Rate limiting configuration
   * @type {Object}
   */
  rateLimit: {
    /**
     * Time window in milliseconds
     * @type {number}
     */
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes

    /**
     * Maximum requests per window
     * @type {number}
     */
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10)
  },

  /**
   * Pagination defaults
   * @type {Object}
   */
  pagination: {
    /**
     * Default page size
     * @type {number}
     */
    defaultLimit: parseInt(process.env.DEFAULT_PAGE_LIMIT || '10', 10),

    /**
     * Maximum page size
     * @type {number}
     */
    maxLimit: parseInt(process.env.MAX_PAGE_LIMIT || '100', 10)
  }
};

// Freeze the configuration object to prevent modifications
Object.freeze(config);
Object.freeze(config.mongodb);
Object.freeze(config.mongodb.options);
Object.freeze(config.jwt);
Object.freeze(config.cors);
Object.freeze(config.logging);
Object.freeze(config.rateLimit);
Object.freeze(config.pagination);

// Log configuration summary (without sensitive data)
if (nodeEnv === 'development') {
  console.log('Environment Configuration Loaded:');
  console.log(`- Environment: ${config.env}`);
  console.log(`- Port: ${config.port}`);
  console.log(`- Database: ${config.mongodb.dbName}`);
  console.log(`- Log Level: ${config.logging.level}`);
  console.log(`- CORS Origin: ${config.cors.origin}`);
}

module.exports = config;
