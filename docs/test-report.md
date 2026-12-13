# Evently — Software Test Report

## 1. Overview

This document records the automated testing results for the Evently Event Ticket Booking System.

The project follows a Test-Driven Development approach using the Red-Green-Refactor cycle.

## 2. Testing Tools

| Component | Testing Tool |
|---|---|
| Backend | Jest |
| REST API | Supertest |
| Frontend | Vitest |
| React Components | React Testing Library |
| Database | Dedicated MongoDB test database |
| Code Coverage | Jest and Vitest coverage |

## 3. Backend Testing

The backend test suite covers:

- User registration and login
- JWT authentication
- Role-based authorization
- Event creation, retrieval, update and deletion
- Unique event code validation
- Event searching and filtering
- Ticket booking
- Seat availability validation
- Booking history
- Booking cancellation
- Admin seat addition
- Concurrent booking requests
- Transaction rollback
- API error handling

## 4. Frontend Testing

The frontend test suite covers the implemented authentication flows, route protection, reusable components, event listing, booking operations and administrative interfaces.

## 5. Test Execution Results

| Metric | Backend | Frontend |
|---|---|---|
| Total test suites | Pending final execution | Pending final execution |
| Total tests | Pending final execution | Pending final execution |
| Passed tests | Pending final execution | Pending final execution |
| Failed tests | Pending final execution | Pending final execution |
| Statement coverage | Pending | Pending |
| Branch coverage | Pending | Pending |
| Function coverage | Pending | Pending |
| Line coverage | Pending | Pending |

## 6. Test Execution Commands

Backend:

```bash
npm test
npm run test:coverage
```

Frontend:

```bash
npm test
npm run test:coverage
```

## 7. Detailed Reports

- [Backend Test Results](./backend-test-results.json)
- [Frontend Test Results](./frontend-test-results.json)


## Frontend Test and Coverage Results

| Metric | Result |
|---|---|
| Execution Date | 13 December 2026 |
| Testing Framework | Vitest v5.1.2 |
| Coverage Provider | V8 |
| Total Test Files | 14 |
| Total Test Cases | 63 |
| Passed Tests | 63 |
| Failed Tests | 0 |
| Pass Rate | 100% |
| Execution Time | 45.82 seconds |
| Statement Coverage | 76.12% |
| Branch Coverage | 68.24% |
| Function Coverage | 71.77% |
| Line Coverage | 77.99% |
| Overall Test Status | PASSED |

### Coverage Observations

All frontend automated tests passed successfully.

Strong coverage was achieved in reusable UI components,
authentication context, route protection, booking components
and administrative pages.

Additional testing opportunities were identified in API
services, navigation components, custom hooks and
conditional error-handling scenarios.

## 8. Conclusion

The final test execution results, coverage measurements and any known failures will be recorded here before submission.