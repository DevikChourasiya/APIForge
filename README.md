# APIForge – Student Records API

A complete, production-ready RESTful API for managing student records built with **Node.js**, **Express.js**, **MongoDB**, and **Mongoose**, complete with **Swagger / OpenAPI 3.0** interactive documentation, a ready-to-use **Postman collection**, and an automated integration test suite.

---

## Features

- **Full CRUD Operations**: Create (`POST`), Read all & individual (`GET`), Full Replace (`PUT`), Partial Update (`PATCH`), and Delete (`DELETE`) student records.
- **Search & Filtering**: Search students by `name`, `rollNumber`, or `course` via dedicated query parameters or a unified `?search=` query, plus optional filtering by `branch` and `year`, pagination (`page`, `limit`), and sorting (`sort`).
- **Strict Input Validation & Duplicate Prevention**:
  - Validates all incoming payloads, route IDs, and query parameters using `express-validator` and Mongoose schema rules.
  - Enforces case-insensitive uniqueness on `rollNumber` (normalized to uppercase) and `email` (normalized to lowercase), backed by MongoDB unique indexes and `409 Conflict` responses.
  - Rejects unknown body fields to guard against mass assignment and typos.
- **Centralized Error Handling**: Consistent structured JSON error envelope across validation errors (`400`), malformed JSON (`400`), invalid ObjectIds (`400`), missing records/routes (`404`), duplicate keys (`409`), and unexpected server errors (`500`).
- **Interactive Swagger / OpenAPI Docs**: Served live at `/api-docs` (and raw JSON at `/api-docs.json`), powered by `docs/openapi.yaml`.
- **Ready-to-Use Postman Collection**: Pre-configured requests, collection variables, automated assertions, and saved example responses for happy paths and error cases.

---

## Project Structure

```text
APIForge/
├── docs/
│   └── openapi.yaml                                  # OpenAPI 3.0.3 API specification
├── postman/
│   ├── APIForge_Student_Records_API.postman_collection.json
│   └── APIForge_Local.postman_environment.json
├── src/
│   ├── config/
│   │   ├── db.js                                     # MongoDB connection & lifecycle helpers
│   │   ├── env.js                                    # Environment variable configuration
│   │   └── swagger.js                                # OpenAPI loader & Swagger UI config
│   ├── controllers/
│   │   ├── healthController.js                       # API + DB health check handler
│   │   └── studentController.js                      # Student CRUD, search & filter logic
│   ├── middleware/
│   │   ├── errorHandler.js                           # Global structured error handler
│   │   ├── notFound.js                               # 404 route handler
│   │   └── validateStudent.js                        # express-validator request rules
│   ├── models/
│   │   └── Student.js                                # Mongoose schema & indexes
│   ├── routes/
│   │   ├── healthRoutes.js                           # /api/v1/health routes
│   │   ├── index.js                                  # API v1 router aggregator
│   │   └── studentRoutes.js                          # /api/v1/students routes
│   ├── scripts/
│   │   └── seed.js                                   # Idempotent sample data seeder
│   ├── utils/
│   │   ├── AppError.js                               # Operational HTTP error class
│   │   └── asyncHandler.js                           # Async error forwarding wrapper
│   ├── app.js                                        # Express application setup
│   └── server.js                                     # Entrypoint & graceful shutdown
├── tests/
│   └── student.api.test.js                           # Automated integration test suite
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js** `>= 18.0.0`
- **npm** `>= 9.0.0`
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and adjust values if needed:

```bash
cp .env.example .env
```

Default `.env` configuration:

```env
NODE_ENV=development
PORT=5001
MONGODB_URI=mongodb://127.0.0.1:27017/apiforge_students
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/apiforge_students_test
CORS_ORIGIN=*
```

### 3. Ensure MongoDB is Running

On macOS (Homebrew):

```bash
brew services start mongodb-community
# or start a standalone instance:
mongod --dbpath /opt/homebrew/var/mongodb
```

### 4. Seed Sample Data (Optional)

```bash
npm run seed
```

### 5. Start the API Server

```bash
# Development mode (auto-reload with nodemon)
npm run dev

# Production mode
npm start
```

Once running:
- **API Base URL**: `http://localhost:5001/api/v1`
- **Swagger UI Docs**: `http://localhost:5001/api-docs`
- **OpenAPI JSON**: `http://localhost:5001/api-docs.json`
- **Health Check**: `http://localhost:5001/api/v1/health`

---

## API Endpoints Reference

