const recordsService = require('./records.service');
const {
  validate,
  createRecordSchema,
  updateRecordSchema,
  recordFilterSchema,
} = require('../../utils/validators');

/**
 * GET /api/records
 * All authenticated roles. Supports ?type, ?category, ?from, ?to, ?page, ?limit
 */
const listRecords = (req, res, next) => {
  try {
    const filters = validate(recordFilterSchema, req.query);
    const result = recordsService.listRecords(filters);
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/records/:id
 */
const getRecordById = (req, res, next) => {
  try {
    const record = recordsService.getRecordById(Number(req.params.id));
    return res.status(200).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/records — Admin only
 */
const createRecord = (req, res, next) => {
  try {
    const data = validate(createRecordSchema, req.body);
    const record = recordsService.createRecord(data, req.user.id);
    return res.status(201).json({
      success: true,
      message: 'Financial record created successfully',
      data: record,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/records/:id — Admin only
 */
const updateRecord = (req, res, next) => {
  try {
    const data = validate(updateRecordSchema, req.body);
    const record = recordsService.updateRecord(Number(req.params.id), data);
    return res.status(200).json({
      success: true,
      message: 'Financial record updated successfully',
      data: record,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/records/:id — Admin only (soft delete)
 */
const deleteRecord = (req, res, next) => {
  try {
    const result = recordsService.deleteRecord(Number(req.params.id));
    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

module.exports = { listRecords, getRecordById, createRecord, updateRecord, deleteRecord };
