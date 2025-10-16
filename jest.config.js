// File: jest.config.js
// Generated: 2025-10-16 10:20:36 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_zffw5t42ex8r

module.exports = {
  // Use Node.js environment for Express/MongoDB testing
  testEnvironment: 'node',

  // Coverage configuration
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js', // Exclude server entry point
    '!src/**/*.test.js',
    '!src/**/__tests__/**'
  ],

  // Coverage thresholds to enforce code quality
  coverageThresholds: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70
    }
  },

  // Test file patterns
  testMatch: [
    '**/__tests__/**/*.js',
    '**/*.test.js'
  ],

  // Setup and teardown files for MongoDB Memory Server
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  globalTeardown: '<rootDir>/tests/teardown.js',

  // Increase timeout for database operations
  testTimeout: 10000,

  // Clear mocks between tests to prevent pollution
  clearMocks: true,
  resetMocks: true,
  restoreMocks: true,

  // Verbose output for better debugging
  verbose: true,

  // Reset modules between tests for consistent isolation
  resetModules: true,

  // Coverage reporters
  coverageReporters: ['text', 'lcov', 'json', 'html'],

  // Ignore patterns
  testPathIgnorePatterns: [
    '/node_modules/',
    '/coverage/'
  ],

  // Module paths (if using aliases in the future)
  moduleDirectories: ['node_modules', 'src'],

  // Detect open handles (useful for debugging async issues)
  detectOpenHandles: true
};
