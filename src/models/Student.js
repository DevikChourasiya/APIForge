const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLL_NUMBER_REGEX = /^[A-Z0-9_-]{3,30}$/;

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    rollNumber: {
      type: String,
      required: [true, 'Roll number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      match: [
        ROLL_NUMBER_REGEX,
        'Roll number must be 3-30 characters and contain only letters, numbers, hyphens, or underscores',
      ],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: [254, 'Email cannot exceed 254 characters'],
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    course: {
      type: String,
      required: [true, 'Course is required'],
      trim: true,
      minlength: [2, 'Course must be at least 2 characters long'],
      maxlength: [100, 'Course cannot exceed 100 characters'],
    },
    branch: {
      type: String,
      required: [true, 'Branch is required'],
      trim: true,
      minlength: [2, 'Branch must be at least 2 characters long'],
      maxlength: [100, 'Branch cannot exceed 100 characters'],
    },
    year: {
      type: Number,
      required: [true, 'Academic year is required'],
      min: [1, 'Year must be between 1 and 6'],
      max: [6, 'Year must be between 1 and 6'],
      validate: {
        validator: Number.isInteger,
        message: 'Year must be an integer',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        return ret;
      },
    },
  }
);

// Compound and search-friendly indexes
studentSchema.index({ name: 1 });
studentSchema.index({ course: 1 });
studentSchema.index({ branch: 1, year: 1 });

const Student = mongoose.model('Student', studentSchema);

module.exports = Student;
