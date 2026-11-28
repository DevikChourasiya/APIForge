const env = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const Student = require('../models/Student');

const SAMPLE_STUDENTS = [
  {
    name: 'Aarav Sharma',
    rollNumber: 'CS2024001',
    email: 'aarav.sharma@university.edu',
    course: 'B.Tech',
    branch: 'Computer Science',
    year: 2,
  },
  {
    name: 'Priya Nair',
    rollNumber: 'CS2024002',
    email: 'priya.nair@university.edu',
    course: 'B.Tech',
    branch: 'Data Science',
    year: 3,
  },
  {
    name: 'Rohan Verma',
    rollNumber: 'EC2023015',
    email: 'rohan.verma@university.edu',
    course: 'B.Tech',
    branch: 'Electronics and Communication',
    year: 4,
  },
  {
    name: 'Ananya Iyer',
    rollNumber: 'MCA2025008',
    email: 'ananya.iyer@university.edu',
    course: 'MCA',
    branch: 'Software Engineering',
    year: 1,
  },
  {
    name: 'Kabir Mehta',
    rollNumber: 'MT2024011',
    email: 'kabir.mehta@university.edu',
    course: 'M.Tech',
    branch: 'Artificial Intelligence',
    year: 2,
  },
];

async function seedDatabase() {
  try {
    await connectDB(env.mongodbUri);

    for (const studentData of SAMPLE_STUDENTS) {
      await Student.updateOne(
        { rollNumber: studentData.rollNumber },
        { $setOnInsert: studentData },
        { upsert: true }
      );
    }

    const total = await Student.countDocuments();
    console.log(`[Seed] Completed successfully. Total students in DB: ${total}`);
  } catch (error) {
    console.error('[Seed] Failed:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

seedDatabase();