| Method | Endpoint | Description | Success Code |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/v1/health` | Check API & MongoDB connectivity | `200` |
| `POST` | `/api/v1/students` | Create a new student record | `201` |
| `GET` | `/api/v1/students` | List all students (supports search, filters, pagination, sort) | `200` |
| `GET` | `/api/v1/students/:id` | Retrieve a single student by MongoDB ObjectId | `200` |
| `PUT` | `/api/v1/students/:id` | Fully replace an existing student record | `200` |
| `PATCH` | `/api/v1/students/:id` | Partially update an existing student record | `200` |
| `DELETE` | `/api/v1/students/:id` | Delete a student record by ID | `200` |

### Student Schema

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `name` | `String` | Required, 2–100 characters |
| `rollNumber` | `String` | Required, **unique**, 3–30 chars (`A-Z`, `0-9`, `-`, `_`), auto-uppercased |
| `email` | `String` | Required, **unique**, valid email format, auto-lowercased |
| `course` | `String` | Required, 2–100 characters (e.g., `B.Tech`, `MCA`, `M.Tech`) |
| `branch` | `String` | Required, 2–100 characters (e.g., `Computer Science`, `Data Science`) |
| `year` | `Number` | Required, integer between `1` and `6` |

### Search & Filtering Query Parameters (`GET /api/v1/students`)

- `search`: Case-insensitive partial search across `name`, `rollNumber`, and `course`
- `name`: Case-insensitive partial match on student name
- `rollNumber`: Case-insensitive partial match on roll number
- `course`: Case-insensitive partial match on course
- `branch`: Case-insensitive partial match on branch
- `year`: Exact integer match (`1`–`6`)
- `page`: Page number (default: `1`)
- `limit`: Items per page (`1`–`100`, default: `20`)
- `sort`: Sort field (`name`, `-name`, `rollNumber`, `-rollNumber`, `course`, `-course`, `year`, `-year`, `createdAt`, `-createdAt`)

### Example `curl` Requests

```bash
# Create a student
curl -X POST http://localhost:5001/api/v1/students \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Aarav Sharma",
    "rollNumber": "CS2024001",
    "email": "aarav.sharma@university.edu",
    "course": "B.Tech",
    "branch": "Computer Science",
    "year": 2
  }'

# Search students by name, roll number, or course
curl "http://localhost:5001/api/v1/students?search=Aarav"
curl "http://localhost:5001/api/v1/students?course=B.Tech&year=2"

# Partial update (PATCH)
curl -X PATCH http://localhost:5001/api/v1/students/<STUDENT_ID> \
  -H "Content-Type: application/json" \
  -d '{"year": 3}'
```

---

## Error Response Format

All errors return a consistent JSON structure:

```json
{
  "success": false,
  "error": {
    "code": "DUPLICATE_RECORD",
    "message": "A student with this rollNumber already exists",
    "details": [
      {
        "field": "rollNumber",
        "value": "CS2024001",
        "message": "rollNumber 'CS2024001' is already registered"
      }
    ]
  },
  "timestamp": "2026-11-26T07:37:15.000Z",
  "path": "/api/v1/students"
}
```

| HTTP Status | Error Code | Trigger |
| :---: | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Missing/invalid fields, invalid query params, or malformed ObjectId |
| `400` | `INVALID_JSON` | Malformed JSON syntax in request body |
| `400` | `EMPTY_UPDATE_PAYLOAD` | `PATCH` request without any updatable fields |
| `400` | `UNKNOWN_FIELDS` | Unrecognized fields included in request body |
| `404` | `STUDENT_NOT_FOUND` | No student exists for the given ObjectId |
| `404` | `ROUTE_NOT_FOUND` | Undefined API route |
| `409` | `DUPLICATE_RECORD` | Duplicate `rollNumber` or `email` |
| `503` | `DATABASE_UNAVAILABLE` | MongoDB is not connected during health check |

---

## Testing

### Automated Integration Tests

Run the full integration test suite against MongoDB (`apiforge_students_test`):

```bash
npm test
```

### Postman Collection

1. Open **Postman** and click **Import**.
2. Import both files from the `postman/` folder:
   - `postman/APIForge_Student_Records_API.postman_collection.json`
   - `postman/APIForge_Local.postman_environment.json`
3. Select the **APIForge – Local** environment.
4. Start the server (`npm run dev`), then run individual requests or use **Collection Runner** to execute all 20 requests and automated test assertions end-to-end.

---

## License

MIT
