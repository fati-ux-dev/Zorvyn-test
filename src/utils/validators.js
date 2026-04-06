const { z } = require('zod');

// ── Shared primitives ──────────────────────────────────────────────────────────

const ROLES = ['viewer', 'analyst', 'admin'];
const RECORD_TYPES = ['income', 'expense'];

// ── Auth schemas ───────────────────────────────────────────────────────────────

const registerSchema = z.object({
  name: z
    .string({ required_error: 'Name is required' })
    .min(2, 'Name must be at least 2 characters')
    .max(100),
  email: z
    .string({ required_error: 'Email is required' })
    .email('Invalid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
  role: z
    .enum(ROLES, { errorMap: () => ({ message: `Role must be one of: ${ROLES.join(', ')}` }) })
    .optional()
    .default('viewer'),
});

const loginSchema = z.object({
  email: z.string({ required_error: 'Email is required' }).email(),
  password: z.string({ required_error: 'Password is required' }),
});

// ── User schemas ───────────────────────────────────────────────────────────────

const createUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(ROLES).default('viewer'),
});

const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  role: z.enum(ROLES).optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided for update',
});

const updateStatusSchema = z.object({
  is_active: z.boolean({ required_error: 'is_active (boolean) is required' }),
});

// ── Financial record schemas ───────────────────────────────────────────────────

const createRecordSchema = z.object({
  amount: z
    .number({ required_error: 'Amount is required', invalid_type_error: 'Amount must be a number' })
    .positive('Amount must be a positive number'),
  type: z.enum(RECORD_TYPES, {
    required_error: 'Type is required',
    errorMap: () => ({ message: `Type must be one of: ${RECORD_TYPES.join(', ')}` }),
  }),
  category: z
    .string({ required_error: 'Category is required' })
    .min(1, 'Category cannot be empty')
    .max(100),
  date: z
    .string({ required_error: 'Date is required' })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  description: z.string().max(500).optional().default(''),
});

const updateRecordSchema = z.object({
  amount: z.number().positive().optional(),
  type: z.enum(RECORD_TYPES).optional(),
  category: z.string().min(1).max(100).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
  description: z.string().max(500).optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: 'At least one field must be provided for update',
});

// ── Query filter schema ────────────────────────────────────────────────────────

const recordFilterSchema = z.object({
  type: z.enum(RECORD_TYPES).optional(),
  category: z.string().optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// ── Validator helper ───────────────────────────────────────────────────────────

/**
 * Validates data against a Zod schema.
 * Returns { data } on success or throws an ApiError with field-level details.
 */
const validate = (schema, data) => {
  const ApiError = require('./ApiError');
  const result = schema.safeParse(data);
  if (!result.success) {
    const errors = result.error.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    throw ApiError.badRequest('Validation failed', errors);
  }
  return result.data;
};

module.exports = {
  registerSchema,
  loginSchema,
  createUserSchema,
  updateUserSchema,
  updateStatusSchema,
  createRecordSchema,
  updateRecordSchema,
  recordFilterSchema,
  validate,
};
