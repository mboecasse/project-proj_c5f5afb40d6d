// File: src/routes/healthRoutes.js
// Generated: 2025-10-16 10:20:09 UTC
// Project ID: proj_c5f5afb40d6d
// Task ID: task_abfvsonfwu32


const express = require('express');


const logger = require('../utils/logger');


const mongoose = require('../config/database');


const router = express.Router();

/**
 * GET /health
 * Basic health check endpoint
 * Returns 200 OK if server is running
 * Does not check dependencies
 *
 * @route GET /health
 * @returns {Object} 200 - Health status with timestamp
 */
router.get('/', (req, res) => {
  try {
    const response = {
      status: 'ok',
      timestamp: new Date().toISOString()
    };

    logger.debug('Health check performed', { status: 'ok' });

    res.status(200).json(response);
  } catch (error) {
    logger.error('Health check failed', { error: error.message });
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /health/ready
 * Readiness check endpoint
 * Verifies database connection before returning success
 * Used by orchestration tools to determine if app can serve traffic
 *
 * @route GET /health/ready
 * @returns {Object} 200 - Ready status with database connection info
 * @returns {Object} 503 - Not ready status if database is disconnected
 */
router.get('/ready', async (req, res) => {
  try {
    // Check MongoDB connection status
    // readyState values: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    const dbState = mongoose.connection.readyState;
    const isConnected = dbState === 1;

    if (isConnected) {
      const response = {
        status: 'ready',
        database: 'connected',
        timestamp: new Date().toISOString()
      };

      logger.debug('Readiness check performed', { status: 'ready', database: 'connected' });

      return res.status(200).json(response);
    } else {
      const dbStatus = {
        0: 'disconnected',
        1: 'connected',
        2: 'connecting',
        3: 'disconnecting'
      };

      const response = {
        status: 'not_ready',
        database: dbStatus[dbState] || 'unknown',
        timestamp: new Date().toISOString()
      };

      logger.warn('Readiness check failed - database not ready', {
        status: 'not_ready',
        database: dbStatus[dbState],
        readyState: dbState
      });

      return res.status(503).json(response);
    }
  } catch (error) {
    logger.error('Readiness check error', { error: error.message, stack: error.stack });

    const response = {
      status: 'not_ready',
      database: 'error',
      timestamp: new Date().toISOString()
    };

    res.status(503).json(response);
  }
});

module.exports = router;
