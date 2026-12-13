# Evently — Event Ticket Booking System

**Discover Events. Book Moments.**

Evently is a full-stack event ticket booking platform designed to simplify event discovery, ticket reservations and event management.

The application is developed as part of the Incubyte technical assessment, with an emphasis on Test-Driven Development, clean architecture, secure authentication, reliable database operations and responsible AI-assisted development.

---

## Features

### User Features

- User registration and login
- JWT-based authentication
- Browse upcoming events
- Search events by name and venue
- Filter events by category, date and price
- Book multiple tickets
- Real-time seat availability during booking
- View personal booking history
- Cancel eligible bookings
- Responsive user interface

### Admin Features

- Role-based admin access
- Admin dashboard
- Create new events
- Update event information
- Delete eligible events
- Add available seats
- Manage event listings

### System Features

- RESTful API architecture
- Persistent MongoDB database
- Server-side request validation
- Secure password hashing
- Transaction-based booking and cancellation
- Concurrent booking protection
- Centralized error handling
- Automated testing
- Responsive design

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React.js | User interface development |
| TypeScript | Type-safe development |
| Vite | Build tooling |
| Tailwind CSS | Responsive styling |
| React Router | Client-side routing |
| Axios | REST API communication |
| Context API | Authentication state management |
| Lucide React | Icons |
| React Hot Toast | User notifications |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| TypeScript | Type-safe backend development |
| MongoDB Atlas | Persistent database |
| Mongoose | Database modeling |
| JSON Web Token | Authentication |
| bcrypt | Password hashing |
| Zod | Request validation |
| Helmet | HTTP security headers |
| CORS | Cross-origin resource sharing |

### Testing and Development

| Technology | Purpose |
|---|---|
| Jest | Backend automated testing |
| Supertest | API integration testing |
| Vitest | Frontend automated testing |
| React Testing Library | React component testing |
| Git | Version control |
| GitHub | Repository hosting |

---

## System Architecture

```mermaid
flowchart TD
    U[User / Administrator]
    F[React + TypeScript Frontend]
    A[Express REST API]
    M[Authentication and Validation Middleware]
    C[Controllers]
    S[Business Logic Services]
    D[Mongoose Models]
    DB[(MongoDB Atlas)]

    U --> F
    F -->|HTTP / JSON| A
    A --> M
    M --> C
    C --> S
    S --> D
    D --> DB
```

The application follows a client-server architecture with separate frontend and backend modules.

The backend separates routing, controllers, services, middleware, validation and database models to improve maintainability and testability.

---

## Project Structure

```text
event-ticket-booking-system/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── validators/
│   │   ├── scripts/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   └── test/
│   └── package.json
│
├── docs/
├── prompts/
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

Ensure the following tools are installed:

- Node.js 22 or newer, compatible with the installed dependencies
- npm
- Git
- MongoDB Atlas account or a compatible MongoDB replica set

A MongoDB replica set is required for transaction-based booking and cancellation operations.

### 1. Clone the Repository

```bash
git clone <your-github-repository-url>
cd event-ticket-booking-system
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
FRONTEND_URL=http://localhost:5173

ADMIN_NAME=Administrator
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_secure_admin_password
```

Generate a secure JWT secret using:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Create an administrator account:

```bash
npm run seed:admin
```

The development administrator seed script requires the development database to be named `event_booking_dev`.

Start the backend:

```bash
npm run dev
```

The backend will be available at:

```text
http://localhost:5000
```

Health check endpoint:

```text
http://localhost:5000/api/health
```

### 3. Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the application at:

```text
http://localhost:5173
```

---

## API Documentation

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Authenticated |

### Events

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/events` | Authenticated |
| GET | `/api/events/search` | Authenticated |
| POST | `/api/events` | Admin |
| PUT | `/api/events/:id` | Admin |
| DELETE | `/api/events/:id` | Admin |
| POST | `/api/events/:id/add-seats` | Admin |

