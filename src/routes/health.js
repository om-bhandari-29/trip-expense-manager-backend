const express = require('express');
const { pool } = require('../config/database');

const router = express.Router();

router.get('/', async (req, res) => {
  const timestamp = new Date().toISOString();

  try {
    await pool.query('SELECT 1');
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      uptime: process.uptime(),
      timestamp,
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      uptime: process.uptime(),
      timestamp,
    });
  }
});

module.exports = router;
