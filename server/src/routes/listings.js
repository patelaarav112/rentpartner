import { Router } from 'express';
import { computeCompatibility, db, formatListing } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();

const LISTING_SELECT = `
  SELECT l.*,
    u.name AS owner_name,
    u.role AS owner_role,
    u.occupation AS owner_occupation,
    u.age AS owner_age,
    u.gender AS owner_gender,
    u.bio AS owner_bio,
    u.diet AS owner_diet,
    u.smoking AS owner_smoking,
    u.pets AS owner_pets,
    u.sleep_schedule AS owner_sleep_schedule,
    u.cleanliness AS owner_cleanliness,
    u.verified AS owner_verified,
    u.avatar_color AS owner_avatar_color
  FROM listings l
  JOIN users u ON u.id = l.user_id
`;

function getFavoriteSet(userId) {
  if (!userId) return new Set();
  const rows = db.prepare('SELECT listing_id FROM favorites WHERE user_id = ?').all(userId);
  return new Set(rows.map((r) => r.listing_id));
}

router.get('/meta/stats', (_req, res) => {
  const cities = db
    .prepare(
      `SELECT city, COUNT(*) AS count, MIN(rent_monthly) AS min_rent
       FROM listings WHERE status = 'active'
       GROUP BY city ORDER BY count DESC, city ASC`
    )
    .all();
  const totals = db
    .prepare(
      `SELECT
        COUNT(*) AS total_listings,
        SUM(CASE WHEN intent = 'have-room' THEN 1 ELSE 0 END) AS rooms_count,
        SUM(CASE WHEN intent = 'need-flatmate' THEN 1 ELSE 0 END) AS seekers_count
       FROM listings WHERE status = 'active'`
    )
    .get();
  const usersCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;

  return res.json({
    cities,
    total_listings: totals.total_listings || 0,
    rooms_count: totals.rooms_count || 0,
    seekers_count: totals.seekers_count || 0,
    members_count: usersCount || 0,
  });
});

router.get('/mine', requireAuth, (req, res) => {
  const rows = db
    .prepare(`${LISTING_SELECT} WHERE l.user_id = ? ORDER BY l.created_at DESC`)
    .all(req.user.id);
  const favSet = getFavoriteSet(req.user.id);
  const listings = rows.map((row) => ({
    ...formatListing(row, req.user.id, favSet),
    inquiry_count: db
      .prepare('SELECT COUNT(*) AS count FROM inquiries WHERE listing_id = ? AND parent_id IS NULL')
      .get(row.id).count,
  }));
  return res.json({ listings });
});

