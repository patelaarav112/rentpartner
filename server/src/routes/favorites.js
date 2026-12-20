import { Router } from 'express';
import { computeCompatibility, db, formatListing } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT l.*,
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
       FROM favorites f
       JOIN listings l ON l.id = f.listing_id
       JOIN users u ON u.id = l.user_id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`
    )
    .all(req.user.id);

  const favSet = new Set(rows.map((r) => r.id));
  const listings = rows.map((row) => {
    const formatted = formatListing(row, req.user.id, favSet);
    formatted.compatibility = computeCompatibility(req.user, formatted);
    return formatted;
  });

  return res.json({ listings });
});

router.post('/:listingId/toggle', requireAuth, (req, res) => {
  const listingId = Number.parseInt(req.params.listingId, 10);
  if (!listingId) return res.status(400).json({ error: 'Invalid listing ID.' });

  const exists = db.prepare('SELECT id FROM listings WHERE id = ?').get(listingId);
  if (!exists) return res.status(404).json({ error: 'Listing not found.' });

  const already = db
    .prepare('SELECT 1 FROM favorites WHERE user_id = ? AND listing_id = ?')
    .get(req.user.id, listingId);

  if (already) {
    db.prepare('DELETE FROM favorites WHERE user_id = ? AND listing_id = ?').run(
      req.user.id,
      listingId
    );
  } else {
    db.prepare('INSERT INTO favorites (user_id, listing_id) VALUES (?, ?)').run(
      req.user.id,
      listingId
    );
  }

  const savedCount = db
    .prepare('SELECT COUNT(*) AS count FROM favorites WHERE user_id = ?')
    .get(req.user.id).count;

  return res.json({ saved: !already, savedCount });
});

export default router;
