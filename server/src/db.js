import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'rentpartner.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'worker',
      city TEXT NOT NULL DEFAULT 'Bengaluru',
      occupation TEXT NOT NULL DEFAULT '',
      age INTEGER,
      gender TEXT DEFAULT 'prefer-not-to-say',
      bio TEXT NOT NULL DEFAULT '',
      diet TEXT NOT NULL DEFAULT 'any',
      smoking TEXT NOT NULL DEFAULT 'non-smoker',
      pets TEXT NOT NULL DEFAULT 'no-pets',
      sleep_schedule TEXT NOT NULL DEFAULT 'flexible',
      cleanliness TEXT NOT NULL DEFAULT 'balanced',
      verified INTEGER NOT NULL DEFAULT 1,
      avatar_color TEXT NOT NULL DEFAULT '#C8553D',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      intent TEXT NOT NULL CHECK (intent IN ('have-room', 'need-flatmate')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      city TEXT NOT NULL,
      locality TEXT NOT NULL,
      address_hint TEXT NOT NULL DEFAULT '',
      room_type TEXT NOT NULL DEFAULT 'private',
      bhk TEXT NOT NULL DEFAULT '2 BHK',
      rent_monthly INTEGER NOT NULL,
      deposit INTEGER NOT NULL DEFAULT 0,
      maintenance INTEGER NOT NULL DEFAULT 0,
      available_from TEXT NOT NULL,
      preferred_role TEXT NOT NULL DEFAULT 'any',
      preferred_gender TEXT NOT NULL DEFAULT 'any',
      diet TEXT NOT NULL DEFAULT 'any',
      smoking TEXT NOT NULL DEFAULT 'no-smoking',
      pets TEXT NOT NULL DEFAULT 'no-pets',
      sleep_schedule TEXT NOT NULL DEFAULT 'flexible',
      cleanliness TEXT NOT NULL DEFAULT 'balanced',
      furnishing TEXT NOT NULL DEFAULT 'semi-furnished',
      amenities TEXT NOT NULL DEFAULT '[]',
      photos TEXT NOT NULL DEFAULT '[]',
      spots_left INTEGER NOT NULL DEFAULT 1,
      total_flatmates INTEGER NOT NULL DEFAULT 2,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL,
      listing_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, listing_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL,
      sender_id INTEGER NOT NULL,
      recipient_id INTEGER NOT NULL,
      move_in_date TEXT DEFAULT '',
      message TEXT NOT NULL,
      parent_id INTEGER,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (parent_id) REFERENCES inquiries(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_listings_city ON listings(city);
    CREATE INDEX IF NOT EXISTS idx_listings_rent ON listings(rent_monthly);
    CREATE INDEX IF NOT EXISTS idx_listings_intent ON listings(intent);
    CREATE INDEX IF NOT EXISTS idx_inquiries_recipient ON inquiries(recipient_id, is_read);
    CREATE INDEX IF NOT EXISTS idx_inquiries_sender ON inquiries(sender_id);
  `);
}

export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    city: row.city,
    occupation: row.occupation,
    age: row.age,
    gender: row.gender,
    bio: row.bio,
    diet: row.diet,
    smoking: row.smoking,
    pets: row.pets,
    sleep_schedule: row.sleep_schedule,
    cleanliness: row.cleanliness,
    verified: Boolean(row.verified),
    avatar_color: row.avatar_color,
    created_at: row.created_at,
  };
}

export function sanitizePublicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    city: row.city,
    occupation: row.occupation,
    age: row.age,
    gender: row.gender,
    bio: row.bio,
    diet: row.diet,
    smoking: row.smoking,
    pets: row.pets,
    sleep_schedule: row.sleep_schedule,
    cleanliness: row.cleanliness,
    verified: Boolean(row.verified),
    avatar_color: row.avatar_color,
  };
}

export function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function formatListing(row, currentUserId = null, favoriteSet = null) {
  if (!row) return null;
  return {
    id: row.id,
    user_id: row.user_id,
    intent: row.intent,
    title: row.title,
    description: row.description,
    city: row.city,
    locality: row.locality,
    address_hint: row.address_hint,
    room_type: row.room_type,
    bhk: row.bhk,
    rent_monthly: row.rent_monthly,
    deposit: row.deposit,
    maintenance: row.maintenance,
    available_from: row.available_from,
    preferred_role: row.preferred_role,
    preferred_gender: row.preferred_gender,
    diet: row.diet,
    smoking: row.smoking,
    pets: row.pets,
    sleep_schedule: row.sleep_schedule,
    cleanliness: row.cleanliness,
    furnishing: row.furnishing,
    amenities: parseJsonArray(row.amenities),
    photos: parseJsonArray(row.photos),
    spots_left: row.spots_left,
    total_flatmates: row.total_flatmates,
    status: row.status,
    created_at: row.created_at,
    is_favorited: favoriteSet ? favoriteSet.has(row.id) : Boolean(row.is_favorited),
    is_owner: currentUserId ? row.user_id === currentUserId : false,
    owner: row.owner_name
      ? {
          id: row.user_id,
          name: row.owner_name,
          role: row.owner_role,
          occupation: row.owner_occupation,
          age: row.owner_age,
          gender: row.owner_gender,
          bio: row.owner_bio,
          diet: row.owner_diet,
          smoking: row.owner_smoking,
          pets: row.owner_pets,
          sleep_schedule: row.owner_sleep_schedule,
          cleanliness: row.owner_cleanliness,
          verified: Boolean(row.owner_verified),
          avatar_color: row.owner_avatar_color,
        }
      : undefined,
  };
}

export function computeCompatibility(user, listing) {
  if (!user || !listing) return null;

  const checks = [];
  let earned = 0;
  let total = 0;

  // 1. Role preference (20 pts)
  total += 20;
  if (listing.preferred_role === 'any' || listing.preferred_role === user.role) {
    earned += 20;
    checks.push({ key: 'role', label: user.role === 'student' ? 'Student welcome' : 'Working pro welcome', matched: true });
  } else {
    checks.push({ key: 'role', label: `Prefers ${listing.preferred_role}s`, matched: false });
  }

  // 2. Diet (25 pts)
  total += 25;
  if (listing.diet === 'any' || user.diet === 'any' || listing.diet === user.diet) {
    earned += 25;
    checks.push({ key: 'diet', label: 'Diet matches', matched: true });
  } else if (
    (listing.diet === 'eggetarian' && user.diet === 'veg') ||
    (listing.diet === 'non-veg' && user.diet === 'eggetarian')
  ) {
    earned += 14;
    checks.push({ key: 'diet', label: 'Flexible diet', matched: true });
  } else {
    checks.push({ key: 'diet', label: `Diet: ${listing.diet}`, matched: false });
  }

  // 3. Smoking (20 pts)
  total += 20;
  if (
    listing.smoking === 'allowed' ||
    (listing.smoking === 'outside-only' && user.smoking !== 'smoker') ||
    (listing.smoking === 'no-smoking' && user.smoking === 'non-smoker')
  ) {
    earned += 20;
    checks.push({ key: 'smoking', label: 'Smoking policy fits', matched: true });
  } else if (listing.smoking === 'outside-only' && user.smoking === 'smoker') {
    earned += 10;
    checks.push({ key: 'smoking', label: 'Balcony smoking only', matched: false });
  } else {
    checks.push({ key: 'smoking', label: 'Strict non-smoking', matched: false });
  }

  // 4. Pets (15 pts)
  total += 15;
  if (listing.pets === user.pets || listing.pets === 'pet-friendly') {
    earned += 15;
    checks.push({ key: 'pets', label: listing.pets === 'pet-friendly' ? 'Pet-friendly' : 'No pets match', matched: true });
  } else {
    checks.push({ key: 'pets', label: 'No pets allowed', matched: false });
  }

  // 5. Sleep schedule (10 pts)
  total += 10;
  if (listing.sleep_schedule === 'flexible' || user.sleep_schedule === 'flexible' || listing.sleep_schedule === user.sleep_schedule) {
    earned += 10;
    checks.push({ key: 'sleep', label: 'Rhythm matches', matched: true });
  } else {
    earned += 3;
    checks.push({ key: 'sleep', label: `Prefers ${listing.sleep_schedule.replace('-', ' ')}`, matched: false });
  }

  // 6. Cleanliness (10 pts)
  total += 10;
  if (listing.cleanliness === user.cleanliness) {
    earned += 10;
    checks.push({ key: 'clean', label: 'Same tidiness level', matched: true });
  } else if (listing.cleanliness === 'balanced' || user.cleanliness === 'balanced') {
    earned += 7;
    checks.push({ key: 'clean', label: 'Close tidiness habits', matched: true });
  } else {
    earned += 2;
    checks.push({ key: 'clean', label: `Home vibe: ${listing.cleanliness.replace('-', ' ')}`, matched: false });
  }

  return {
    score: Math.round((earned / total) * 100),
    checks,
  };
}
