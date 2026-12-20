import { RotateCcw, Search, Leaf, Ban, PawPrint, Moon, Sun } from 'lucide-react';
import { CITIES } from '../utils/format';

export default function FilterBar({ filters, onChange, onReset, total, isAuthenticated }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });

  const hasActiveFilters =
    filters.q ||
    filters.intent !== 'all' ||
    filters.city !== 'all' ||
    filters.roomType !== 'all' ||
    filters.role !== 'all' ||
    filters.maxRent !== '' ||
    filters.diet !== 'all' ||
    filters.smoking !== 'all' ||
    filters.pets !== 'all' ||
    filters.sleep !== 'all';

  return (
    <section className="filter-panel" aria-label="Filter flats and flatmates">
      <div className="filter-top">
        <div className="intent-tabs" role="tablist" aria-label="Listing type">
          {[
            { id: 'all', label: 'All Listings' },
            { id: 'have-room', label: 'Spare Room' },
            { id: 'need-flatmate', label: 'Seeking Flatmate' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filters.intent === tab.id}
              className={`intent-tab ${filters.intent === tab.id ? 'active' : ''}`}
              onClick={() => set('intent', tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            {total} {total === 1 ? 'listing' : 'listings'} found
          </span>
          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
              <RotateCcw size={14} /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="filter-controls">
        <div className="field">
          <label htmlFor="filter-q">Area / Keyword</label>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              id="filter-q"
              type="text"
              className="input"
              style={{ paddingLeft: 32 }}
              placeholder="Indiranagar, metro, desk…"
              value={filters.q}
              onChange={(e) => set('q', e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="filter-city">City</label>
          <select
            id="filter-city"
            className="select"
            value={filters.city}
            onChange={(e) => set('city', e.target.value)}
          >
            <option value="all">All Cities</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-budget">Max Rent (₹/mo)</label>
          <select
            id="filter-budget"
            className="select"
            value={filters.maxRent}
            onChange={(e) => set('maxRent', e.target.value)}
          >
            <option value="">Any Budget</option>
            <option value="10000">Up to ₹10,000</option>
            <option value="15000">Up to ₹15,000</option>
            <option value="20000">Up to ₹20,000</option>
            <option value="25000">Up to ₹25,000</option>
            <option value="35000">Up to ₹35,000</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-room">Room Type</label>
          <select
            id="filter-room"
            className="select"
            value={filters.roomType}
            onChange={(e) => set('roomType', e.target.value)}
          >
            <option value="all">Any Type</option>
            <option value="private">Private Room</option>
            <option value="shared">Shared Room</option>
            <option value="studio">Studio</option>
            <option value="entire-flat">Entire Flat</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="filter-sort">Sort By</label>
          <select
            id="filter-sort"
            className="select"
            value={filters.sort}
            onChange={(e) => set('sort', e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="rent_asc">Rent: Low to High</option>
            <option value="rent_desc">Rent: High to Low</option>
            {isAuthenticated && <option value="match">Best Compatibility Match</option>}
          </select>
        </div>
      </div>

      <div className="filter-toggles">
        <div className="toggle-chips">
          <button
            type="button"
            className={`toggle-chip ${filters.role === 'student' ? 'active' : ''}`}
            onClick={() => set('role', filters.role === 'student' ? 'all' : 'student')}
          >
            Students Welcome
          </button>
          <button
            type="button"
            className={`toggle-chip ${filters.role === 'worker' ? 'active' : ''}`}
            onClick={() => set('role', filters.role === 'worker' ? 'all' : 'worker')}
          >
            Working Pros
          </button>
          <button
            type="button"
            className={`toggle-chip ${filters.diet === 'veg' ? 'active' : ''}`}
            onClick={() => set('diet', filters.diet === 'veg' ? 'all' : 'veg')}
          >
            <Leaf size={13} /> Veg Only
          </button>
          <button
            type="button"
            className={`toggle-chip ${filters.smoking === 'no-smoking' ? 'active' : ''}`}
            onClick={() => set('smoking', filters.smoking === 'no-smoking' ? 'all' : 'no-smoking')}
          >
            <Ban size={13} /> Non-smoking
          </button>
          <button
            type="button"
            className={`toggle-chip ${filters.pets === 'pet-friendly' ? 'active' : ''}`}
            onClick={() => set('pets', filters.pets === 'pet-friendly' ? 'all' : 'pet-friendly')}
          >
            <PawPrint size={13} /> Pet-friendly
          </button>
          <button
            type="button"
            className={`toggle-chip ${filters.sleep === 'early-bird' ? 'active' : ''}`}
            onClick={() => set('sleep', filters.sleep === 'early-bird' ? 'all' : 'early-bird')}
          >
            <Sun size={13} /> Early Bird
          </button>
          <button
            type="button"
            className={`toggle-chip ${filters.sleep === 'night-owl' ? 'active' : ''}`}
            onClick={() => set('sleep', filters.sleep === 'night-owl' ? 'all' : 'night-owl')}
          >
            <Moon size={13} /> Night Owl
          </button>
        </div>
      </div>
    </section>
  );
}
