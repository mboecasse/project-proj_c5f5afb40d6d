// File: src/server.js
// Generated: 2025-10-16 10:25:48 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_7s7x0dmoh8ri


const app = require('./app');


const config = require('./config/env');


const logger = require('./utils/logger');

const { connectDB, disconnectDB } = require('./config/database');

// Server instance

let server;

// Shutdown flag to prevent multiple shutdown attempts

let isShuttingDown = false;

/**
 * Start the HTTP server
 * Connects to database first, then starts Express server
 */


const startServer = async () => {
  try {
    // Connect to MongoDB
    logger.info('Connecting to MongoDB...');
    await connectDB();
    logger.info('MongoDB connected successfully');

    // Start HTTP server
    const PORT = config.port || 3000;
    server = app.listen(PORT, () => {
      logger.info(`Server running in ${config.nodeEnv} mode on port ${PORT}`);
      logger.info(`Process ID: ${process.pid}`);
    });

    // Handle server errors
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${PORT} is already in use`);
      } else {
        logger.error('Server error:', { error: error.message, stack: error.stack });
      }
      process.exit(1);
    });

  } catch (error) {
    logger.error('Failed to start server:', { error: error.message, stack: error.stack });
    process.exit(1);
  }
};

/**
 * Graceful shutdown handler
 * Closes server and database connections cleanly
 *
 * @param {string} signal - The signal that triggered shutdown
 */


const gracefulShutdown = async (signal) => {
  // Prevent multiple shutdown attempts
  if (isShuttingDown) {
    logger.warn('Shutdown already in progress, ignoring signal:', signal);
    return;
  }

  isShuttingDown = true;
  logger.info(`${signal} received. Starting graceful shutdown...`);

  // Set a timeout for forced shutdown (10 seconds)
  const forceShutdownTimer = setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);

  try {
    // Close HTTP server (stop accepting new connections)
    if (server) {
      logger.info('Closing HTTP server...');
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Server close timeout'));
        }, 9000);

        server.close((error) => {
          clearTimeout(timeout);
          if (error) {
            logger.error('Error closing HTTP server:', { error: error.message });
            reject(error);
          } else {
            logger.info('HTTP server closed successfully');
            resolve();
          }
        });
      });
    }

    // Close database connection
    logger.info('Closing database connection...');
    await disconnectDB();
    logger.info('Database connection closed successfully');

    // Clear the force shutdown timer
    clearTimeout(forceShutdownTimer);

    logger.info('Graceful shutdown completed successfully');
    process.exit(0);

  } catch (error) {
    logger.error('Error during graceful shutdown:', { error: error.message, stack: error.stack });
    clearTimeout(forceShutdownTimer);
    process.exit(1);
  }
};

/**
 * Handle uncaught exceptions
 * Log the error and exit immediately (application state is corrupted)
 */
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception - exiting immediately:', {
    error: error.message,
    stack: error.stack,
    type: 'uncaughtException'
  });

  // Give logger time to flush before exiting
  setTimeout(() => {
    process.exit(1);
  }, 100);
});

/**
 * Handle unhandled promise rejections
 * Log the error and initiate graceful shutdown
 */
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection:', {
    reason: reason instanceof Error ? reason.message : reason,
    stack: reason instanceof Error ? reason.stack : undefined,
    promise: promise,
    type: 'unhandledRejection'
  });

  // Give logger time to flush before exiting
  setTimeout(async () => {
    await gracefulShutdown('unhandledRejection');
  }, 100);
});

/**
 * Handle SIGTERM signal (Docker/Kubernetes termination)
 */
process.on('SIGTERM', async () => {
  await gracefulShutdown('SIGTERM');
});

/**
 * Handle SIGINT signal (Ctrl+C in terminal)
 */
process.on('SIGINT', async () => {
  await gracefulShutdown('SIGINT');
});

/**
 * Handle warning events
 */
process.on('warning', (warning) => {
  logger.warn('Process warning:', {
    name: warning.name,
    message: warning.message,
    stack: warning.stack
  });
});

// Start the server
startServer();

module.exports = { startServer, gracefulShutdown };
