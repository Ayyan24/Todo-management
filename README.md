# Todo Management REST API

A production-ready REST API built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)** implementing **Authentication** (OTP email verification, password reset, JWT + Refresh Token rotation), **Todo Management** (protected CRUD with filtering and pagination), **User Profile Management**, and **Admin User Controls**.

## Tech Stack

- **Runtime & Framework**: Node.js, Express.js (v5)
- **Database**: MongoDB + Mongoose
- **Authentication & Security**: JWT (`jsonwebtoken`), `bcrypt`, HMAC-SHA256 OTP (`crypto`), `helmet`, `cors`, `express-rate-limit`
- **Validation**: `joi`
- **Email**: `nodemailer` (SMTP)
- **Documentation**: Swagger / OpenAPI 3.0 (`swagger-jsdoc`, `swagger-ui-express`)
- **Testing & DevOps**: Jest, Supertest, Docker, Docker Compose

## Folder Structure

```text
├── postman/
│   ├── Todo-REST-API.postman_collection.json
│   └── Todo-REST-API.postman_environment.json
├── scripts/
│   └── seedAdmin.js
├── src/
│   ├── config/
│   │   ├── db.js
│   │   ├── env.js
│   │   └── swagger.js
│   ├── controllers/
│   │   ├── admin.controller.js
│   │   ├── auth.controller.js
│   │   ├── todo.controller.js
│   │   └── user.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   ├── rateLimiter.middleware.js
│   │   └── validate.middleware.js
│   ├── models/
│   │   ├── todo.model.js
│   │   └── user.model.js
│   ├── routes/
│   │   ├── admin.routes.js
│   │   ├── auth.routes.js
│   │   ├── index.js
│   │   ├── todo.routes.js
│   │   └── user.routes.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── ApiResponse.js
│   │   ├── asyncHandler.js
│   │   ├── jwt.js
│   │   ├── mailer.js
│   │   └── otp.js
│   ├── validators/
│   │   ├── admin.validator.js
│   │   ├── auth.validator.js
│   │   ├── todo.validator.js
│   │   └── user.validator.js
│   ├── app.js
│   └── server.js
├── tests/
│   ├── admin.test.js
│   ├── auth.test.js
│   ├── todo.test.js
│   ├── user.test.js
│   └── utils.test.js
├── .dockerignore
├── .env.example
├── .gitignore
├── docker-compose.yml
├── Dockerfile
└── package.json
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your MongoDB, JWT, OTP, and SMTP settings:

```bash
cp .env.example .env
```

### 3. Seed an Admin Account (Optional)

```bash
npm run seed:admin
```

Uses `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env` (or defaults to `admin@example.com` / `AdminPassword123!`).

### 4. Run the Server

```bash
# Development (with nodemon)
npm run dev

# Production
npm start
```

Swagger UI is available at `http://localhost:5000/api-docs`.

### 5. Run Unit Tests

```bash
npm test
```

## API Endpoints

### Health
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |

### Authentication Module (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | Register user and send 6-digit verification OTP |
| `POST` | `/api/auth/verify-account` | Public | Verify account using email & OTP code |
| `POST` | `/api/auth/resend-verification` | Public | Resend 6-digit verification OTP |
| `POST` | `/api/auth/login` | Public | Authenticate and receive access + refresh tokens |
| `POST` | `/api/auth/forgot-password` | Public | Request 6-digit password reset OTP |
| `POST` | `/api/auth/reset-password` | Public | Reset password with OTP code |
| `POST` | `/api/auth/refresh-token` | Public | Rotate refresh token and issue new access token |
| `POST` | `/api/auth/logout` | Protected | Revoke stored refresh token |

### Todo Module (`/api/todos`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/todos` | Protected | Create a new todo (`title`, `description`, `status`) |
| `GET` | `/api/todos` | Protected | Get user's todos (supports `status`, `search`, `page`, `limit`) |
| `GET` | `/api/todos/:id` | Protected | Get a specific todo owned by user |
| `PUT` / `PATCH` | `/api/todos/:id` | Protected | Update todo `title`, `description`, or `status` |
| `DELETE` | `/api/todos/:id` | Protected | Delete a todo owned by user |

### User Module (`/api/users`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/profile` | Protected | Get authenticated user's profile |
| `PUT` / `PATCH` | `/api/users/profile` | Protected | Update authenticated user's profile (`name`) |
| `PUT` / `PATCH` | `/api/users/change-password` | Protected | Change password using `currentPassword` & `newPassword` |

### Admin Module (`/api/admin`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/users` | Admin | List all users (supports `role`, `isActive`, `isVerified`, `search`, `page`, `limit`) |
| `PATCH` | `/api/admin/users/:id/activate` | Admin | Activate a user account |
| `PATCH` | `/api/admin/users/:id/deactivate` | Admin | Deactivate a user account and revoke refresh token |

## Docker

Run the API and a local MongoDB instance via Docker Compose:

```bash
docker compose up --build
```

Or build the standalone image:

```bash
docker build -t todo-rest-api .
docker run -p 5000:5000 --env-file .env todo-rest-api
```

## Postman Collection

Import both files from the `postman/` directory into Postman:
1. `postman/Todo-REST-API.postman_collection.json`
2. `postman/Todo-REST-API.postman_environment.json`

Select the **Todo REST API - Local & Production** environment and update `baseUrl` for your deployed URL. Test scripts automatically populate `accessToken`, `refreshToken`, `adminAccessToken`, `todoId`, and `targetUserId`.

## Deployment

### Option A: Vercel (Serverless)
1. Push this repository to GitHub (includes `vercel.json` and `api/index.js`).
2. Import the repository at [vercel.com](https://vercel.com) (Framework Preset: **Other**).
3. Add the environment variables from `.env.example` (set `NODE_ENV=production`) in Vercel Project Settings.
4. Ensure MongoDB Atlas **Network Access** allows `0.0.0.0/0`.
5. Deploy — Swagger UI is live at `/api-docs` and API health check at `/api/health`.

### Option B: Render / Railway
1. Push this repository to a public GitHub repository.
2. Create a new Web Service on **Render** or **Railway** connected to your repository.
3. Set Build Command: `npm install` and Start Command: `npm start`.
4. Add all environment variables from `.env.example` in the hosting dashboard.
5. Run `npm run seed:admin` (or execute via one-off job/shell) if you need an initial Admin account.
