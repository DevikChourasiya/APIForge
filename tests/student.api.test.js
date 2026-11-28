process.env.NODE_ENV = 'test';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const env = require('../src/config/env');
const { connectDB, disconnectDB } = require('../src/config/db');
const Student = require('../src/models/Student');

const SAMPLE_STUDENT_1 = {
  name: 'Aarav Sharma',
  rollNumber: 'cs2024001',
  email: 'Aarav.Sharma@University.edu',
  course: 'B.Tech',
  branch: 'Computer Science',
  year: 2,
};

const SAMPLE_STUDENT_2 = {
  name: 'Priya Nair',
  rollNumber: 'MCA2025002',
  email: 'priya.nair@university.edu',
  course: 'MCA',
  branch: 'Data Science',
  year: 1,
};

const SAMPLE_STUDENT_3 = {
  name: 'Rohan Verma',
  rollNumber: 'EC2023015',
  email: 'rohan.verma@university.edu',
  course: 'B.Tech',
  branch: 'Electronics',
  year: 4,
};

describe('APIForge – Student Records API Integration Tests', () => {
  before(async () => {
    await connectDB(env.mongodbTestUri);
    await Student.syncIndexes();
  });

  beforeEach(async () => {
    await Student.deleteMany({});
  });

  after(async () => {
    await Student.deleteMany({});
    await disconnectDB();
  });

  describe('Health & Documentation Endpoints', () => {
    it('GET / returns API metadata and navigation links', async () => {
      const res = await request(app).get('/').expect(200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.links.swaggerDocs, '/api-docs');
      assert.equal(res.body.links.students, '/api/v1/students');
    });

    it('GET /api/v1/health confirms active MongoDB connectivity', async () => {
      const res = await request(app).get('/api/v1/health').expect(200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.data.status, 'ok');
      assert.equal(res.body.data.database, 'connected');
    });

    it('GET /api-docs.json serves valid OpenAPI 3.0 specification', async () => {
      const res = await request(app).get('/api-docs.json').expect(200);
      assert.equal(res.body.openapi, '3.0.3');
      assert.match(res.body.info.title, /APIForge/);
      assert.ok(res.body.paths['/api/v1/students']);
      assert.ok(res.body.paths['/api/v1/students/{id}']);
    });

    it('GET /api-docs/ renders Swagger UI HTML', async () => {
      const res = await request(app).get('/api-docs/').expect(200);
      assert.match(res.text, /swagger-ui/i);
    });
  });

  describe('POST /api/v1/students (Create & Validation)', () => {
    it('creates a valid student and normalizes rollNumber & email', async () => {
      const res = await request(app)
        .post('/api/v1/students')
        .send(SAMPLE_STUDENT_1)
        .expect(201);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.name, 'Aarav Sharma');
      assert.equal(res.body.data.rollNumber, 'CS2024001');
      assert.equal(res.body.data.email, 'aarav.sharma@university.edu');
      assert.equal(res.body.data.course, 'B.Tech');
      assert.equal(res.body.data.branch, 'Computer Science');
      assert.equal(res.body.data.year, 2);
      assert.ok(res.body.data._id);
      assert.ok(res.body.data.createdAt);
    });

    it('rejects missing required fields with 400 VALIDATION_ERROR', async () => {
      const res = await request(app)
        .post('/api/v1/students')
        .send({ name: 'Incomplete' })
        .expect(400);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
      const fields = res.body.error.details.map((d) => d.field);
      assert.ok(fields.includes('rollNumber'));
      assert.ok(fields.includes('email'));
      assert.ok(fields.includes('course'));
      assert.ok(fields.includes('branch'));
      assert.ok(fields.includes('year'));
    });

    it('rejects invalid email, rollNumber format, and out-of-range year', async () => {
      const res = await request(app)
        .post('/api/v1/students')
        .send({
          name: 'A',
          rollNumber: '!!',
          email: 'invalid-email',
          course: 'B.Tech',
          branch: 'CS',
          year: 8,
        })
        .expect(400);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
      const fields = res.body.error.details.map((d) => d.field);
      assert.ok(fields.includes('name'));
      assert.ok(fields.includes('rollNumber'));
      assert.ok(fields.includes('email'));
      assert.ok(fields.includes('year'));
    });

    it('rejects unknown fields in request payload with 400 UNKNOWN_FIELDS', async () => {
      const res = await request(app)
        .post('/api/v1/students')
        .send({ ...SAMPLE_STUDENT_1, isAdmin: true })
        .expect(400);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'UNKNOWN_FIELDS');
    });

    it('prevents duplicate rollNumber (case-insensitive) with 409 Conflict', async () => {
      await request(app)
        .post('/api/v1/students')
        .send(SAMPLE_STUDENT_1)
        .expect(201);

      const res = await request(app)
        .post('/api/v1/students')
        .send({
          ...SAMPLE_STUDENT_2,
          rollNumber: 'CS2024001',
        })
        .expect(409);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'DUPLICATE_RECORD');
      assert.equal(res.body.error.details[0].field, 'rollNumber');
    });

    it('prevents duplicate email (case-insensitive) with 409 Conflict', async () => {
      await request(app)
        .post('/api/v1/students')
        .send(SAMPLE_STUDENT_1)
        .expect(201);

      const res = await request(app)
        .post('/api/v1/students')
        .send({
          ...SAMPLE_STUDENT_2,
          email: 'AARAV.SHARMA@UNIVERSITY.EDU',
        })
        .expect(409);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'DUPLICATE_RECORD');
      assert.equal(res.body.error.details[0].field, 'email');
    });
  });

  describe('GET /api/v1/students (Read, Search, Filtering, Pagination)', () => {
    beforeEach(async () => {
      await Student.create([
        {
          ...SAMPLE_STUDENT_1,
          rollNumber: 'CS2024001',
          email: 'aarav.sharma@university.edu',
        },
        SAMPLE_STUDENT_2,
        SAMPLE_STUDENT_3,
      ]);
    });

    it('retrieves all students with pagination metadata', async () => {
      const res = await request(app)
        .get('/api/v1/students?page=1&limit=2&sort=name')
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.count, 2);
      assert.equal(res.body.pagination.total, 3);
      assert.equal(res.body.pagination.totalPages, 2);
      assert.equal(res.body.pagination.hasNextPage, true);
      assert.equal(res.body.data[0].name, 'Aarav Sharma');
      assert.equal(res.body.data[1].name, 'Priya Nair');
    });

    it('filters students by name query parameter', async () => {
      const res = await request(app)
        .get('/api/v1/students?name=priya')
        .expect(200);

      assert.equal(res.body.count, 1);
      assert.equal(res.body.data[0].rollNumber, 'MCA2025002');
    });

    it('filters students by rollNumber query parameter', async () => {
      const res = await request(app)
        .get('/api/v1/students?rollNumber=ec2023')
        .expect(200);

      assert.equal(res.body.count, 1);
      assert.equal(res.body.data[0].name, 'Rohan Verma');
    });

    it('filters students by course and year query parameters', async () => {
      const res = await request(app)
        .get('/api/v1/students?course=B.Tech&year=4')
        .expect(200);

      assert.equal(res.body.count, 1);
      assert.equal(res.body.data[0].rollNumber, 'EC2023015');
    });

    it('supports unified search across name, rollNumber, and course', async () => {
      const byCourse = await request(app)
        .get('/api/v1/students?search=MCA')
        .expect(200);
      assert.equal(byCourse.body.count, 1);
      assert.equal(byCourse.body.data[0].name, 'Priya Nair');

      const byRoll = await request(app)
        .get('/api/v1/students?search=CS2024001')
        .expect(200);
      assert.equal(byRoll.body.count, 1);
      assert.equal(byRoll.body.data[0].name, 'Aarav Sharma');
    });

    it('retrieves an individual student by ID', async () => {
      const created = await Student.findOne({ rollNumber: 'CS2024001' });
      const res = await request(app)
        .get(`/api/v1/students/${created._id}`)
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.rollNumber, 'CS2024001');
    });
  });

  describe('PUT & PATCH /api/v1/students/:id (Update)', () => {
    let student1;
    let student2;

    beforeEach(async () => {
      student1 = await Student.create({
        ...SAMPLE_STUDENT_1,
        rollNumber: 'CS2024001',
        email: 'aarav.sharma@university.edu',
      });
      student2 = await Student.create(SAMPLE_STUDENT_2);
    });

    it('replaces all student fields via PUT', async () => {
      const res = await request(app)
        .put(`/api/v1/students/${student1._id}`)
        .send({
          name: 'Aarav Kumar Sharma',
          rollNumber: 'CS2024001',
          email: 'aarav.updated@university.edu',
          course: 'B.Tech',
          branch: 'Artificial Intelligence',
          year: 3,
        })
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.name, 'Aarav Kumar Sharma');
      assert.equal(res.body.data.branch, 'Artificial Intelligence');
      assert.equal(res.body.data.year, 3);
    });

    it('partially updates specified fields via PATCH', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${student1._id}`)
        .send({ year: 4, branch: 'Cybersecurity' })
        .expect(200);

      assert.equal(res.body.success, true);
      assert.equal(res.body.data.year, 4);
      assert.equal(res.body.data.branch, 'Cybersecurity');
      assert.equal(res.body.data.name, 'Aarav Sharma');
    });

    it('rejects PATCH with empty body', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${student1._id}`)
        .send({})
        .expect(400);

      assert.equal(res.body.error.code, 'EMPTY_UPDATE_PAYLOAD');
    });

    it('prevents updating email/rollNumber to another student’s existing values (409)', async () => {
      const res = await request(app)
        .patch(`/api/v1/students/${student1._id}`)
        .send({ email: student2.email })
        .expect(409);

      assert.equal(res.body.error.code, 'DUPLICATE_RECORD');
      assert.equal(res.body.error.details[0].field, 'email');
    });
  });

  describe('DELETE /api/v1/students/:id (Delete)', () => {
    it('deletes an existing student record and confirms removal', async () => {
      const student = await Student.create(SAMPLE_STUDENT_2);

      const delRes = await request(app)
        .delete(`/api/v1/students/${student._id}`)
        .expect(200);

      assert.equal(delRes.body.success, true);
      assert.equal(delRes.body.data._id, student._id.toString());

      await request(app).get(`/api/v1/students/${student._id}`).expect(404);
    });
  });

  describe('Error Handling (400 / 404 / Malformed JSON)', () => {
    it('returns 400 for invalid MongoDB ObjectId', async () => {
      const res = await request(app)
        .get('/api/v1/students/invalid-id-123')
        .expect(400);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
      assert.equal(res.body.error.details[0].field, 'id');
    });

    it('returns 404 STUDENT_NOT_FOUND for missing record', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .get(`/api/v1/students/${nonExistentId}`)
        .expect(404);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'STUDENT_NOT_FOUND');
    });

    it('returns 400 INVALID_JSON for malformed JSON body', async () => {
      const res = await request(app)
        .post('/api/v1/students')
        .set('Content-Type', 'application/json')
        .send('{"name": "Broken JSON",')
        .expect(400);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'INVALID_JSON');
    });

    it('returns 404 ROUTE_NOT_FOUND for undefined endpoints', async () => {
      const res = await request(app).get('/api/v1/nonexistent').expect(404);

      assert.equal(res.body.success, false);
      assert.equal(res.body.error.code, 'ROUTE_NOT_FOUND');
    });
  });
});
