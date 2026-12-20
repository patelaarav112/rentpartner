import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, CheckCircle2, Plus, User } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CITIES, formatINR, humanizeLabel, initials } from '../utils/format';

export default function ProfilePage() {
  const { user, loading: authLoading, updateProfile } = useAuth();
  const { addToast } = useToast();

  const [form, setForm] = useState(null);
  const [myListings, setMyListings] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      role: user.role || 'worker',
      city: user.city || 'Bengaluru',
      occupation: user.occupation || '',
      age: user.age || '',
      bio: user.bio || '',
      diet: user.diet || 'any',
      smoking: user.smoking || 'non-smoker',
      pets: user.pets || 'no-pets',
      sleep_schedule: user.sleep_schedule || 'flexible',
      cleanliness: user.cleanliness || 'balanced',
    });
    api('/listings/mine')
      .then((data) => setMyListings(data.listings || []))
      .catch(() => {});
  }, [user]);

  if (!authLoading && !user) {
    return (
      <main className="page-shell container">
        <div className="empty-state" style={{ maxWidth: 520, margin: '2rem auto' }}>
          <User size={34} color="var(--terracotta)" style={{ margin: '0 auto' }} />
          <h3>Sign in to manage your profile</h3>
          <p>Edit your lifestyle preferences to keep your flatmate match scores accurate.</p>
          <Link to="/auth" className="btn btn-primary">Sign in</Link>
        </div>
      </main>
    );
  }

  if (!form) return null;

  const set = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      addToast('Profile & match preferences updated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (listing) => {
    const next = listing.status === 'active' ? 'filled' : 'active';
    try {
      const data = await api(`/listings/${listing.id}`, {
        method: 'PATCH',
        body: { status: next },
      });
      setMyListings((prev) => prev.map((l) => (l.id === listing.id ? { ...l, status: data.listing.status } : l)));
      addToast(next === 'filled' ? 'Marked as filled (hidden from search).' : 'Listing reactivated!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api(`/listings/${id}`, { method: 'DELETE' });
      setMyListings((prev) => prev.filter((l) => l.id !== id));
      addToast('Listing deleted.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <main className="page-shell container animate-rise">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
        <div
          className="avatar-circle"
          style={{ width: 64, height: 64, fontSize: '1.4rem', backgroundColor: user.avatar_color }}
        >
          {initials(user.name)}
        </div>
        <div>
          <span className="eyebrow">Profile &amp; Preferences</span>
          <h1 className="font-display" style={{ margin: '0.15rem 0 0', fontSize: '2rem' }}>
            {user.name}
          </h1>
          <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>{user.email}</div>
        </div>
      </div>

      <div className="detail-grid">
        <form onSubmit={handleSave} className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 className="font-display" style={{ margin: 0, fontSize: '1.25rem' }}>
            Edit your flatmate profile
          </h2>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="pf-name">Full Name</label>
              <input id="pf-name" className="input" required value={form.name} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pf-age">Age</label>
              <input id="pf-age" type="number" className="input" min={16} max={99} value={form.age} onChange={(e) => set('age', e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="pf-role">Role</label>
              <select id="pf-role" className="select" value={form.role} onChange={(e) => set('role', e.target.value)}>
                <option value="student">Student</option>
                <option value="worker">Working Professional</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="pf-city">City</label>
              <select id="pf-city" className="select" value={form.city} onChange={(e) => set('city', e.target.value)}>
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="pf-occ">College / Workplace</label>
            <input id="pf-occ" className="input" value={form.occupation} onChange={(e) => set('occupation', e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="pf-bio">Short Bio</label>
            <textarea id="pf-bio" className="textarea" value={form.bio} onChange={(e) => set('bio', e.target.value)} />
          </div>

          <div style={{ borderTop: '1px solid var(--rule)', paddingTop: '0.9rem' }}>
            <div className="eyebrow" style={{ marginBottom: '0.65rem' }}>Lifestyle (Recalculates Match % Across Site)</div>
            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="pf-diet">Diet</label>
                <select id="pf-diet" className="select" value={form.diet} onChange={(e) => set('diet', e.target.value)}>
                  <option value="veg">Vegetarian</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="non-veg">Non-veg</option>
                  <option value="any">Flexible</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="pf-smoke">Smoking</label>
                <select id="pf-smoke" className="select" value={form.smoking} onChange={(e) => set('smoking', e.target.value)}>
                  <option value="non-smoker">Non-smoker</option>
                  <option value="occasional">Occasional</option>
                  <option value="smoker">Smoker</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="pf-pets">Pets</label>
                <select id="pf-pets" className="select" value={form.pets} onChange={(e) => set('pets', e.target.value)}>
                  <option value="pet-friendly">Pet-friendly</option>
                  <option value="no-pets">No Pets</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="pf-sleep">Sleep Rhythm</label>
                <select id="pf-sleep" className="select" value={form.sleep_schedule} onChange={(e) => set('sleep_schedule', e.target.value)}>
                  <option value="early-bird">Early Bird</option>
                  <option value="flexible">Flexible</option>
                  <option value="night-owl">Night Owl</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="pf-clean">Tidiness</label>
                <select id="pf-clean" className="select" value={form.cleanliness} onChange={(e) => set('cleanliness', e.target.value)}>
                  <option value="very-tidy">Very Tidy</option>
                  <option value="balanced">Balanced</option>
                  <option value="relaxed">Relaxed</option>
                </select>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>

        {/* My Posted Listings */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.25rem' }}>
              My listings ({myListings.length})
            </h2>
            <Link to="/post" className="btn btn-outline btn-sm">
              <Plus size={14} /> New
            </Link>
          </div>

          {myListings.length === 0 ? (
            <div className="empty-state" style={{ padding: '2rem 1.2rem' }}>
              <p style={{ marginBottom: '0.9rem' }}>You have not posted a room or flatmate request yet.</p>
              <Link to="/post" className="btn btn-primary btn-sm">Post Your First Listing</Link>
            </div>
          ) : (
            myListings.map((l) => (
              <div key={l.id} className="surface-card" style={{ padding: '1rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <img
                    src={l.photos?.[0] || '/images/flat-bengaluru.jpg'}
                    alt={l.title}
                    style={{ width: 68, height: 54, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <Link to={`/listings/${l.id}`} style={{ fontWeight: 700, fontSize: '0.92rem', display: 'block', lineHeight: 1.25 }}>
                      {l.title}
                    </Link>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                      {l.locality}, {l.city} · {formatINR(l.rent_monthly)}/mo
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.75rem', paddingTop: '0.65rem', borderTop: '1px solid var(--rule)', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`pill ${l.status === 'active' ? 'pill-sage' : ''}`}>
                    {l.status === 'active' ? 'Active' : 'Filled'} · {humanizeLabel(l.intent)}
                  </span>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggleStatus(l)}>
                      <CheckCircle2 size={13} />
                      {l.status === 'active' ? 'Mark Filled' : 'Reopen'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      aria-label="Delete listing"
                      onClick={() => handleDelete(l.id)}
                      style={{ color: '#9f2d25' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
