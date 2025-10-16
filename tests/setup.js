// File: tests/setup.js
// Generated: 2025-10-16 10:20:23 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_g81tze7i6lhw


const mongoose = require('mongoose');

const { MongoMemoryServer } = require('mongodb-memory-server');


let mongoServer = null;

/**
 * Global setup - runs once before all tests
 * Initializes MongoDB Memory Server and establishes connection
 */
beforeAll(async () => {
  try {
    // Close any existing connections
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }

    // Create and start MongoDB Memory Server
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();

    // Connect to in-memory database
    await mongoose.connect(mongoUri);

    // Suppress mongoose deprecation warnings in test environment
    mongoose.set('strictQuery', false);
  } catch (error) {
    console.error('Test database setup failed:', error);
    mongoServer = null;
    throw error;
  }
}, 30000); // 30 second timeout for MongoDB Memory Server initialization

/**
 * Clean up after each test
 * Clears all collections to ensure test isolation
 */
afterEach(async () => {
  try {
    const collections = mongoose.connection.collections;

    // Delete all documents from all collections
    for (const key in collections) {
      const collection = collections[key];
      await collection.deleteMany({});
    }
  } catch (error) {
    console.error('Failed to clear test database:', error);
    throw error;
  }
});

/**
 * Global teardown - runs once after all tests complete
 * Closes database connection and stops MongoDB Memory Server
 */
afterAll(async () => {
  try {
    // Drop database
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }

    // Stop MongoDB Memory Server
    if (mongoServer) {
      await mongoServer.stop();
      mongoServer = null;
    }
  } catch (error) {
    console.error('Test database teardown failed:', error);
    throw error;
  }
});

/**
 * Helper function to clear all collections
 * Can be called manually in tests if needed
 *
 * @returns {Promise<void>}
 */


const clearDatabase = async () => {
  const collections = mongoose.connection.collections;

  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
};

/**
 * Helper function to check database connection status
 *
 * @returns {boolean} True if connected, false otherwise
 */


const isConnected = () => {
  return mongoose.connection.readyState === 1;
};

/**
 * Helper function to get database URI
 * Useful for debugging or additional test configuration
 *
 * @returns {string|null} MongoDB URI or null if server not initialized
 */


const getDbUri = () => {
  return mongoServer ? mongoServer.getUri() : null;
};

/**
 * Helper function to create test data
 * Provides utility for seeding common test fixtures
 *
 * @param {Object} Model - Mongoose model to create documents for
 * @param {Array} data - Array of document data to create
 * @returns {Promise<Array>} Created documents
 */


const seedTestData = async (Model, data) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const documents = await Model.insertMany(data, { session });
    await session.commitTransaction();
    return documents;
  } catch (error) {
    await session.abortTransaction();
    console.error('Failed to seed test data:', error);
    throw error;
  } finally {
    session.endSession();
  }
};

// Export helper functions for use in test files
module.exports = {
  clearDatabase,
  isConnected,
  getDbUri,
  seedTestData,
};
