const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const { authenticate } = require('../../middleware/auth');

// POST /api/auth/register — public
router.post('/register', authController.register);

// POST /api/auth/login — public
router.post('/login', authController.login);

// GET /api/auth/me — authenticated users only
router.get('/me', authenticate, authController.me);

module.exports = router;
