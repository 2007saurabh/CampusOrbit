# CampusOrbit

CampusOrbit is a full-stack campus event management platform that helps organizers publish events and enables students to discover activities and manage registrations. The project includes a responsive HTML/CSS/JavaScript frontend and an Express.js REST API backed by MySQL.

## Overview
--

CampusOrbit separates the client interface, server API, and database while keeping the project easy to run locally.

- **Frontend:** Responsive, browser-based interface built with HTML, CSS, and vanilla JavaScript
- **Backend:** REST API built with Express.js
- **Database:** MySQL with pooled connections
- **Authentication:** bcrypt password hashing and JWT bearer tokens
- **Authorization:** Role checks for students and organizers

## Features

- Role-based student and organizer accounts
- Secure registration and login with JWT sessions
- Public event browsing and category filtering
- Organizer-only event creation
- Student event registration with duplicate prevention
- Personal registered-events view
- MySQL persistent storage
- Support for hosted poster URLs and embedded poster images
- Configurable CORS origins
- Responsive desktop and mobile interface
- QR check-in and PDF certificates are planned features

## Technology Stack

### Frontend

- HTML5
- CSS3
- JavaScript

### Backend

- Node.js
- Express.js
- MySQL2
- JSON Web Tokens
- bcryptjs
- dotenv
- CORS

### Database

- MySQL

## Repository Structure

```text
CampusOrbit/
├── backend/
│   ├── .env.example       # Environment variable template
│   ├── package.json       # Backend dependencies and scripts
│   ├── schema.sql         # MySQL database and seed data
│   └── server.js          # Express API and route definitions
├── process/
│   └── development.md     # Development documentation
├── script/
│   └── script.js          # Frontend behavior and API interactions
├── style/
│   └── style.css          # Responsive interface styles
├── index.html             # Frontend entry point
└── README.md
```

## Prerequisites

- Node.js 18 or newer
- npm
- MySQL 8 or a compatible MySQL server
- A modern web browser

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/2007saurabh/CampusOrbit.git
cd CampusOrbit
```

### 2. Create and seed the database

Start MySQL, open a MySQL client, and run:

```bash
mysql -u root -p < backend/schema.sql
```

The schema creates the `campusorbit` database and the `users`, `events`, and `registrations` tables. It also inserts three example events.

### 3. Configure the backend

```bash
cd backend
cp .env.example .env
npm install
```

Update `backend/.env` with your MySQL credentials and a strong JWT secret:

```dotenv
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=campusorbit
JWT_SECRET=replace_with_a_long_random_secret

# Optional: comma-separated frontend origins
FRONTEND_ORIGIN=http://localhost:5500,http://127.0.0.1:5500
```

Generate a strong secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> Keep `.env` private. Never commit real database passwords or JWT secrets.

### 4. Start the API

```bash
npm start
```

For automatic backend restarts during development:

```bash
npm run dev
```

The API is available at `http://localhost:5000` by default.

### 5. Start the frontend

From the project root, use a static server:

```bash
cd ..
python -m http.server 5500
```

Then open `http://localhost:5500`.

You can also open `index.html` directly, but serving it over HTTP is recommended.

## API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Check API status |
| `POST` | `/api/auth/register` | Public | Register a student account |
| `POST` | `/api/auth/login` | Public | Log in and receive a JWT |
| `GET` | `/api/events` | Public | List events; optional `category` query |
| `POST` | `/api/events` | Organizer JWT | Create an event |
| `POST` | `/api/events/:id/register` | Student JWT | Register for an event |
| `GET` | `/api/users/:userId/events` | Owner JWT | List the user's registered events |

### Authentication Header

Protected routes require a bearer token:

```http
Authorization: Bearer <jwt_token>
```

### Roles

- Public registration creates a **student** account.
- Organizer access can be granted by updating the user's role in MySQL.
- Backend authorization checks the role stored in the database on every protected request.

Example role promotion:

```sql
UPDATE users
SET role = 'organizer'
WHERE email = 'organizer@example.com';
```

## Database Schema

### Users

Stores account details, bcrypt password hashes, and the user's role.

### Events

Stores event titles, organizers, categories, delivery modes, prices, dates, venues, and posters.

### Registrations

Links users to events. A unique user/event pair prevents duplicate registrations.

## Usage

1. Start MySQL and initialize `backend/schema.sql`.
2. Configure and start the backend API.
3. Start the frontend server.
4. Register a student account or log in.
5. Browse public events.
6. Grant an account organizer access in MySQL.
7. Log in as the organizer to create events.
8. Register student accounts for events and view their registrations.

## Roadmap

- QR-based attendance check-in
- Automatic PDF certificates
- Team and waitlist registration
- Notifications and event reminders
- Organizer analytics dashboard
- Improved authentication and password recovery
- Automated tests and API validation
- Deployment configuration
- Accessibility improvements

## Contributing

1. Fork the repository.
2. Create a feature branch:

   ```bash
   git checkout -b feature/your-feature
   ```

3. Make and test your changes.
4. Submit a pull request with a clear summary and testing details.

## License

No license is currently specified. A license must be added before reuse or redistribution can be considered open source.

## Author

Maintained by [2007saurabh](https://github.com/2007saurabh).
