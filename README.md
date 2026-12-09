# Trello Backend API

A RestAPI backend for a Trello-like task management application. It supports user authentication, organization management, boards, and issues, with access control based on organization membership and admin privileges.

## Tech Stack

- Node.js - JavaScript runtime
- Express.js - Backend framework
- MongoDB - Database
- Mongoose - MongoDB object modeling
- JWT (JSON Web Token) - Authentication
- bcrypt - Password hashing
- Zod - Request data validation

## Features

### Authentication
- User signup and signin
- Password hashing using bcrypt
- JWT-based authentication
- Middleware to verify authentication tokens

### Organization Management
- Create organizations
- Add members to an organization
- Remove members from an organization
- Retrieve organization details and member information
- Restrict organization management actions to admins

### Board Management
- Create boards within organizations
- Retrieve boards belonging to an organization
- Restrict board access to organization members and admins

### Issue Management
- Create issues within boards
- Retrieve issues belonging to a board
- Update issue status
- Support for the following issue states:
  - `next-up`
  - `in-progress`
  - `done`
  - `archived`

### Access Control
- Protected routes using JWT authentication middleware
- Organization admins have administrative privileges
- Organization members can access resources according to their permissions
- Users who are not part of an organization cannot access its protected resources

## Data Models

The application uses four Mongoose models:

| Model | Fields |
|---|---|
| User | username, password |
| Organization | title, description, admin, members |
| Board | title, orgId |
| Issue | title, description, boardId, state |

## API Routes

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| POST | `/signup` | Register a new user | No |
| POST | `/signin` | Authenticate a user | No |
| POST | `/organization` | Create an organization | Yes |
| POST | `/add-member-to-org` | Add a member to an organization | Yes |
| GET | `/organization` | Retrieve organization details | Yes |
| POST | `/board` | Create a board | Yes |
| GET | `/board` | Retrieve board details | Yes |
| POST | `/issue` | Create an issue | Yes |
| GET | `/issue` | Retrieve issue details | Yes |
| PUT | `/issue` | Update an issue's state | Yes |
| GET | `/members` | Retrieve organization members | Yes |
| DELETE | `/members` | Remove a member from an organization | Yes |

Authentication header:

After signing in, include the returned token in the `token` request header for protected routes.

```http
token: <your-jwt-token>
```

## Project Structure

```text
.
├── index.js                 # Express server and API routes
├── middleware.js            # JWT authentication middleware
├── models.js                # Mongoose schemas and models
├── .env.sample              # Environment variables
├── .gitignore
└── package.json
```