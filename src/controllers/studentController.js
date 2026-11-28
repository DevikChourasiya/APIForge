const Student = require('../models/Student');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Escapes special RegExp characters in user-supplied query strings
 * to prevent unintended pattern matching or ReDoS.
 * @param {string} value
 * @returns {string}
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks whether another student record already uses the provided rollNumber or email.
 * Throws a 409 Conflict AppError with field-level details if a duplicate is found.
 * @param {{ rollNumber?: string, email?: string }} fields
 * @param {string|null} [excludeId=null]
 */
async function assertNoDuplicates({ rollNumber, email }, excludeId = null) {
  const orClauses = [];
  if (rollNumber) {
    orClauses.push({ rollNumber: rollNumber.trim().toUpperCase() });
  }
  if (email) {
    orClauses.push({ email: email.trim().toLowerCase() });
  }

  if (orClauses.length === 0) return;

  const query = { $or: orClauses };
  if (excludeId) {
    query._id = { $ne: excludeId };
  }

  const existing = await Student.find(query)
    .select('rollNumber email')
    .lean();

  if (existing.length === 0) return;

  const normalizedRoll = rollNumber ? rollNumber.trim().toUpperCase() : null;
  const normalizedEmail = email ? email.trim().toLowerCase() : null;
  const details = [];

  if (
    normalizedRoll &&
    existing.some((doc) => doc.rollNumber === normalizedRoll)
  ) {
    details.push({
      field: 'rollNumber',
      value: normalizedRoll,
      message: `rollNumber '${normalizedRoll}' is already registered`,
    });
  }

  if (
    normalizedEmail &&
    existing.some((doc) => doc.email === normalizedEmail)
  ) {
    details.push({
      field: 'email',
      value: normalizedEmail,
      message: `email '${normalizedEmail}' is already registered`,
    });
  }

  const conflictingFields = details.map((d) => d.field).join(' and ');
  throw new AppError(
    `A student with this ${conflictingFields} already exists`,
    409,
    'DUPLICATE_RECORD',
    details
  );
}

/**
 * POST /api/v1/students
 * Creates a new student record.
 */
const createStudent = asyncHandler(async (req, res) => {
  const { name, rollNumber, email, course, branch, year } = req.body;

  await assertNoDuplicates({ rollNumber, email });

  const student = await Student.create({
    name,
    rollNumber,
    email,
    course,
    branch,
    year,
  });

  res.status(201).json({
    success: true,
    message: 'Student record created successfully',
    data: student,
  });
});

/**
 * GET /api/v1/students
 * Retrieves all student records with optional search, filtering, pagination, and sorting.
 */
const getAllStudents = asyncHandler(async (req, res) => {
  const {
    search,
    name,
    rollNumber,
    course,
    branch,
    year,
    page = 1,
    limit = 20,
    sort = '-createdAt',
  } = req.query;

  const filter = {};
  const activeFilters = {};

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { rollNumber: regex }, { course: regex }];
    activeFilters.search = search;
  }

  if (name) {
    filter.name = new RegExp(escapeRegex(name), 'i');
    activeFilters.name = name;
  }

  if (rollNumber) {
    filter.rollNumber = new RegExp(escapeRegex(rollNumber), 'i');
    activeFilters.rollNumber = rollNumber;
  }

  if (course) {
    filter.course = new RegExp(escapeRegex(course), 'i');
    activeFilters.course = course;
  }

  if (branch) {
    filter.branch = new RegExp(escapeRegex(branch), 'i');
    activeFilters.branch = branch;
  }

  if (year !== undefined && year !== '') {
    filter.year = Number(year);
    activeFilters.year = Number(year);
  }

  const pageNum = Number(page);
  const limitNum = Number(limit);
  const skip = (pageNum - 1) * limitNum;

  const [students, total] = await Promise.all([
    Student.find(filter).sort(sort).skip(skip).limit(limitNum),
    Student.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limitNum);

  res.status(200).json({
    success: true,
    message: 'Students retrieved successfully',
    count: students.length,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages,
      hasNextPage: pageNum < totalPages,
      hasPrevPage: pageNum > 1,
    },
    filters: activeFilters,
    data: students,
  });
});

/**
 * GET /api/v1/students/:id
 * Retrieves a single student record by MongoDB ObjectId.
 */
const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);

  if (!student) {
    throw new AppError(
      `Student with ID '${req.params.id}' not found`,
      404,
      'STUDENT_NOT_FOUND'
    );
  }

  res.status(200).json({
    success: true,
    message: 'Student record retrieved successfully',
    data: student,
  });
});

/**
 * PUT /api/v1/students/:id
 * Fully replaces an existing student record.
 */
const replaceStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, rollNumber, email, course, branch, year } = req.body;

  const existing = await Student.findById(id);
  if (!existing) {
    throw new AppError(
      `Student with ID '${id}' not found`,
      404,
      'STUDENT_NOT_FOUND'
    );
  }

  await assertNoDuplicates({ rollNumber, email }, id);

  const updated = await Student.findByIdAndUpdate(
    id,
    { name, rollNumber, email, course, branch, year },
    {
      new: true,
      runValidators: true,
      overwrite: false,
    }
  );

  res.status(200).json({
    success: true,
    message: 'Student record replaced successfully',
    data: updated,
  });
});

/**
 * PATCH /api/v1/students/:id
 * Partially updates specified fields of an existing student record.
 */
const updateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await Student.findById(id);
  if (!existing) {
    throw new AppError(
      `Student with ID '${id}' not found`,
      404,
      'STUDENT_NOT_FOUND'
    );
  }

  const updateFields = {};
  const allowedFields = ['name', 'rollNumber', 'email', 'course', 'branch', 'year'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updateFields[field] = req.body[field];
    }
  }

  await assertNoDuplicates(
    {
      rollNumber: updateFields.rollNumber,
      email: updateFields.email,
    },
    id
  );

  const updated = await Student.findByIdAndUpdate(
    id,
    { $set: updateFields },
    {
      new: true,
      runValidators: true,
    }
  );

  res.status(200).json({
    success: true,
    message: 'Student record updated successfully',
    data: updated,
  });
});

/**
 * DELETE /api/v1/students/:id
 * Permanently removes a student record by MongoDB ObjectId.
 */
const deleteStudent = asyncHandler(async (req, res) => {
  const deleted = await Student.findByIdAndDelete(req.params.id);

  if (!deleted) {
    throw new AppError(
      `Student with ID '${req.params.id}' not found`,
      404,
      'STUDENT_NOT_FOUND'
    );
  }

  res.status(200).json({
    success: true,
    message: 'Student record deleted successfully',
    data: deleted,
  });
});

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  replaceStudent,
  updateStudent,
  deleteStudent,
};
