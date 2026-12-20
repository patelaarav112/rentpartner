import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <Link to="/" className="brand" style={{ fontSize: '1.15rem' }}>
            <span className="brand-mark" style={{ width: 28, height: 28 }}>
              <Home size={14} strokeWidth={2.5} />
            </span>
            <span>
              RentPartner<span className="brand-dot">.</span>
            </span>
          </Link>
          <p style={{ margin: '0.45rem 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
            One place for students &amp; working professionals to share flats without broker drama.
          </p>
        </div>

        <div className="footer-links">
          <Link to="/">Explore Listings</Link>
          <Link to="/post">Post a Room</Link>
          <Link to="/saved">Saved</Link>
          <Link to="/messages">Messages</Link>
          <Link to="/auth">Account</Link>
        </div>

        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
          Made for shared living in India · ₹ INR
        </div>
      </div>
    </footer>
  );
}
