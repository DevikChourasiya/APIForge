const { body, param, query, validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

const ALLOWED_UPDATE_FIELDS = [
  'name',
  'rollNumber',
  'email',
  'course',
  'branch',
  'year',
];

const ALLOWED_SORT_FIELDS = [
  'name',
  '-name',
  'rollNumber',
  '-rollNumber',
  'course',
  '-course',
  'branch',
  '-branch',
  'year',
  '-year',
  'createdAt',
  '-createdAt',
  'updatedAt',
  '-updatedAt',
];

const ROLL_NUMBER_PATTERN = /^[A-Za-z0-9_-]{3,30}$/;

/**
 * Formats express-validator errors into a structured AppError.
 */
function handleValidationErrors(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((err) => ({
      field: err.path || err.param || 'body',
      message: err.msg,
      ...(err.value !== undefined ? { value: err.value } : {}),
    }));

    return next(
      new AppError(
        'Request validation failed',
        400,
        'VALIDATION_ERROR',
        details
      )
    );
  }
  return next();
}

/**
 * Ensures PATCH requests contain at least one recognized updatable field.
 */
function ensureNonEmptyPatchBody(req, _res, next) {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return next(
      new AppError(
        'Request body must be a valid JSON object',
        400,
        'INVALID_REQUEST_BODY'
      )
    );
  }

  const providedUpdatableFields = ALLOWED_UPDATE_FIELDS.filter(
    (field) => req.body[field] !== undefined
  );

  if (providedUpdatableFields.length === 0) {
    return next(
      new AppError(
        `At least one updatable field (${ALLOWED_UPDATE_FIELDS.join(', ')}) must be provided`,
        400,
        'EMPTY_UPDATE_PAYLOAD'
      )
    );
  }

  return next();
}

/**
 * Rejects unrecognized fields in request bodies to prevent mass-assignment or typos.
 */
function rejectUnknownFields(req, _res, next) {
  if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
    const unknownFields = Object.keys(req.body).filter(
      (key) => !ALLOWED_UPDATE_FIELDS.includes(key)
    );
    if (unknownFields.length > 0) {
      return next(
        new AppError(
          `Unknown field(s) in request body: ${unknownFields.join(', ')}`,
          400,
          'UNKNOWN_FIELDS',
          unknownFields.map((field) => ({
            field,
            message: `Field '${field}' is not allowed`,
          }))
        )
      );
    }
  }
  return next();
}

const requiredStudentRules = [
  body('name')
    .exists({ values: 'falsy' })
    .withMessage('Student name is required')
    .bail()
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),

  body('rollNumber')
    .exists({ values: 'falsy' })
    .withMessage('Roll number is required')
    .bail()
    .isString()
    .withMessage('Roll number must be a string')
    .trim()
    .matches(ROLL_NUMBER_PATTERN)
    .withMessage(
      'Roll number must be 3-30 characters and contain only letters, numbers, hyphens, or underscores'
    )
    .toUpperCase(),

  body('email')
    .exists({ values: 'falsy' })
    .withMessage('Email address is required')
    .bail()
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters')
    .toLowerCase(),

  body('course')
    .exists({ values: 'falsy' })
    .withMessage('Course is required')
    .bail()
    .isString()
    .withMessage('Course must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Course must be between 2 and 100 characters'),

  body('branch')
    .exists({ values: 'falsy' })
    .withMessage('Branch is required')
    .bail()
    .isString()
    .withMessage('Branch must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Branch must be between 2 and 100 characters'),

  body('year')
    .exists({ values: 'null' })
    .withMessage('Academic year is required')
    .bail()
    .custom((value) => typeof value !== 'boolean')
    .withMessage('Year must be an integer between 1 and 6')
    .isInt({ min: 1, max: 6 })
    .withMessage('Year must be an integer between 1 and 6')
    .toInt(),
];

const optionalStudentRules = [
  body('name')
    .optional()
    .isString()
    .withMessage('Name must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),

  body('rollNumber')
    .optional()
    .isString()
    .withMessage('Roll number must be a string')
    .trim()
    .matches(ROLL_NUMBER_PATTERN)
    .withMessage(
      'Roll number must be 3-30 characters and contain only letters, numbers, hyphens, or underscores'
    )
    .toUpperCase(),

  body('email')
    .optional()
    .isString()
    .withMessage('Email must be a string')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 254 })
    .withMessage('Email cannot exceed 254 characters')
    .toLowerCase(),

  body('course')
    .optional()
    .isString()
    .withMessage('Course must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Course must be between 2 and 100 characters'),

  body('branch')
    .optional()
    .isString()
    .withMessage('Branch must be a string')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Branch must be between 2 and 100 characters'),

  body('year')
    .optional()
    .custom((value) => typeof value !== 'boolean')
    .withMessage('Year must be an integer between 1 and 6')
    .isInt({ min: 1, max: 6 })
    .withMessage('Year must be an integer between 1 and 6')
    .toInt(),
];

const validateStudentId = [
  param('id')
    .isMongoId()
    .withMessage('Invalid student ID format. Must be a valid 24-character MongoDB ObjectId'),
  handleValidationErrors,
];

const validateListQuery = [
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query cannot exceed 100 characters'),

  query('name')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Name filter cannot exceed 100 characters'),

  query('rollNumber')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 30 })
    .withMessage('Roll number filter cannot exceed 30 characters'),

  query('course')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Course filter cannot exceed 100 characters'),

  query('branch')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Branch filter cannot exceed 100 characters'),

  query('year')
    .optional()
    .isInt({ min: 1, max: 6 })
    .withMessage('Year filter must be an integer between 1 and 6')
    .toInt(),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer')
    .toInt(),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be an integer between 1 and 100')
    .toInt(),

  query('sort')
    .optional()
    .isIn(ALLOWED_SORT_FIELDS)
    .withMessage(
      `Sort must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`
    ),

  handleValidationErrors,
];

const validateCreateStudent = [
  rejectUnknownFields,
  ...requiredStudentRules,
  handleValidationErrors,
];

const validateReplaceStudent = [
  ...validateStudentId,
  rejectUnknownFields,
  ...requiredStudentRules,
  handleValidationErrors,
];

const validatePatchStudent = [
  ...validateStudentId,
  ensureNonEmptyPatchBody,
  rejectUnknownFields,
  ...optionalStudentRules,
  handleValidationErrors,
];

module.exports = {
  validateCreateStudent,
  validateReplaceStudent,
  validatePatchStudent,
  validateStudentId,
  validateListQuery,
  ALLOWED_UPDATE_FIELDS,
  ALLOWED_SORT_FIELDS,
};
