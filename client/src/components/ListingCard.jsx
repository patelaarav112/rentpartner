import { Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin, Sparkles, CheckCircle2, GraduationCap, Briefcase } from 'lucide-react';
import { formatDate, formatINR, humanizeLabel, initials } from '../utils/format';

export default function ListingCard({ listing, onToggleSave }) {
  const navigate = useNavigate();
  const photo = listing.photos?.[0] || '/images/flat-bengaluru.jpg';
  const isSpareRoom = listing.intent === 'have-room';

  const handleHeart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave(listing.id);
    } else {
      navigate('/auth');
    }
  };

  return (
    <Link to={`/listings/${listing.id}`} className="listing-card">
      <div className="card-media">
        <img src={photo} alt={listing.title} loading="lazy" />

        <div className="card-top-badges">
          <span className={`pill ${isSpareRoom ? 'pill-terracotta' : 'pill-ochre'}`}>
            {isSpareRoom ? 'Spare Room' : 'Seeking Flatmate'}
          </span>

          <button
            type="button"
            className={`save-btn ${listing.is_favorited ? 'saved' : ''}`}
            onClick={handleHeart}
            aria-label={listing.is_favorited ? 'Remove from saved' : 'Save listing'}
            title={listing.is_favorited ? 'Saved' : 'Save to shortlist'}
          >
            <Heart size={16} fill={listing.is_favorited ? 'currentColor' : 'none'} />
          </button>
        </div>

        <div className="card-rent-stamp">
          {formatINR(listing.rent_monthly)}
          <span> / mo</span>
        </div>

        {listing.compatibility && (
          <div className="card-match-badge">
            <Sparkles size={12} />
            {listing.compatibility.score}% match
          </div>
        )}
      </div>

      <div className="card-body">
        <div className="card-loc">
          <MapPin size={14} />
          <span>
            {listing.locality}, {listing.city}
          </span>
          <span style={{ color: 'var(--ink-muted)', marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
            {listing.bhk}
          </span>
        </div>

        <h3 className="card-title">{listing.title}</h3>

        <div className="card-tags">
          <span className="pill">{humanizeLabel(listing.room_type)}</span>
          {listing.preferred_role !== 'any' ? (
            <span className="pill">
              {listing.preferred_role === 'student' ? (
                <GraduationCap size={12} />
              ) : (
                <Briefcase size={12} />
              )}
              {humanizeLabel(listing.preferred_role)}s
            </span>
          ) : (
            <span className="pill">Students &amp; Pros</span>
          )}
          {listing.diet === 'veg' && <span className="pill pill-sage">Veg</span>}
          {listing.smoking === 'no-smoking' && <span className="pill">Non-smoking</span>}
          {listing.pets === 'pet-friendly' && <span className="pill">Pet-friendly</span>}
        </div>

        <div className="card-footer">
          <div className="card-owner">
            <span
              className="avatar-circle"
              style={{
                width: 24,
                height: 24,
                fontSize: '0.68rem',
                backgroundColor: listing.owner?.avatar_color || '#C8553D',
              }}
            >
              {initials(listing.owner?.name || 'RP')}
            </span>
            <span>{listing.owner?.name?.split(' ')[0] || 'Member'}</span>
            {listing.owner?.verified && (
              <CheckCircle2 size={13} color="#2F5D46" title="Verified member" />
            )}
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
            {formatDate(listing.available_from).replace(/ 20\d{2}$/, '')}
          </span>
        </div>
      </div>
    </Link>
  );
}
