import { Router } from 'express';
import { db, parseJsonArray } from '../db.js';
import { requireAuth } from '../auth.js';

const router = Router();

router.get('/', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT i.*,
        l.title AS listing_title,
        l.city AS listing_city,
        l.locality AS listing_locality,
        l.rent_monthly AS listing_rent,
        l.photos AS listing_photos,
        s.name AS sender_name,
        s.role AS sender_role,
        s.occupation AS sender_occupation,
        s.avatar_color AS sender_color,
        r.name AS recipient_name,
        r.role AS recipient_role,
        r.occupation AS recipient_occupation,
        r.avatar_color AS recipient_color
       FROM inquiries i
       JOIN listings l ON l.id = i.listing_id
       JOIN users s ON s.id = i.sender_id
       JOIN users r ON r.id = i.recipient_id
       WHERE i.sender_id = ? OR i.recipient_id = ?
       ORDER BY i.created_at ASC`
    )
    .all(req.user.id, req.user.id);

  // Group messages into threads keyed by root inquiry id (or id if root)
  const byRoot = new Map();
  for (const row of rows) {
    const rootId = row.parent_id || row.id;
    const msg = {
      id: row.id,
      listing_id: row.listing_id,
      sender_id: row.sender_id,
      recipient_id: row.recipient_id,
      sender_name: row.sender_name,
      sender_role: row.sender_role,
      sender_color: row.sender_color,
      recipient_name: row.recipient_name,
      recipient_color: row.recipient_color,
      move_in_date: row.move_in_date,
      message: row.message,
      is_read: Boolean(row.is_read),
      is_mine: row.sender_id === req.user.id,
      created_at: row.created_at,
    };

    if (!byRoot.has(rootId)) {
      const otherIsSender = row.sender_id !== req.user.id;
      const photos = parseJsonArray(row.listing_photos);
      byRoot.set(rootId, {
        id: rootId,
        listing_id: row.listing_id,
        listing_title: row.listing_title,
        listing_city: row.listing_city,
        listing_locality: row.listing_locality,
        listing_rent: row.listing_rent,
        listing_photo: photos[0] || '/images/flat-bengaluru.jpg',
        other_user: {
          id: otherIsSender ? row.sender_id : row.recipient_id,
          name: otherIsSender ? row.sender_name : row.recipient_name,
          role: otherIsSender ? row.sender_role : row.recipient_role,
          occupation: otherIsSender ? row.sender_occupation : row.recipient_occupation,
          avatar_color: otherIsSender ? row.sender_color : row.recipient_color,
        },
        move_in_date: row.move_in_date,
        unread_count: 0,
        last_message_at: row.created_at,
        messages: [],
      });
    }

    const thread = byRoot.get(rootId);
    thread.messages.push(msg);
    thread.last_message_at = row.created_at;
    if (row.recipient_id === req.user.id && !row.is_read) {
      thread.unread_count += 1;
    }
  }

  const threads = Array.from(byRoot.values()).sort(
    (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
  );

  const unreadCount = threads.reduce((sum, t) => sum + t.unread_count, 0);
  return res.json({ threads, unreadCount });
});

router.post('/', requireAuth, (req, res) => {
  const { listing_id, message, move_in_date = '' } = req.body || {};
  const listingId = Number.parseInt(listing_id, 10);
  const cleanMessage = String(message || '').trim();

  if (!listingId) return res.status(400).json({ error: 'Listing ID is required.' });
  if (cleanMessage.length < 5) {
    return res.status(400).json({ error: 'Please write a short message (at least 5 characters).' });
  }

  const listing = db.prepare('SELECT id, user_id FROM listings WHERE id = ?').get(listingId);
  if (!listing) return res.status(404).json({ error: 'Listing not found.' });
  if (listing.user_id === req.user.id) {
    return res.status(400).json({ error: 'You cannot send an inquiry to your own listing.' });
  }

  const result = db
    .prepare(
      `INSERT INTO inquiries (listing_id, sender_id, recipient_id, move_in_date, message, is_read)
       VALUES (?, ?, ?, ?, ?, 0)`
    )
    .run(listing.id, req.user.id, listing.user_id, String(move_in_date || ''), cleanMessage);

  return res.status(201).json({
    inquiry: {
      id: result.lastInsertRowid,
      listing_id: listing.id,
      message: cleanMessage,
      move_in_date: String(move_in_date || ''),
    },
  });
});

router.post('/:threadId/reply', requireAuth, (req, res) => {
  const threadId = Number.parseInt(req.params.threadId, 10);
  const cleanMessage = String(req.body?.message || '').trim();

  if (!threadId) return res.status(400).json({ error: 'Invalid conversation ID.' });
  if (!cleanMessage) return res.status(400).json({ error: 'Reply cannot be empty.' });

  const root = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(threadId);
  if (!root) return res.status(404).json({ error: 'Conversation not found.' });
  if (root.sender_id !== req.user.id && root.recipient_id !== req.user.id) {
    return res.status(403).json({ error: 'You are not part of this conversation.' });
  }

  const recipientId = root.sender_id === req.user.id ? root.recipient_id : root.sender_id;
  const result = db
    .prepare(
      `INSERT INTO inquiries (listing_id, sender_id, recipient_id, move_in_date, message, parent_id, is_read)
       VALUES (?, ?, ?, '', ?, ?, 0)`
    )
    .run(root.listing_id, req.user.id, recipientId, cleanMessage, root.id);

  // Mark incoming messages in this thread as read
  db.prepare(
    'UPDATE inquiries SET is_read = 1 WHERE (id = ? OR parent_id = ?) AND recipient_id = ?'
  ).run(root.id, root.id, req.user.id);

  return res.status(201).json({
    message: {
      id: result.lastInsertRowid,
      sender_id: req.user.id,
      recipient_id: recipientId,
      message: cleanMessage,
      is_mine: true,
      created_at: new Date().toISOString(),
    },
  });
});

router.post('/:threadId/read', requireAuth, (req, res) => {
  const threadId = Number.parseInt(req.params.threadId, 10);
  db.prepare(
    'UPDATE inquiries SET is_read = 1 WHERE (id = ? OR parent_id = ?) AND recipient_id = ?'
  ).run(threadId, threadId, req.user.id);

  const unreadCount = db
    .prepare('SELECT COUNT(*) AS count FROM inquiries WHERE recipient_id = ? AND is_read = 0')
    .get(req.user.id).count;

  return res.json({ ok: true, unreadCount });
});

export default router;
