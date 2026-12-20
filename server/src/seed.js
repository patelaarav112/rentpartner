import { db, initSchema } from './db.js';
import { hashPassword } from './auth.js';
import { SEED_USERS, SEED_LISTINGS } from './seedData.js';

export function seedIfEmpty({ force = false } = {}) {
  initSchema();

  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const listingCount = db.prepare('SELECT COUNT(*) AS count FROM listings').get().count;

  if (!force && userCount > 0 && listingCount > 0) {
    return { seeded: false, users: userCount, listings: listingCount };
  }

  const demoPasswordHash = hashPassword('demo1234');
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users
      (name, email, password_hash, role, city, occupation, age, gender, bio, diet, smoking, pets, sleep_schedule, cleanliness, verified, avatar_color)
    VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  for (const u of SEED_USERS) {
    insertUser.run(
      u.name,
      u.email,
      demoPasswordHash,
      u.role,
      u.city,
      u.occupation,
      u.age,
      u.gender,
      u.bio,
      u.diet,
      u.smoking,
      u.pets,
      u.sleep_schedule,
      u.cleanliness,
      u.avatar_color
    );
  }

  const userIdByEmail = new Map();
  for (const row of db.prepare('SELECT id, email FROM users').all()) {
    userIdByEmail.set(row.email, row.id);
  }

  if (force || listingCount === 0) {
    if (force) {
      db.exec('DELETE FROM inquiries; DELETE FROM favorites; DELETE FROM listings;');
    }

    const insertListing = db.prepare(`
      INSERT INTO listings
        (user_id, intent, title, description, city, locality, address_hint, room_type, bhk,
         rent_monthly, deposit, maintenance, available_from, preferred_role, preferred_gender,
         diet, smoking, pets, sleep_schedule, cleanliness, furnishing, amenities, photos,
         spots_left, total_flatmates, status)
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
    `);

    for (const l of SEED_LISTINGS) {
      const ownerId = userIdByEmail.get(l.owner_email);
      if (!ownerId) continue;
      insertListing.run(
        ownerId,
        l.intent,
        l.title,
        l.description,
        l.city,
        l.locality,
        l.address_hint,
        l.room_type,
        l.bhk,
        l.rent_monthly,
        l.deposit,
        l.maintenance,
        l.available_from,
        l.preferred_role,
        l.preferred_gender,
        l.diet,
        l.smoking,
        l.pets,
        l.sleep_schedule,
        l.cleanliness,
        l.furnishing,
        JSON.stringify(l.amenities),
        JSON.stringify(l.photos),
        l.spots_left,
        l.total_flatmates
      );
    }

    // Seed one friendly welcome inquiry & favorite for the demo user (Aarav)
    const aaravId = userIdByEmail.get('aarav@demo.rentpartner.in');
    const priyaId = userIdByEmail.get('priya@demo.rentpartner.in');
    const firstListing = db.prepare('SELECT id FROM listings WHERE user_id = ? LIMIT 1').get(aaravId);
    const secondListing = db.prepare('SELECT id FROM listings WHERE user_id = ? LIMIT 1').get(priyaId);

    if (aaravId && priyaId && firstListing) {
      db.prepare(
        `INSERT INTO inquiries (listing_id, sender_id, recipient_id, move_in_date, message, is_read)
         VALUES (?, ?, ?, ?, ?, 0)`
      ).run(
        firstListing.id,
        priyaId,
        aaravId,
        '2027-01-05',
        'Hi Aarav! I work on 100 Feet Road and love how close your flat is to CMH Metro. Would it be possible to visit this Saturday morning around 11 AM?'
      );
    }

    if (aaravId && secondListing) {
      db.prepare('INSERT OR IGNORE INTO favorites (user_id, listing_id) VALUES (?, ?)').run(
        aaravId,
        secondListing.id
      );
    }
  }

  return {
    seeded: true,
    users: db.prepare('SELECT COUNT(*) AS count FROM users').get().count,
    listings: db.prepare('SELECT COUNT(*) AS count FROM listings').get().count,
  };
}

// Allow running directly: node src/seed.js
const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  const result = seedIfEmpty({ force: process.argv.includes('--force') });
  console.log('Seed result:', result);
}
