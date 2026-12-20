import { Router } from 'express';
import { db, sanitizeUser } from '../db.js';
import {
  clearSessionCookie,
  createSession,
  destroySession,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from '../auth.js';

const router = Router();
const AVATAR_COLORS = ['#C8553D', '#3D6B52', '#355070', '#B56576', '#6D597A', '#C08552'];

router.get('/me', (req, res) => {
  if (!req.user) {
    return res.json({ user: null, unreadCount: 0 });
  }
  const unread = db
    .prepare('SELECT COUNT(*) AS count FROM inquiries WHERE recipient_id = ? AND is_read = 0')
    .get(req.user.id).count;
  const savedCount = db
    .prepare('SELECT COUNT(*) AS count FROM favorites WHERE user_id = ?')
    .get(req.user.id).count;
  return res.json({ user: req.user, unreadCount: unread, savedCount });
});

router.post('/register', (req, res) => {
  const {
    name,
    email,
    password,
    role = 'worker',
    city = 'Bengaluru',
    occupation = '',
    age = null,
    gender = 'prefer-not-to-say',
    bio = '',
    diet = 'any',
    smoking = 'non-smoker',
    pets = 'no-pets',
    sleep_schedule = 'flexible',
    cleanliness = 'balanced',
  } = req.body || {};

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const validRole = role === 'student' ? 'student' : 'worker';
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const parsedAge = age ? Math.max(16, Math.min(99, Number.parseInt(age, 10) || 0)) || null : null;

  const result = db
    .prepare(
      `INSERT INTO users
        (name, email, password_hash, role, city, occupation, age, gender, bio, diet, smoking, pets, sleep_schedule, cleanliness, verified, avatar_color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    )
    .run(
      name.trim(),
      cleanEmail,
      hashPassword(String(password)),
      validRole,
      String(city || 'Bengaluru').trim(),
      String(occupation || '').trim(),
      parsedAge,
      String(gender || 'prefer-not-to-say'),
      String(bio || '').trim(),
      String(diet || 'any'),
      String(smoking || 'non-smoker'),
      String(pets || 'no-pets'),
      String(sleep_schedule || 'flexible'),
      String(cleanliness || 'balanced'),
      color
    );

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
  const { token } = createSession(userRow.id);
  setSessionCookie(res, token);

  return res.status(201).json({
    user: sanitizeUser(userRow),
    unreadCount: 0,
    savedCount: 0,
  });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!userRow || !verifyPassword(String(password), userRow.password_hash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  const { token } = createSession(userRow.id);
  setSessionCookie(res, token);

  const unread = db
    .prepare('SELECT COUNT(*) AS count FROM inquiries WHERE recipient_id = ? AND is_read = 0')
    .get(userRow.id).count;
  const savedCount = db
    .prepare('SELECT COUNT(*) AS count FROM favorites WHERE user_id = ?')
    .get(userRow.id).count;

  return res.json({
    user: sanitizeUser(userRow),
    unreadCount: unread,
    savedCount,
  });
});

router.post('/logout', (req, res) => {
  if (req.sessionToken) {
    destroySession(req.sessionToken);
  }
  clearSessionCookie(res);
  return res.json({ ok: true });
});

router.patch('/profile', requireAuth, (req, res) => {
  const {
    name,
    role,
    city,
    occupation,
    age,
    gender,
    bio,
    diet,
    smoking,
    pets,
    sleep_schedule,
    cleanliness,
  } = req.body || {};

  const current = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!current) {
    return res.status(404).json({ error: 'Account not found.' });
  }

  const nextName = name ? String(name).trim() : current.name;
  if (nextName.length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }

  const parsedAge =
    age === '' || age === null || age === undefined
      ? age === '' || age === null
        ? null
        : current.age
      : Math.max(16, Math.min(99, Number.parseInt(age, 10) || 0)) || null;

  db.prepare(
    `UPDATE users SET
      name = ?, role = ?, city = ?, occupation = ?, age = ?, gender = ?,
      bio = ?, diet = ?, smoking = ?, pets = ?, sleep_schedule = ?, cleanliness = ?
     WHERE id = ?`
  ).run(
    nextName,
    role === 'student' || role === 'worker' ? role : current.role,
    city !== undefined ? String(city).trim() : current.city,
    occupation !== undefined ? String(occupation).trim() : current.occupation,
    parsedAge,
    gender || current.gender,
    bio !== undefined ? String(bio).trim() : current.bio,
    diet || current.diet,
    smoking || current.smoking,
    pets || current.pets,
    sleep_schedule || current.sleep_schedule,
    cleanliness || current.cleanliness,
    req.user.id
  );

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  return res.json({ user: sanitizeUser(updated) });
});

export default router;
