require('dotenv').config();

const bcrypt = require('bcryptjs');
const cors = require('cors');
const express = require('express');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');

const app = express();
const port = Number(process.env.PORT) || 5000;
const jwtSecret = process.env.JWT_SECRET;
const allowedCategories = new Set([
  'Tech & Coding',
  'Cultural & Arts',
  'Sports',
  'Business & E-Cell',
  'Science & Robotics',
  'Sustainable Development'
]);

// Keep database connections pooled so requests can reuse them.
if (!jwtSecret) {
  throw new Error('JWT_SECRET is required. Copy .env.example to .env and set it.');
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '12345',
  database: process.env.DB_NAME || 'campusorbit',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const configuredOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim())
  : null;

app.use(cors({
  origin: configuredOrigins || true
}));
app.use(express.json({ limit: '4mb' }));

function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function getString(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function isValidEventDate(value) {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value));
}

function isValidPoster(value) {
  return /^https?:\/\/\S+$/i.test(value)
    || /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/]+=*$/i.test(value);
}

const requireAuth = asyncHandler(async (req, res, next) => {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Please log in to continue.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch {
    return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
  }

  const userId = Number(payload.sub);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    return res.status(401).json({ message: 'Invalid login session.' });
  }

  const [users] = await pool.execute(
    'SELECT id, name, email, role FROM users WHERE id = ?',
    [userId]
  );

  if (users.length === 0) {
    return res.status(401).json({ message: 'This account no longer exists.' });
  }

  req.user = users[0];
  next();
});

// Check the current database role instead of trusting a role saved in the browser.
function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({
        message: role === 'organizer'
          ? 'Only organizer accounts can create events.'
          : 'Only student accounts can register for events.'
      });
    }
    next();
  };
}

function createToken(user) {
  return jwt.sign({ sub: String(user.id) }, jwtSecret, { expiresIn: '1d' });
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// New public registrations are students; an administrator can promote organizers in MySQL.
app.post('/api/auth/register', asyncHandler(async (req, res) => {
  const name = getString(req.body.name, 100);
  const email = getString(req.body.email, 255).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return res.status(400).json({
      message: 'Enter a name, a valid email address, and a password with at least 8 characters.'
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, 'student']
    );
    const user = { id: result.insertId, name, email, role: 'student' };

    res.status(201).json({ token: createToken(user), user });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'An account with that email already exists.' });
    }
    throw error;
  }
}));

app.post('/api/auth/login', asyncHandler(async (req, res) => {
  const email = getString(req.body.email, 255).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const [users] = await pool.execute(
    'SELECT id, name, email, password_hash, role FROM users WHERE email = ?',
    [email]
  );

  if (users.length === 0 || !(await bcrypt.compare(password, users[0].password_hash))) {
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  }

  const { password_hash: passwordHash, ...user } = users[0];
  res.json({ token: createToken(user), user });
}));

// Event browsing is public, but creating an event requires an organizer session.
app.get('/api/events', asyncHandler(async (req, res) => {
  const category = getString(req.query.category, 80);
  const query = `
    SELECT id, title, organizer, category, mode, price, event_date, venue, poster_url
    FROM events
    ${category ? 'WHERE category = ?' : ''}
    ORDER BY event_date ASC, id ASC
  `;
  const [events] = await pool.execute(query, category ? [category] : []);
  res.json(events);
}));

app.post('/api/events', requireAuth, requireRole('organizer'), asyncHandler(async (req, res) => {
  const title = getString(req.body.title, 180);
  const organizer = getString(req.body.organizer, 120) || req.user.name;
  const category = getString(req.body.category, 80);
  const mode = req.body.mode;
  const price = Number(req.body.price);
  const eventDate = req.body.event_date;
  const venue = getString(req.body.venue, 180);
  const posterUrl = typeof req.body.poster_url === 'string' ? req.body.poster_url.trim() : '';

  if (!title || !organizer || !allowedCategories.has(category)
      || !['Offline', 'Online'].includes(mode)
      || !Number.isFinite(price) || price < 0
      || !isValidEventDate(eventDate) || !venue
      || !isValidPoster(posterUrl)) {
    return res.status(400).json({ message: 'Please provide valid event details and a valid poster URL or image.' });
  }

  const sqlEventDate = `${eventDate.replace('T', ' ')}:00`;
  const [result] = await pool.execute(
    `INSERT INTO events (title, organizer, category, mode, price, event_date, venue, poster_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [title, organizer, category, mode, price, sqlEventDate, venue, posterUrl]
  );

  const [events] = await pool.execute(
    `SELECT id, title, organizer, category, mode, price, event_date, venue, poster_url
     FROM events WHERE id = ?`,
    [result.insertId]
  );
  res.status(201).json({ message: 'Event created.', event: events[0] });
}));

app.post('/api/events/:id/register', requireAuth, requireRole('student'), asyncHandler(async (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return res.status(400).json({ message: 'Invalid event ID.' });
  }

  const [events] = await pool.execute('SELECT id FROM events WHERE id = ?', [eventId]);
  if (events.length === 0) {
    return res.status(404).json({ message: 'Event not found.' });
  }

  try {
    await pool.execute(
      'INSERT INTO registrations (user_id, event_id) VALUES (?, ?)',
      [req.user.id, eventId]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'You are already registered for this event.' });
    }
    throw error;
  }

  res.status(201).json({ message: 'You are registered for this event.' });
}));

// Users may only read their own registrations.
app.get('/api/users/:userId/events', requireAuth, asyncHandler(async (req, res) => {
  const userId = Number(req.params.userId);
  if (!Number.isSafeInteger(userId) || userId !== req.user.id) {
    return res.status(403).json({ message: 'You can only view your own registered events.' });
  }

  const [events] = await pool.execute(
    `SELECT e.id, e.title, e.organizer, e.category, e.mode, e.price,
            e.event_date, e.venue, e.poster_url, r.registered_at
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     WHERE r.user_id = ?
     ORDER BY e.event_date ASC`,
    [userId]
  );
  res.json(events);
}));

// Return safe JSON errors while logging server-side details for debugging.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error(err);

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'The request is too large. Choose a smaller poster image.' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Request body must contain valid JSON.' });
  }
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

const server = app.listen(port, () => {
  console.log(`CampusOrbit API is running at http://localhost:${port}`);
});

async function shutDown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);
