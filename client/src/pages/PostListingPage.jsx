import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, MapPin, PlusCircle } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AMENITY_OPTIONS, CITIES, PHOTO_PRESETS, formatINR, humanizeLabel } from '../utils/format';

export default function PostListingPage() {
  const { user, loading: authLoading } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    intent: 'have-room',
    title: '',
    description: '',
    city: user?.city || 'Bengaluru',
    locality: '',
    address_hint: '',
    room_type: 'private',
    bhk: '2 BHK',
    rent_monthly: 14000,
    deposit: 30000,
    maintenance: 1200,
    available_from: '2027-01-15',
    preferred_role: 'any',
    preferred_gender: 'any',
    diet: 'any',
    smoking: 'no-smoking',
    pets: 'pet-friendly',
    sleep_schedule: 'flexible',
    cleanliness: 'balanced',
    furnishing: 'semi-furnished',
    spots_left: 1,
    total_flatmates: 2,
    amenities: ['Wi-Fi 200 Mbps', 'Balcony', 'Washing Machine'],
    photos: ['/images/flat-bengaluru.jpg'],
  });
  const [customPhoto, setCustomPhoto] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const togglePhoto = (url) => {
    setForm((prev) => {
      if (prev.photos.includes(url)) {
        return prev.photos.length > 1
          ? { ...prev, photos: prev.photos.filter((p) => p !== url) }
          : prev;
      }
      return { ...prev, photos: [...prev.photos, url] };
    });
  };

  const addCustomPhoto = () => {
    const trimmed = customPhoto.trim();
    if (!trimmed) return;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
      addToast('Enter a valid image URL starting with https://', 'error');
      return;
    }
    setForm((prev) => ({ ...prev, photos: [trimmed, ...prev.photos.filter((p) => p !== trimmed)] }));
    setCustomPhoto('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await api('/listings', {
        method: 'POST',
        body: {
          ...form,
          rent_monthly: Number(form.rent_monthly),
          deposit: Number(form.deposit),
          maintenance: Number(form.maintenance),
          spots_left: Number(form.spots_left),
          total_flatmates: Number(form.total_flatmates),
        },
      });
      addToast('Your listing is live on RentPartner!', 'success');
      navigate(`/listings/${data.listing.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="page-shell container">
        <div className="empty-state" style={{ maxWidth: 560, margin: '2rem auto' }}>
          <PlusCircle size={36} color="var(--terracotta)" style={{ margin: '0 auto' }} />
          <h3>Sign in to post your flat or flatmate request</h3>
          <p>
            Creating a free account lets students and working professionals see your lifestyle
            preferences and message you directly inside RentPartner.
          </p>
          <Link to="/auth" className="btn btn-primary">
            Sign in / Create Account
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell container animate-rise">
      <div style={{ marginBottom: '1.6rem' }}>
        <span className="eyebrow">Post Once · Reach Everyone</span>
        <h1 className="font-display" style={{ margin: '0.3rem 0 0.35rem', fontSize: '2.2rem' }}>
          Share a room or find a flatmate
        </h1>
        <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
          Publish your spare bedroom or team-up request so compatible people can contact you right
          away.
        </p>
      </div>

      <div className="post-layout">
        <form onSubmit={handleSubmit} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
          {error && <div className="alert alert-error">{error}</div>}

          <div>
            <label style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', color: 'var(--ink-muted)', display: 'block', marginBottom: '0.5rem' }}>
              What are you posting?
            </label>
            <div className="intent-tabs" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
              <button
                type="button"
                className={`intent-tab ${form.intent === 'have-room' ? 'active' : ''}`}
                onClick={() => update('intent', 'have-room')}
              >
                I have a spare room
              </button>
              <button
                type="button"
                className={`intent-tab ${form.intent === 'need-flatmate' ? 'active' : ''}`}
                onClick={() => update('intent', 'need-flatmate')}
              >
                Looking to team up
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="p-title">Listing Headline</label>
            <input
              id="p-title"
              className="input"
              required
              minLength={6}
              placeholder="e.g., Sunny private room in 2 BHK near Indiranagar Metro"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
            />
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="p-city">City</label>
              <select
                id="p-city"
                className="select"
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="p-locality">Locality / Area</label>
              <input
                id="p-locality"
                className="input"
                required
                placeholder="e.g., Koramangala"
                value={form.locality}
                onChange={(e) => update('locality', e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="p-hint">Landmark (Optional)</label>
              <input
                id="p-hint"
                className="input"
                placeholder="e.g., 5 mins to Metro"
                value={form.address_hint}
                onChange={(e) => update('address_hint', e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="p-rent">Monthly Rent (₹)</label>
              <input
                id="p-rent"
                type="number"
                className="input font-mono"
                required
                min={1000}
                value={form.rent_monthly}
                onChange={(e) => update('rent_monthly', e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="p-deposit">Deposit (₹)</label>
              <input
                id="p-deposit"
                type="number"
                className="input font-mono"
                min={0}
                value={form.deposit}
                onChange={(e) => update('deposit', e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="p-maint">Maintenance / mo (₹)</label>
              <input
                id="p-maint"
                type="number"
                className="input font-mono"
                min={0}
                value={form.maintenance}
                onChange={(e) => update('maintenance', e.target.value)}
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="p-room">Room Type</label>
              <select
                id="p-room"
                className="select"
                value={form.room_type}
                onChange={(e) => update('room_type', e.target.value)}
              >
                <option value="private">Private Room</option>
                <option value="shared">Shared Room</option>
                <option value="studio">Studio</option>
                <option value="entire-flat">Entire Flat</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="p-bhk">Configuration</label>
              <select
                id="p-bhk"
                className="select"
                value={form.bhk}
                onChange={(e) => update('bhk', e.target.value)}
              >
                <option value="1 RK">1 RK</option>
                <option value="1 BHK">1 BHK</option>
                <option value="2 BHK">2 BHK</option>
                <option value="3 BHK">3 BHK</option>
                <option value="4 BHK">4 BHK</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="p-avail">Available From</label>
              <input
                id="p-avail"
                type="date"
                className="input"
                value={form.available_from}
                onChange={(e) => update('available_from', e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="p-desc">About the flat &amp; ideal flatmate</label>
            <textarea
              id="p-desc"
              className="textarea"
              required
              minLength={20}
              placeholder="Share details on flatmates, commute, bills split, kitchen setup, and what kind of roommate vibe works best…"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
          </div>

          <div>
            <div className="eyebrow" style={{ marginBottom: '0.65rem' }}>
              Flatmate Lifestyle Rules
            </div>
            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="p-role">Preferred Flatmate</label>
                <select id="p-role" className="select" value={form.preferred_role} onChange={(e) => update('preferred_role', e.target.value)}>
                  <option value="any">Student or Working Pro</option>
                  <option value="student">Student Preferred</option>
                  <option value="worker">Working Pro Preferred</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="p-gender">Gender Preference</label>
                <select id="p-gender" className="select" value={form.preferred_gender} onChange={(e) => update('preferred_gender', e.target.value)}>
                  <option value="any">Anyone</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="p-diet">Diet</label>
                <select id="p-diet" className="select" value={form.diet} onChange={(e) => update('diet', e.target.value)}>
                  <option value="any">Any Diet</option>
                  <option value="veg">Veg Only</option>
                  <option value="eggetarian">Eggetarian OK</option>
                  <option value="non-veg">Non-veg OK</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="p-smoke">Smoking</label>
                <select id="p-smoke" className="select" value={form.smoking} onChange={(e) => update('smoking', e.target.value)}>
                  <option value="no-smoking">No Smoking</option>
                  <option value="outside-only">Balcony Only</option>
                  <option value="allowed">Allowed</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="p-pets">Pets</label>
                <select id="p-pets" className="select" value={form.pets} onChange={(e) => update('pets', e.target.value)}>
                  <option value="pet-friendly">Pet-friendly</option>
                  <option value="no-pets">No Pets</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="p-sleep">Sleep Rhythm</label>
                <select id="p-sleep" className="select" value={form.sleep_schedule} onChange={(e) => update('sleep_schedule', e.target.value)}>
                  <option value="flexible">Flexible</option>
                  <option value="early-bird">Early Bird</option>
                  <option value="night-owl">Night Owl</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <div className="eyebrow" style={{ marginBottom: '0.6rem' }}>Amenities</div>
            <div className="toggle-chips">
              {AMENITY_OPTIONS.map((a) => (
                <button
                  key={a}
                  type="button"
                  className={`toggle-chip ${form.amenities.includes(a) ? 'active' : ''}`}
                  onClick={() => toggleAmenity(a)}
                >
                  {form.amenities.includes(a) && <Check size={12} />}
                  {a}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="eyebrow" style={{ marginBottom: '0.6rem' }}>Photos (select presets or add a link)</div>
            <div className="photo-preset-grid">
              {PHOTO_PRESETS.map((preset) => {
                const selected = form.photos.includes(preset.url);
                return (
                  <button
                    key={preset.url}
                    type="button"
                    className={`photo-preset ${selected ? 'selected' : ''}`}
                    onClick={() => togglePhoto(preset.url)}
                    title={preset.label}
                  >
                    <img src={preset.url} alt={preset.label} />
                    {selected && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: 'var(--terracotta)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Check size={13} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
              <input
                type="url"
                className="input"
                placeholder="Paste your own photo URL (https://…)"
                value={customPhoto}
                onChange={(e) => setCustomPhoto(e.target.value)}
              />
              <button type="button" className="btn btn-outline btn-sm" style={{ height: 'auto' }} onClick={addCustomPhoto}>
                Add
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ alignSelf: 'flex-start', paddingInline: '2rem' }}>
            {submitting ? 'Publishing…' : 'Publish Listing'}
          </button>
        </form>

        {/* Sticky Live Card Preview */}
        <aside style={{ position: 'sticky', top: 'calc(var(--nav-height) + 1.25rem)' }}>
          <div className="eyebrow" style={{ marginBottom: '0.6rem' }}>Live Card Preview</div>
          <div className="listing-card">
            <div className="card-media">
              <img src={form.photos[0]} alt="Listing preview" />
              <div className="card-top-badges">
                <span className={`pill ${form.intent === 'have-room' ? 'pill-terracotta' : 'pill-ochre'}`}>
                  {form.intent === 'have-room' ? 'Spare Room' : 'Seeking Flatmate'}
                </span>
              </div>
              <div className="card-rent-stamp">
                {formatINR(form.rent_monthly)}
                <span> / mo</span>
              </div>
            </div>
            <div className="card-body">
              <div className="card-loc">
                <MapPin size={14} />
                <span>
                  {form.locality || 'Locality'}, {form.city}
                </span>
                <span style={{ color: 'var(--ink-muted)', marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
                  {form.bhk}
                </span>
              </div>
              <h3 className="card-title">
                {form.title || 'Your listing headline will appear right here'}
              </h3>
              <div className="card-tags">
                <span className="pill">{humanizeLabel(form.room_type)}</span>
                <span className="pill">{humanizeLabel(form.diet)}</span>
                {form.smoking === 'no-smoking' && <span className="pill">Non-smoking</span>}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
