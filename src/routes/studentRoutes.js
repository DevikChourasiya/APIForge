const express = require('express');
const {
  createStudent,
  getAllStudents,
  getStudentById,
  replaceStudent,
  updateStudent,
  deleteStudent,
} = require('../controllers/studentController');
const {
  validateCreateStudent,
  validateReplaceStudent,
  validatePatchStudent,
  validateStudentId,
  validateListQuery,
} = require('../middleware/validateStudent');

const router = express.Router();

router
  .route('/')
  .get(validateListQuery, getAllStudents)
  .post(validateCreateStudent, createStudent);

router
  .route('/:id')
  .get(validateStudentId, getStudentById)
  .put(validateReplaceStudent, replaceStudent)
  .patch(validatePatchStudent, updateStudent)
  .delete(validateStudentId, deleteStudent);

module.exports = router;
