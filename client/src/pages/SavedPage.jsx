import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ListingCard from '../components/ListingCard';

export default function SavedPage() {
  const { user, loading: authLoading, setSavedCount } = useAuth();
  const { addToast } = useToast();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api('/favorites')
      .then((data) => setListings(data.listings || []))
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [user, authLoading, addToast]);

  const handleToggleSave = async (listingId) => {
    try {
      const data = await api(`/favorites/${listingId}/toggle`, { method: 'POST' });
      setSavedCount(data.savedCount);
      if (!data.saved) {
        setListings((prev) => prev.filter((l) => l.id !== listingId));
        addToast('Removed from shortlist.', 'info');
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="page-shell container">
        <div className="empty-state" style={{ maxWidth: 540, margin: '2rem auto' }}>
          <Heart size={34} color="var(--terracotta)" style={{ margin: '0 auto' }} />
          <h3>Keep your favourite rooms in one shortlist</h3>
          <p>Sign in to bookmark flats, compare rent &amp; match scores, and message owners anytime.</p>
          <Link to="/auth" className="btn btn-primary">Sign in</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell container animate-rise">
      <div style={{ marginBottom: '1.6rem' }}>
        <span className="eyebrow">Your Shortlist</span>
        <h1 className="font-display" style={{ margin: '0.3rem 0 0', fontSize: '2.1rem' }}>
          Saved flats &amp; flatmates
        </h1>
      </div>

      {loading ? (
        <div className="listings-grid">
          {[1, 2, 3].map((n) => (
            <div key={n} className="skeleton" style={{ height: 320, borderRadius: 18 }} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="empty-state">
          <Heart size={34} color="var(--terracotta)" style={{ margin: '0 auto' }} />
          <h3>Nothing saved yet</h3>
          <p>Tap the heart icon on any room or flatmate listing to compare your top picks here.</p>
          <Link to="/" className="btn btn-primary">Browse Listings</Link>
        </div>
      ) : (
        <div className="listings-grid">
          {listings.map((item) => (
            <ListingCard key={item.id} listing={item} onToggleSave={handleToggleSave} />
          ))}
        </div>
      )}
    </main>
  );
}