router.get('/', (req, res) => {
  const {
    q = '',
    intent = 'all',
    city = 'all',
    roomType = 'all',
    role = 'all',
    diet = 'all',
    smoking = 'all',
    pets = 'all',
    sleep = 'all',
    minRent = '',
    maxRent = '',
    sort = 'newest',
  } = req.query;

  const where = ["l.status = 'active'"];
  const params = [];

  if (intent && intent !== 'all' && (intent === 'have-room' || intent === 'need-flatmate')) {
    where.push('l.intent = ?');
    params.push(intent);
  }
  if (city && city !== 'all') {
    where.push('LOWER(l.city) = LOWER(?)');
    params.push(String(city).trim());
  }
  if (roomType && roomType !== 'all') {
    where.push('l.room_type = ?');
    params.push(String(roomType).trim());
  }
  if (role && role !== 'all') {
    where.push("(l.preferred_role = 'any' OR l.preferred_role = ?)");
    params.push(String(role).trim());
  }
  if (diet && diet !== 'all') {
    where.push("(l.diet = 'any' OR l.diet = ?)");
    params.push(String(diet).trim());
  }
  if (smoking && smoking !== 'all') {
    if (smoking === 'no-smoking') {
      where.push("l.smoking = 'no-smoking'");
    } else {
      where.push('l.smoking = ?');
      params.push(String(smoking).trim());
    }
  }
  if (pets === 'pet-friendly') {
    where.push("l.pets = 'pet-friendly'");
  }
  if (sleep && sleep !== 'all') {
    where.push("(l.sleep_schedule = 'flexible' OR l.sleep_schedule = ?)");
    params.push(String(sleep).trim());
  }
  if (minRent !== '' && !Number.isNaN(Number(minRent))) {
    where.push('l.rent_monthly >= ?');
    params.push(Number(minRent));
  }
  if (maxRent !== '' && !Number.isNaN(Number(maxRent))) {
    where.push('l.rent_monthly <= ?');
    params.push(Number(maxRent));
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim().toLowerCase()}%`;
    where.push(
      '(LOWER(l.title) LIKE ? OR LOWER(l.locality) LIKE ? OR LOWER(l.city) LIKE ? OR LOWER(l.description) LIKE ? OR LOWER(l.address_hint) LIKE ?)'
    );
    params.push(like, like, like, like, like);
  }

  let orderBy = 'l.created_at DESC, l.id DESC';
  if (sort === 'rent_asc') orderBy = 'l.rent_monthly ASC, l.id DESC';
  if (sort === 'rent_desc') orderBy = 'l.rent_monthly DESC, l.id DESC';

  const sql = `${LISTING_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${orderBy}`;
  const rows = db.prepare(sql).all(...params);
  const favSet = getFavoriteSet(req.user?.id);

  let listings = rows.map((row) => {
    const formatted = formatListing(row, req.user?.id, favSet);
    formatted.compatibility = req.user ? computeCompatibility(req.user, formatted) : null;
    return formatted;
  });

  if (sort === 'match' && req.user) {
    listings = listings.sort(
      (a, b) => (b.compatibility?.score || 0) - (a.compatibility?.score || 0)
    );
  }

  return res.json({ listings, total: listings.length });
});

router.get('/:id', (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ error: 'Invalid listing ID.' });

  const row = db.prepare(`${LISTING_SELECT} WHERE l.id = ?`).get(id);
  if (!row) return res.status(404).json({ error: 'Listing not found.' });

  const favSet = getFavoriteSet(req.user?.id);
  const listing = formatListing(row, req.user?.id, favSet);
  listing.compatibility = req.user ? computeCompatibility(req.user, listing) : null;

  const relatedRows = db
    .prepare(
      `${LISTING_SELECT} WHERE l.status = 'active' AND l.city = ? AND l.id != ? ORDER BY l.created_at DESC LIMIT 3`
    )
    .all(row.city, row.id);
  const related = relatedRows.map((r) => {
    const item = formatListing(r, req.user?.id, favSet);
    item.compatibility = req.user ? computeCompatibility(req.user, item) : null;
    return item;
  });

  return res.json({ listing, related });
});

const DEFAULT_PHOTO_BY_CITY = {
  Bengaluru: '/images/flat-bengaluru.jpg',
  Pune: '/images/flat-pune.jpg',
  Mumbai: '/images/room-mumbai.jpg',
  Delhi: '/images/room-delhi.jpg',
  Hyderabad: '/images/flat-hyderabad.jpg',
};

router.post('/', requireAuth, (req, res) => {
  const body = req.body || {};
  const intent = body.intent === 'need-flatmate' ? 'need-flatmate' : 'have-room';
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const city = String(body.city || '').trim();
  const locality = String(body.locality || '').trim();
  const rent = Number.parseInt(body.rent_monthly, 10);

  if (title.length < 6) {
    return res.status(400).json({ error: 'Please write a descriptive headline (at least 6 characters).' });
  }
  if (description.length < 20) {
    return res.status(400).json({ error: 'Please share a bit more detail about the room or flatmate preference (at least 20 characters).' });
  }
  if (!city || !locality) {
    return res.status(400).json({ error: 'City and locality are required.' });
  }
  if (!rent || rent < 1000 || rent > 500000) {
    return res.status(400).json({ error: 'Please enter a valid monthly rent in ₹.' });
  }

  const amenities = Array.isArray(body.amenities)
    ? body.amenities.map((a) => String(a).trim()).filter(Boolean)
    : [];
  const rawPhotos = Array.isArray(body.photos)
    ? body.photos.map((p) => String(p).trim()).filter(Boolean)
    : [];
  const photos =
    rawPhotos.length > 0
      ? rawPhotos
      : [DEFAULT_PHOTO_BY_CITY[city] || '/images/room-indiranagar.jpg'];

  const result = db
    .prepare(
      `INSERT INTO listings
        (user_id, intent, title, description, city, locality, address_hint, room_type, bhk,
         rent_monthly, deposit, maintenance, available_from, preferred_role, preferred_gender,
         diet, smoking, pets, sleep_schedule, cleanliness, furnishing, amenities, photos,
         spots_left, total_flatmates, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`
    )
    .run(
      req.user.id,
      intent,
      title,
      description,
      city,
      locality,
      String(body.address_hint || '').trim(),
      ['private', 'shared', 'studio', 'entire-flat'].includes(body.room_type) ? body.room_type : 'private',
      String(body.bhk || '2 BHK').trim(),
      rent,
      Math.max(0, Number.parseInt(body.deposit, 10) || 0),
      Math.max(0, Number.parseInt(body.maintenance, 10) || 0),
      String(body.available_from || new Date().toISOString().slice(0, 10)),
      ['any', 'student', 'worker'].includes(body.preferred_role) ? body.preferred_role : 'any',
      ['any', 'male', 'female'].includes(body.preferred_gender) ? body.preferred_gender : 'any',
      ['any', 'veg', 'non-veg', 'eggetarian'].includes(body.diet) ? body.diet : 'any',
      ['no-smoking', 'outside-only', 'allowed'].includes(body.smoking) ? body.smoking : 'no-smoking',
      body.pets === 'pet-friendly' ? 'pet-friendly' : 'no-pets',
      ['early-bird', 'night-owl', 'flexible'].includes(body.sleep_schedule) ? body.sleep_schedule : 'flexible',
      ['very-tidy', 'balanced', 'relaxed'].includes(body.cleanliness) ? body.cleanliness : 'balanced',
      ['fully-furnished', 'semi-furnished', 'unfurnished'].includes(body.furnishing)
        ? body.furnishing
        : 'semi-furnished',
      JSON.stringify(amenities),
      JSON.stringify(photos),
      Math.max(1, Math.min(10, Number.parseInt(body.spots_left, 10) || 1)),
      Math.max(1, Math.min(12, Number.parseInt(body.total_flatmates, 10) || 2))
    );

  const created = db.prepare(`${LISTING_SELECT} WHERE l.id = ?`).get(result.lastInsertRowid);
  return res.status(201).json({ listing: formatListing(created, req.user.id, new Set()) });
});

router.patch('/:id', requireAuth, (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Listing not found.' });
  if (existing.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only update your own listings.' });
  }

  const nextStatus =
    req.body?.status === 'filled' || req.body?.status === 'active'
      ? req.body.status
      : existing.status;

  db.prepare('UPDATE listings SET status = ? WHERE id = ?').run(nextStatus, id);
  const updated = db.prepare(`${LISTING_SELECT} WHERE l.id = ?`).get(id);
  return res.json({ listing: formatListing(updated, req.user.id, getFavoriteSet(req.user.id)) });
});

router.delete('/:id', requireAuth, (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Listing not found.' });
  if (existing.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own listings.' });
  }

  db.prepare('DELETE FROM listings WHERE id = ?').run(id);
  return res.json({ ok: true });
});

export default router;
