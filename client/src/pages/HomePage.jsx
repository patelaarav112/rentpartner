import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Search, ArrowRight, Sparkles, Home as HomeIcon } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CITIES, formatINR } from '../utils/format';
import FilterBar from '../components/FilterBar';
import ListingCard from '../components/ListingCard';
import CompatibilityRing from '../components/CompatibilityRing';

const DEFAULT_FILTERS = {
  q: '',
  intent: 'all',
  city: 'all',
  roomType: 'all',
  role: 'all',
  diet: 'all',
  smoking: 'all',
  pets: 'all',
  sleep: 'all',
  maxRent: '',
  sort: 'newest',
};

export default function HomePage() {
  const { user, setSavedCount } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const resultsRef = useRef(null);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [heroQuery, setHeroQuery] = useState('');
  const [heroCity, setHeroCity] = useState('all');
  const [listings, setListings] = useState([]);
  const [featured, setFeatured] = useState(null);
  const [stats, setStats] = useState({ cities: [], total_listings: 0, rooms_count: 0, seekers_count: 0, members_count: 0 });
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      const data = await api('/listings/meta/stats');
      setStats(data);
    } catch {
      // ignore stats failure
    }
  }, []);

  const fetchListings = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v !== '' && v !== 'all') params.set(k, v);
      });
      const qs = params.toString();
      const data = await api(`/listings${qs ? `?${qs}` : ''}`);
      setListings(data.listings || []);
      setFeatured((prev) => prev || data.listings?.[0] || null);
    } catch (err) {
      addToast(err.message || 'Could not load listings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchListings(filters);
    }, 140);
    return () => window.clearTimeout(timer);
  }, [filters, user, fetchListings]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    setFilters((prev) => ({
      ...prev,
      q: heroQuery.trim(),
      city: heroCity,
    }));
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleToggleSave = async (listingId) => {
    if (!user) {
      addToast('Sign in to shortlist flats and compare matches.', 'info');
      navigate('/auth');
      return;
    }
    try {
      const data = await api(`/favorites/${listingId}/toggle`, { method: 'POST' });
      setSavedCount(data.savedCount);
      setListings((prev) =>
        prev.map((l) => (l.id === listingId ? { ...l, is_favorited: data.saved } : l))
      );
      addToast(data.saved ? 'Saved to your shortlist.' : 'Removed from saved.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const cityCountMap = new Map(stats.cities.map((c) => [c.city, c.count]));

  return (
    <main>
      {/* Editorial Asymmetric Hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="animate-rise">
            <span className="eyebrow">
              <Sparkles size={13} /> Zero-Brokerage Flatmate Board · India
            </span>
            <h1 className="hero-title">
              Stop searching everywhere.
              <br />
              Meet your <span className="highlight">right flatmate</span> here.
            </h1>
            <p className="hero-sub">
              One calm home for students and working professionals to list spare rooms, team up on
              new flats, and match on sleep, food, and tidiness before you ever sign a lease.
            </p>

            <form className="hero-search" onSubmit={handleHeroSearch}>
              <div className="hero-search-field">
                <Search size={17} color="var(--ink-muted)" />
                <input
                  type="text"
                  placeholder="Area, college, tech park, metro…"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  aria-label="Search area or keyword"
                />
              </div>
              <div className="hero-search-field">
                <MapPin size={17} color="var(--terracotta)" />
                <select
                  value={heroCity}
                  onChange={(e) => setHeroCity(e.target.value)}
                  aria-label="Select city"
                >
                  <option value="all">All Cities</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary" style={{ height: 46 }}>
                Find Flats <ArrowRight size={16} />
              </button>
            </form>

            <div className="hero-stats">
              <div className="hero-stat">
                <strong>{stats.total_listings || 12}+</strong>
                <span>Active listings</span>
              </div>
              <div className="hero-stat">
                <strong>{stats.cities.length || 5}</strong>
                <span>Student &amp; tech hubs</span>
              </div>
              <div className="hero-stat">
                <strong>₹0</strong>
                <span>Brokerage fee</span>
              </div>
              <div className="hero-stat">
                <strong>{user ? 'Live' : '1-click'}</strong>
                <span>{user ? 'Match scores on' : 'Lifestyle matching'}</span>
              </div>
            </div>
          </div>

          {/* Right: Tactile featured flat card */}
          <div className="hero-visual animate-rise" style={{ animationDelay: '90ms' }}>
            <Link
              to={featured ? `/listings/${featured.id}` : '#browse'}
              className="hero-card"
              style={{ display: 'block' }}
            >
              <div className="hero-card-media">
                <img
                  src={featured?.photos?.[0] || '/images/room-indiranagar.jpg'}
                  alt={featured?.title || 'Featured shared flat room'}
                />
                <div className="card-top-badges">
                  <span className="pill pill-ink">Featured Today</span>
                </div>
                <div className="card-rent-stamp">
                  {formatINR(featured?.rent_monthly || 18500)}
                  <span> / mo</span>
                </div>
              </div>
              <div className="hero-card-body">
                <div className="card-loc">
                  <MapPin size={14} />
                  {featured ? `${featured.locality}, ${featured.city}` : 'Indiranagar, Bengaluru'}
                </div>
                <h2
                  className="font-display"
                  style={{ margin: '0.3rem 0 0.5rem', fontSize: '1.18rem', lineHeight: 1.25 }}
                >
                  {featured?.title || 'Sunlit private bedroom in 3 BHK with balcony garden'}
                </h2>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span className="pill">{featured?.bhk || '3 BHK'}</span>
                  <span className="pill pill-sage">Direct owner/tenant</span>
                  <span className="pill">No smoking</span>
                </div>
              </div>
            </Link>

            <div className="hero-floating-stamp">
              <CompatibilityRing
                score={featured?.compatibility?.score || 92}
                size={46}
                label={user ? 'Your lifestyle fit' : 'Diet · Sleep · Tidy'}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Browse section */}
      <section id="browse" ref={resultsRef} className="container" style={{ paddingTop: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div>
            <span className="eyebrow">Live Housing Board</span>
            <h2 className="font-display" style={{ margin: '0.3rem 0 0', fontSize: '2rem' }}>
              Explore rooms &amp; flatmates
            </h2>
          </div>
          {!user && (
            <Link to="/auth" className="btn btn-outline btn-sm">
              <Sparkles size={14} color="var(--sage)" /> Sign in for personal match %
            </Link>
          )}
        </div>

        <div className="city-strip" aria-label="Quick city filter">
          <button
            type="button"
            className={`city-chip ${filters.city === 'all' ? 'active' : ''}`}
            onClick={() => setFilters((p) => ({ ...p, city: 'all' }))}
          >
            All Cities <small>{stats.total_listings}</small>
          </button>
          {CITIES.map((city) => {
            const count = cityCountMap.get(city) || 0;
            return (
              <button
                key={city}
                type="button"
                className={`city-chip ${filters.city === city ? 'active' : ''}`}
                onClick={() => setFilters((p) => ({ ...p, city }))}
              >
                {city}
                {count > 0 && <small>{count}</small>}
              </button>
            );
          })}
        </div>

        <FilterBar
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
          total={listings.length}
          isAuthenticated={Boolean(user)}
        />

        {loading ? (
          <div className="listings-grid">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="listing-card" style={{ border: '1px solid var(--rule)' }}>
                <div className="skeleton" style={{ aspectRatio: '4 / 3', borderRadius: 0 }} />
                <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="skeleton" style={{ height: 14, width: '45%' }} />
                  <div className="skeleton" style={{ height: 22, width: '90%' }} />
                  <div className="skeleton" style={{ height: 26, width: '70%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="empty-state">
            <HomeIcon size={34} color="var(--terracotta)" style={{ margin: '0 auto' }} />
            <h3>No flats matched those exact filters</h3>
            <p>
              Try loosening your budget or city filter—or be the first to post a listing in this
              area so flatmates can find you.
            </p>
            <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Reset All Filters
              </button>
              <Link to="/post" className="btn btn-primary">
                Post a Listing
              </Link>
            </div>
          </div>
        ) : (
          <div className="listings-grid">
            {listings.map((item) => (
              <ListingCard key={item.id} listing={item} onToggleSave={handleToggleSave} />
            ))}
          </div>
        )}
      </section>

      {/* How it works editorial band */}
      <section className="how-section">
        <div className="container">
          <span className="eyebrow">Built for Real Shared Living</span>
          <h2 className="font-display" style={{ margin: '0.35rem 0 0', fontSize: '2rem' }}>
            How RentPartner skips the chaos
          </h2>

          <div className="how-grid">
            <article className="how-card">
              <div className="how-num">01 / FILTER</div>
              <h3>Pick your city, budget &amp; vibe</h3>
              <p>
                Whether you are moving for college or a new tech role, filter real flats by metro
                access, ₹ rent, food habits, smoking rules, and pet preference.
              </p>
            </article>
            <article className="how-card">
              <div className="how-num">02 / MATCH</div>
              <h3>See lifestyle fit before messaging</h3>
              <p>
                Your profile automatically scores every room for diet, sleep rhythm, and tidiness so
                you avoid awkward surprises after shifting in.
              </p>
            </article>
            <article className="how-card">
              <div className="how-num">03 / CONNECT</div>
              <h3>Message directly &amp; post in minutes</h3>
              <p>
                Already have a flat with one empty bedroom? Or looking to split a fresh 2 BHK?
                Post once and talk directly inside RentPartner Messages.
              </p>
            </article>
          </div>
        </div>
      </section>
    </main>
  );
}
