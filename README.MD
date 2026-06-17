# Store Rating Platform

A full-stack web application that allows users to submit ratings (1–5) for stores registered on the platform. Built for the Roxiller Full Stack Developer assessment.

A single login system serves three distinct roles — **System Administrator**, **Normal User**, and **Store Owner** — each with role-specific functionality after authentication.

---

## Tech Stack

- **Frontend:** React.js (React Router for navigation, Axios for API calls)
- **Backend:** Express.js (Node.js)
- **Database:** PostgreSQL
- **Authentication:** JWT (JSON Web Tokens)
- **Password Security:** bcryptjs

---

## Features by Role

### System Administrator
- Dashboard showing total users, total stores, and total ratings
- Add new users (Normal User, Admin, or Store Owner)
- Add new stores and assign a store owner
- View, filter (by Name/Email/Address/Role), and sort all users and stores
- View individual user details (Store Owners also show their store's rating)

### Normal User
- Self-registration via signup page
- Browse and search all stores (by Name and Address)
- View overall store rating and their own submitted rating
- Submit a new rating or modify an existing one (1–5)
- Update their own password

### Store Owner
- Login only (accounts are created by an Admin)
- Dashboard showing their store's average rating
- List of all users who have rated their store
- Update their own password

---

## Project Structure

```
roxiller-assessment/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── .env.example
│   └── server.js
└── frontend/
    └── src/
        ├── api/
        ├── components/
        ├── context/
        ├── pages/
        │   ├── admin/
        │   ├── user/
        │   └── storeOwner/
        └── App.js
```

---

## Prerequisites

Before running this project, make sure you have installed:

- [Node.js](https://nodejs.org/) (v16 or higher)
- [PostgreSQL](https://www.postgresql.org/download/) (v13 or higher)
- npm (comes with Node.js)

---

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <repository-url>
cd roxiller-assessment
```

### 2. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE roxiller_db;
```

Connect to it and run the following schema:

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  address VARCHAR(400),
  role VARCHAR(20) CHECK (role IN ('admin', 'user', 'store_owner')) DEFAULT 'user',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE stores (
  id SERIAL PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  address VARCHAR(400),
  owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE ratings (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  store_id INTEGER REFERENCES stores(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, store_id)
);
```

Create an initial admin account (replace the hash below by hashing your own password with bcrypt, or use the one provided — plain text password is `password`):

```sql
INSERT INTO users (name, email, password, address, role)
VALUES (
  'System Administrator',
  'admin@gmail.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Roxiller Headquarters Pune Maharashtra India',
  'admin'
);
```

### 3. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` folder with the following (update with your own PostgreSQL credentials):

```
DB_USER=postgres
DB_HOST=localhost
DB_NAME=roxiller_db
DB_PASSWORD=your_postgres_password
DB_PORT=5432
JWT_SECRET=any_long_random_secret_string
PORT=5000
```

Start the backend server:

```bash
npm run dev
```

You should see:
```
Server running on port 5000
PostgreSQL Connected Successfully
```

### 4. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
npm start
```

The app will open automatically at `http://localhost:3000`.

---

## Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@gmail.com | password |

Normal Users can self-register via the Signup page. Store Owner accounts must be created by the Admin through the Manage Users page (and then assigned to a store via Manage Stores).

---

## Form Validation Rules

| Field | Rule |
|-------|------|
| Name | 20–60 characters |
| Address | Max 400 characters |
| Password | 8–16 characters, at least 1 uppercase letter and 1 special character |
| Email | Standard email format |

---

## API Overview

| Method | Endpoint | Access |
|--------|----------|--------|
| POST | /api/auth/signup | Public |
| POST | /api/auth/login | Public |
| PUT | /api/auth/update-password | Authenticated (User, Store Owner) |
| GET | /api/admin/dashboard | Admin |
| POST | /api/admin/users | Admin |
| GET | /api/admin/users | Admin |
| GET | /api/admin/users/:id | Admin |
| POST | /api/admin/stores | Admin |
| GET | /api/admin/stores | Admin |
| GET | /api/user/stores | Normal User |
| POST | /api/user/rate | Normal User |
| GET | /api/store-owner/dashboard | Store Owner |

---

## Notes

- Both servers (backend on port 5000, frontend on port 3000) must be running simultaneously for the app to function.
- JWT tokens expire after 1 day.
- All passwords are hashed using bcrypt before storage; plain text passwords are never saved.
