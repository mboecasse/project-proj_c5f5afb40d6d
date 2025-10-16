// File: src/config/database.js
// Generated: 2025-10-16 10:21:16 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_0yrzu38hx829


const mongoose = require('mongoose');

async * All files must import from this module - NEVER create direct connections elsewhere.
 *
 * Features:
 * - Singleton connection pattern
 * - Automatic retry logic with exponential backoff
 * - Comprehensive event handling
 * - Graceful shutdown on process termination
 * - Production-ready error handling
 *
 * @module config/database
 */

// Connection state tracking

let isConnecting = false;

let retryCount = 0;


const MAX_RETRIES = 5;


const INITIAL_RETRY_DELAY = 1000; // 1 second

/**
 * Mongoose connection options for production readiness
 */


const options = {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4, // Use IPv4, skip trying IPv6
  maxPoolSize: 10,
  minPoolSize: 2,
  maxIdleTimeMS: 30000,
  connectTimeoutMS: 10000,
};

/**
 * Connect to MongoDB with retry logic
 *
 * Implements exponential backoff strategy for connection retries.
 * Will attempt up to MAX_RETRIES times before giving up.
 *
 * @returns {Promise<void>} Resolves when connected successfully
 * @throws {Error} If connection fails after all retries
 */


const connectDB = async () => {
  // Validate MONGODB_URI exists
  if (!process.env.MONGODB_URI) {
    const error = new Error('MONGODB_URI environment variable is not defined');
    console.error('❌ Database Configuration Error:', error.message);
    throw error;
  }

  // Prevent multiple simultaneous connection attempts
  if (isConnecting) {
    console.log('⏳ Connection attempt already in progress, skipping...');
    return;
  }

  // Check if already connected
  if (mongoose.connection.readyState === 1) {
    console.log('✅ Already connected to MongoDB');
    return;
  }

  isConnecting = true;

  try {
    // Enable debug mode in development
    if (process.env.NODE_ENV === 'development') {
      mongoose.set('debug', true);
    }

    await mongoose.connect(process.env.MONGODB_URI, options);

    // Reset retry count on successful connection
    retryCount = 0;
    isConnecting = false;

    console.log(`✅ MongoDB connected successfully: ${mongoose.connection.name}`);

  } catch (error) {
    isConnecting = false;

    // Log error with appropriate detail level
    if (process.env.NODE_ENV === 'development') {
      console.error('❌ MongoDB connection error:', error);
    } else {
      // Sanitize error in production (don't expose credentials)
      console.error('❌ MongoDB connection error:', error.message);
    }

    // Implement retry logic with exponential backoff
    if (retryCount < MAX_RETRIES) {
      const delay = INITIAL_RETRY_DELAY * Math.pow(2, retryCount);
      retryCount++;

      console.log(`🔄 Retrying connection (${retryCount}/${MAX_RETRIES}) in ${delay}ms...`);

      // Wait and retry
      await new Promise(resolve => setTimeout(resolve, delay));
      return connectDB(); // Recursive retry
    } else {
      // Max retries exceeded
      const maxRetriesError = new Error(
        `Failed to connect to MongoDB after ${MAX_RETRIES} attempts: ${error.message}`
      );
      console.error('❌ Max connection retries exceeded');
      throw maxRetriesError;
    }
  }
};

/**
 * Disconnect from MongoDB
 *
 * Useful for testing and graceful shutdown scenarios.
 *
 * @returns {Promise<void>} Resolves when disconnected
 */


const disconnectDB = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('🔌 MongoDB connection closed');
    }
  } catch (error) {
    console.error('❌ Error closing MongoDB connection:', error.message);
    throw error;
  }
};

/**
 * Check if database is connected
 *
 * @returns {boolean} True if connected, false otherwise
 */


const isConnected = () => {
  return mongoose.connection.readyState === 1;
};

/**
 * Get current connection state
 *
 * @returns {string} Connection state description
 */


const getConnectionState = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};

// ============================================================================
// CONNECTION EVENT HANDLERS
// ============================================================================

/**
 * Handle successful connection
 */
mongoose.connection.on('connected', () => {
  console.log(`📡 Mongoose connected to: ${mongoose.connection.name}`);
});

/**
 * Handle connection errors
 */
mongoose.connection.on('error', (err) => {
  if (process.env.NODE_ENV === 'development') {
    console.error('❌ Mongoose connection error:', err);
  } else {
    console.error('❌ Mongoose connection error:', err.message);
  }

  // Attempt reconnection if not already retrying
  if (!isConnecting && retryCount < MAX_RETRIES) {
    console.log('🔄 Attempting to reconnect...');
    setTimeout(() => connectDB(), INITIAL_RETRY_DELAY);
  }
});

/**
 * Handle disconnection
 */
mongoose.connection.on('disconnected', () => {
  console.log('🔌 Mongoose disconnected from MongoDB');

  // Attempt reconnection if not intentional and not already retrying
  if (!isConnecting && retryCount < MAX_RETRIES && process.env.NODE_ENV !== 'test') {
    console.log('🔄 Attempting to reconnect...');
    setTimeout(() => connectDB(), INITIAL_RETRY_DELAY);
  }
});

/**
 * Handle successful reconnection
 */
mongoose.connection.on('reconnected', () => {
  console.log('✅ Mongoose reconnected to MongoDB');
  retryCount = 0; // Reset retry count on successful reconnection
});

// ============================================================================
// GRACEFUL SHUTDOWN HANDLERS
// ============================================================================

/**
 * Graceful shutdown handler
 *
 * Ensures database connection is properly closed before process exits.
 *
 * @param {string} signal - The termination signal received
 */


const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received: closing MongoDB connection...`);

  try {
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed through app termination');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error during graceful shutdown:', err.message);
    process.exit(1);
  }
};

// Register shutdown handlers for various termination signals
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// ============================================================================
// EXPORTS
// ============================================================================

module.exports = {
  connectDB,
  disconnectDB,
  isConnected,
  getConnectionState,
  mongoose,
};
