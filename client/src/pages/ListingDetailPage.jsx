import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Send,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR, humanizeLabel, initials } from '../utils/format';
import CompatibilityRing from '../components/CompatibilityRing';
import ListingCard from '../components/ListingCard';

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, setSavedCount } = useAuth();
  const { addToast } = useToast();

  const [listing, setListing] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [photoIdx, setPhotoIdx] = useState(0);

  const [moveInDate, setMoveInDate] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPhotoIdx(0);
    api(`/listings/${id}`)
      .then((data) => {
        if (!active) return;
        setListing(data.listing);
        setRelated(data.related || []);
        setMoveInDate(data.listing.available_from || '');
      })
      .catch((err) => {
        if (!active) return;
        addToast(err.message || 'Listing not found.', 'error');
        navigate('/');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, user, navigate, addToast]);

  const handleSave = async () => {
    if (!user) {
      addToast('Sign in to save this listing.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const data = await api(`/favorites/${listing.id}/toggle`, { method: 'POST' });
      setSavedCount(data.savedCount);
      setListing((prev) => ({ ...prev, is_favorited: data.saved }));
      addToast(data.saved ? 'Saved to your shortlist.' : 'Removed from saved.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleRelatedSave = async (listingId) => {
    if (!user) {
      addToast('Sign in to save listings.', 'info');
      navigate('/auth');
      return;
    }
    const data = await api(`/favorites/${listingId}/toggle`, { method: 'POST' });
    setSavedCount(data.savedCount);
    setRelated((prev) =>
      prev.map((l) => (l.id === listingId ? { ...l, is_favorited: data.saved } : l))
    );
  };

  const handleInquiry = async (e) => {
    e.preventDefault();
    if (!user) {
      addToast('Please sign in to message this member.', 'info');
      navigate('/auth');
      return;
    }
    setSending(true);
    try {
      await api('/inquiries', {
        method: 'POST',
        body: {
          listing_id: listing.id,
          move_in_date: moveInDate,
          message,
        },
      });
      setMessage('');
      addToast('Message sent! Check your Messages inbox.', 'success');
      navigate('/messages');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <main className="page-shell container">
        <div className="skeleton" style={{ height: 380, borderRadius: 18, marginBottom: 24 }} />
        <div className="skeleton" style={{ height: 180, borderRadius: 18 }} />
      </main>
    );
  }

  if (!listing) return null;

  const photos = listing.photos?.length ? listing.photos : ['/images/flat-bengaluru.jpg'];
  const isSpareRoom = listing.intent === 'have-room';

  return (
    <main className="page-shell container animate-rise">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
        }}
      >
        <Link to="/" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={16} /> Back to all listings
        </Link>

        <div style={{ display: 'flex', gap: '0.55rem' }}>
          <button
            type="button"
            className={`btn btn-sm ${listing.is_favorited ? 'btn-primary' : 'btn-outline'}`}
            onClick={handleSave}
          >
            <Heart size={15} fill={listing.is_favorited ? 'currentColor' : 'none'} />
            {listing.is_favorited ? 'Saved' : 'Save Listing'}
          </button>
        </div>
      </div>

      <div className="detail-grid">
        {/* Left: gallery + full info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div>
            <div className="gallery-main">
              <img src={photos[photoIdx]} alt={`${listing.title} photo ${photoIdx + 1}`} />
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    className="gallery-nav prev"
                    aria-label="Previous photo"
                    onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    className="gallery-nav next"
                    aria-label="Next photo"
                    onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
              <div className="card-top-badges">
                <span className={`pill ${isSpareRoom ? 'pill-terracotta' : 'pill-ochre'}`}>
                  {isSpareRoom ? 'Spare Room Available' : 'Seeking Flatmate to Team Up'}
                </span>
              </div>
            </div>

            {photos.length > 1 && (
              <div className="gallery-thumbs">
                {photos.map((url, idx) => (
                  <button
                    key={url + idx}
                    type="button"
                    className={`gallery-thumb ${idx === photoIdx ? 'active' : ''}`}
                    onClick={() => setPhotoIdx(idx)}
                  >
                    <img src={url} alt={`Thumbnail ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <section className="surface-card">
            <div className="card-loc" style={{ marginBottom: '0.4rem' }}>
              <MapPin size={15} />
              {listing.locality}, {listing.city}
              {listing.address_hint && (
                <span style={{ color: 'var(--ink-muted)', fontWeight: 400 }}>
                  · {listing.address_hint}
                </span>
              )}
            </div>

            <h1 className="font-display" style={{ margin: '0 0 0.75rem', fontSize: 'clamp(1.6rem, 3vw, 2.15rem)', lineHeight: 1.15 }}>
              {listing.title}
            </h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1rem' }}>
              <span className="pill pill-ink">{listing.bhk}</span>
              <span className="pill">{humanizeLabel(listing.room_type)}</span>
              <span className="pill">{humanizeLabel(listing.furnishing)}</span>
              <span className="pill">
                <Users size={12} /> {listing.spots_left} spot open · {listing.total_flatmates} total
              </span>
              <span className="pill">
                <Calendar size={12} /> From {formatDate(listing.available_from)}
              </span>
            </div>

            <div className="cost-grid">
              <div className="cost-box">
                <span>Monthly Rent</span>
                <strong>{formatINR(listing.rent_monthly)}</strong>
              </div>
              <div className="cost-box">
                <span>Security Deposit</span>
                <strong>{formatINR(listing.deposit)}</strong>
              </div>
              <div className="cost-box">
                <span>Maintenance</span>
                <strong>{listing.maintenance ? `${formatINR(listing.maintenance)}/mo` : 'Included'}</strong>
              </div>
            </div>

            <h2 className="font-display" style={{ fontSize: '1.15rem', margin: '1.4rem 0 0.5rem' }}>
              About this flat &amp; living vibe
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-soft)', whiteSpace: 'pre-line' }}>
              {listing.description}
            </p>
          </section>

          <section className="surface-card">
            <h2 className="font-display" style={{ fontSize: '1.15rem', margin: '0 0 0.85rem' }}>
              House rules &amp; flatmate preferences
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <span className="pill">Who: {humanizeLabel(listing.preferred_role)}</span>
              <span className="pill">
                Gender: {listing.preferred_gender === 'any' ? 'Anyone' : humanizeLabel(listing.preferred_gender)}
              </span>
              <span className="pill pill-sage">Diet: {humanizeLabel(listing.diet)}</span>
              <span className="pill">{humanizeLabel(listing.smoking)}</span>
              <span className="pill">{humanizeLabel(listing.pets)}</span>
              <span className="pill">{humanizeLabel(listing.sleep_schedule)}</span>
              <span className="pill">{humanizeLabel(listing.cleanliness)}</span>
            </div>

            {listing.compatibility && (
              <div style={{ borderTop: '1px solid var(--rule)', paddingTop: '1.1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
                  <CompatibilityRing
                    score={listing.compatibility.score}
                    size={54}
                    label="Based on your profile preferences"
                  />
                  <Link to="/profile" className="btn btn-ghost btn-sm">
                    Edit my preferences
                  </Link>
                </div>
                <div className="check-grid">
                  {listing.compatibility.checks.map((c) => (
                    <div key={c.key} className={`check-item ${c.matched ? 'ok' : ''}`}>
                      {c.matched ? <Check size={15} /> : <X size={15} color="var(--terracotta)" />}
                      <span>{c.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {listing.amenities?.length > 0 && (
            <section className="surface-card">
              <h2 className="font-display" style={{ fontSize: '1.15rem', margin: '0 0 0.8rem' }}>
                Amenities included
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {listing.amenities.map((a) => (
                  <span key={a} className="pill">
                    <Check size={13} color="var(--sage)" /> {a}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right: Sticky owner + message card */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'sticky', top: 'calc(var(--nav-height) + 1.25rem)' }}>
          <div className="surface-card" style={{ borderColor: 'var(--ink)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
              <div
                className="avatar-circle"
                style={{
                  width: 52,
                  height: 52,
                  fontSize: '1.1rem',
                  backgroundColor: listing.owner?.avatar_color || '#C8553D',
                }}
              >
                {initials(listing.owner?.name || 'RP')}
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 700, fontSize: '1.05rem' }}>
                  {listing.owner?.name}
                  {listing.owner?.verified && <CheckCircle2 size={15} color="#2F5D46" />}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                  {humanizeLabel(listing.owner?.role)}
                  {listing.owner?.age ? `, ${listing.owner.age}` : ''}
                </div>
              </div>
            </div>

            {listing.owner?.occupation && (
              <div className="pill" style={{ marginBottom: '0.65rem' }}>
                {listing.owner.occupation}
              </div>
            )}

            {listing.owner?.bio && (
              <p style={{ margin: '0.25rem 0 1.2rem', fontSize: '0.9rem', color: 'var(--ink-soft)' }}>
                “{listing.owner.bio}”
              </p>
            )}

            {listing.is_owner ? (
              <div className="alert alert-info">
                This is your listing. Manage its availability or delete it from your{' '}
                <Link to="/profile" style={{ textDecoration: 'underline', fontWeight: 700 }}>
                  profile page
                </Link>
                .
              </div>
            ) : (
              <form onSubmit={handleInquiry} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <div className="field">
                  <label htmlFor="move-in">Preferred Move-in Date</label>
                  <input
                    id="move-in"
                    type="date"
                    className="input"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="inquiry-msg">Intro Message</label>
                  <textarea
                    id="inquiry-msg"
                    className="textarea"
                    placeholder={`Hi ${listing.owner?.name?.split(' ')[0] || 'there'}, I'm interested in sharing this flat. I work/study nearby and would love to schedule a quick visit!`}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    minLength={5}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={sending}>
                  <Send size={15} />
                  {sending ? 'Sending…' : user ? 'Send Flatmate Request' : 'Sign in to Message'}
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section style={{ marginTop: '3.5rem' }}>
          <h2 className="font-display" style={{ margin: '0 0 1.25rem', fontSize: '1.55rem' }}>
            More listings in {listing.city}
          </h2>
          <div className="listings-grid">
            {related.map((item) => (
              <ListingCard key={item.id} listing={item} onToggleSave={handleRelatedSave} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
