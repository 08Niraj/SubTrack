# CodeZero Development Record

This document records how CodeZero was used while building and reviewing
SubTrack.

## Purpose

CodeZero was used as an AI coding assistant directly in the project workspace.
It helped inspect the codebase, explain architecture, review changes, write and
run tests, review security risks, and apply focused fixes.

## Project Work Performed

### 1. Project Structure Review

CodeZero mapped the frontend, backend, database, authentication, and API flows.
The main findings were:

- React and Vite provide the browser application.
- Express provides the `/api` HTTP endpoints.
- Mongoose models persist users and subscriptions in MongoDB.
- JWT authentication is delivered through an HTTP-only cookie.
- Subscription requests pass through routes, validators, authentication,
  controllers, services, and Mongoose models.

### 2. Bug Review

CodeZero reviewed the repository for functional bugs and identified:

- Mixed-currency dashboard totals could display zero or be misleading.
- Boolean recalculation input was not validated strictly.
- Clearing an existing next-billing date was not represented in the edit flow.
- The frontend production bundle produced a large-chunk warning.

These areas were covered by the test and implementation work recorded in Git.

### 3. Implementation and Fixes

CodeZero was used to inspect and update the relevant frontend and backend files,
including:

- Subscription edit form behavior.
- The subscription update service and validator.
- Dashboard expense and currency calculations.
- Dashboard API and React rendering.
- Vite production bundling configuration.
- Unit and API test coverage.

The latest recorded fix commit is:

```text
06113f8 small bug fixes using codezero
```

Currency conversion support is implemented with live exchange-rate loading,
a cached response, and a fallback rate set when the exchange-rate service is
unavailable.

### 4. Security Review

CodeZero performed a security-oriented review covering:

- Authentication and session handling.
- Cross-user authorization and data isolation.
- Mass assignment.
- Password hashing.
- Cookie and CORS configuration.
- Injection risks.
- Input validation.
- Secrets in source and configuration.
- Data exposure through logs and API responses.
- Dependency manifests.

No exploitable security vulnerability was found in the reviewed code.

### 5. Test Writing

CodeZero used the existing Node.js test runner and test style. Tests cover:

- Billing cycle calculations.
- Leap years and month-end date handling.
- Monthly and yearly expense conversions.
- Paused, cancelled, and expired subscriptions.
- Mixed-currency expense behavior.
- Registration and login.
- Protected-route authentication.
- Subscription CRUD operations.
- Cross-user data isolation.
- Mass-assignment protection.
- Dashboard read-only behavior.
- Pause, resume, cancel, and invalid status transitions.

## Verification Commands

Run all backend tests:

```bash
npm run test:server
```

Run only pure date and expense unit tests:

```bash
node --test server/tests/billingDates.test.js server/tests/expenseCalc.test.js
```

Build the frontend:

```bash
npm run build:client
```

## Verification Record

The backend test suite completed with all 8 tests passing.

The React/Vite production build completed successfully.

## How to Continue Using CodeZero

Good task prompts should identify the requested scope and outcome:

```text
Review the subscription update flow and improve validation.
```

```text
Write tests for mixed-currency dashboard totals.
```

```text
Review the current branch for security vulnerabilities.
```

For implementation tasks, include the desired behavior and whether the existing
code should be changed. For review tasks, specify whether the request covers
the full repository or only the current branch changes.