### Bookings

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/events/:id/book` | Authenticated |
| GET | `/api/bookings/me` | Authenticated |
| POST | `/api/bookings/:id/cancel` | Booking owner |

Protected endpoints require a valid JWT:

```http
Authorization: Bearer <access-token>
```

Detailed documentation: [API Documentation](./docs/api-documentation.md)

---

## Database Design

### Users

- Unique user ID
- Name
- Email
- Password hash
- Role
- Creation and update timestamps

### Events

- Unique event ID
- Unique event code
- Event name
- Venue
- Category
- Event date and time
- Ticket price
- Available seats
- Creation and update timestamps

### Bookings

- Unique booking ID
- User reference
- Event reference
- Number of tickets
- Total booking price
- Booking date and time
- Booking status
- Cancellation timestamp

Ticket prices are stored internally as integer paise to reduce floating-point calculation errors.

---

## Business Rules

- Every event must have a unique event code.
- Ticket quantities must be positive whole numbers.
- Users cannot book more tickets than the available seats.
- Past events cannot be booked.
- Successful bookings reduce available seats.
- Booking prices are preserved at the time of booking.
- Only the booking owner can cancel a booking.
- Bookings cannot be cancelled after an event starts.
- Cancellation restores the corresponding available seats.
- A booking cannot be cancelled more than once.
- Only administrators can create, update or delete events and add seats.
- Events with existing booking records are protected from deletion to preserve booking history.

---

## Test-Driven Development

The project follows the Red-Green-Refactor development methodology.

### Red

Write automated tests describing the expected functionality and verify that they fail before implementation.

### Green

Implement the functionality required to make the tests pass.

### Refactor

Improve code readability, structure and maintainability while preserving passing tests.

Git commits document the development process, including test creation, feature implementation and refactoring.

---

## Running Tests

### Backend

Create a `.env.test` file inside the backend directory.

```env
NODE_ENV=test
PORT=5001
MONGODB_URI=your_dedicated_test_database_connection_string
JWT_SECRET=your_secure_test_secret_at_least_32_characters
FRONTEND_URL=http://localhost:5173
```

Use a dedicated test database named `event_booking_test` with the current test database configuration. Never point automated tests at the development or production database.

```bash
cd backend
npm test
```

Generate coverage:

```bash
npm run test:coverage
```

### Frontend

```bash
cd frontend
npm test
```

Generate coverage:

```bash
npm run test:coverage
```

### Test Reports

- [Software Test Report](./docs/test-report.md)
- [Backend Test Results](./docs/backend-test-results.json)
- [Frontend Test Results](./docs/frontend-test-results.json)

---

## Application Screenshots

### Homepage

![Homepage](./docs/screenshots/homepage.png)

### Authentication

![Login](./docs/screenshots/login.png)

![Registration](./docs/screenshots/register.png)

### Event Search and Filtering

![Event Search](./docs/screenshots/event-search.png)

### Ticket Booking

![Ticket Booking](./docs/screenshots/ticket-booking.png)

### My Bookings

![My Bookings](./docs/screenshots/my-bookings.png)

### Admin Dashboard

![Admin Dashboard](./docs/screenshots/admin-dashboard.png)

### Event Management

![Manage Events](./docs/screenshots/manage-events.png)

### Mobile View

![Mobile View](./docs/screenshots/mobile-view.png)

---

## Security

The application incorporates the following security measures:

- Password hashing using bcrypt
- JWT-based authentication
- Server-side role-based authorization
- Request validation using Zod
- HTTP security headers using Helmet
- Configurable CORS policies
- Environment-based credential management
- Dedicated test database configuration
- Atomic seat updates and database transactions

Sensitive credentials and environment files are excluded from version control.

---

## Deployment

The application is designed to support independent frontend and backend deployment.

| Component | Planned Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

Live application URL: Pending deployment.

---

## My AI Usage

### AI Tools Used

ChatGPT by OpenAI was used as an AI-assisted development tool throughout the project.

### How AI Was Used

I used ChatGPT to assist with:

- Understanding the assessment requirements and planning development phases.
- Selecting the technology stack and organizing the project structure.
- Designing database models and REST API endpoints.
- Understanding Test-Driven Development and preparing test cases.
- Generating implementation suggestions and code examples.
- Developing authentication and authorization functionality.
- Understanding database transactions and concurrent booking scenarios.
- Debugging TypeScript, MongoDB and automated testing issues.
- Developing frontend components and API integration.
- Preparing project documentation and deployment guidance.

### Reflection on AI Usage

AI assistance helped me break down a large full-stack application into smaller, manageable development phases. It provided explanations, implementation suggestions and debugging guidance when working with unfamiliar technical concepts.

The development process also highlighted the importance of validating AI-generated suggestions through actual execution, automated testing and code review. AI-generated code can contain incorrect assumptions, integration issues or missing edge cases, making independent verification necessary.

The most useful aspect of AI assistance was its ability to explain technical decisions and suggest test scenarios, rather than simply generating code.

### AI Co-authorship

AI-assisted commits include the following co-author attribution:

```text
Co-authored-by: ChatGPT <AI@users.noreply.github.com>
```

### AI Conversation History

The AI conversation history associated with this assessment is maintained in the [prompts](./prompts/) directory in accordance with the assessment requirements.

---

## Future Enhancements

- Email-based OTP verification
- Email booking confirmations
- Payment gateway integration
- QR-based digital tickets
- Advanced event analytics
- Event recommendations

---

## Author

Developed as part of the Incubyte technical assessment.

---

**Evently — Discover Events. Book Moments.**