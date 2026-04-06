const usersService = require('./users.service');
const {
  validate,
  createUserSchema,
  updateUserSchema,
  updateStatusSchema,
} = require('../../utils/validators');

/**
 * GET /api/users
 * Optional query param: ?role=viewer|analyst|admin
 */
const listUsers = (req, res, next) => {
  try {
    const users = usersService.listUsers({ role: req.query.role });
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/:id
 */
const getUserById = (req, res, next) => {
  try {
    const user = usersService.getUserById(Number(req.params.id));
    return res.status(200).json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/users
 * Admin creates a user with any role.
 */
const createUser = (req, res, next) => {
  try {
    const data = validate(createUserSchema, req.body);
    const user = usersService.createUser(data.name, data.email, data.password, data.role);
    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/:id
 * Update name / email / role.
 */
const updateUser = (req, res, next) => {
  try {
    const data = validate(updateUserSchema, req.body);
    const user = usersService.updateUser(Number(req.params.id), data);
    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/users/:id/status
 * Activate or deactivate a user.
 */
const setUserStatus = (req, res, next) => {
  try {
    const { is_active } = validate(updateStatusSchema, req.body);
    const user = usersService.setUserStatus(
      Number(req.params.id),
      is_active,
      req.user.id // requesterId — prevents self-deactivation
    );
    return res.status(200).json({
      success: true,
      message: `User ${is_active ? 'activated' : 'deactivated'} successfully`,
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { listUsers, getUserById, createUser, updateUser, setUserStatus };
