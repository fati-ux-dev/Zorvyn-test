const express = require('express');
const router = express.Router();
const usersController = require('./users.controller');
const { authenticate } = require('../../middleware/auth');
const { adminOnly } = require('../../middleware/rbac');

// All user-management routes require authentication + admin role

// GET /api/users
router.get('/', authenticate, adminOnly, usersController.listUsers);

// GET /api/users/:id
router.get('/:id', authenticate, adminOnly, usersController.getUserById);

// POST /api/users
router.post('/', authenticate, adminOnly, usersController.createUser);

// PATCH /api/users/:id — update name / email / role
router.patch('/:id', authenticate, adminOnly, usersController.updateUser);

// PATCH /api/users/:id/status — activate or deactivate
router.patch('/:id/status', authenticate, adminOnly, usersController.setUserStatus);

module.exports = router;
