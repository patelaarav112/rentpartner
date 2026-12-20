import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Home, Plus, Heart, MessageSquare, Menu, X, LogOut, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { initials } from '../utils/format';

export default function Navbar() {
  const { user, unreadCount, savedCount, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    addToast('Signed out safely.', 'info');
    navigate('/');
  };

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <Link to="/" className="brand" onClick={() => setOpen(false)}>
            <span className="brand-mark" aria-hidden="true">
              <Home size={18} strokeWidth={2.4} />
            </span>
            <span>
              RentPartner<span className="brand-dot">.</span>
            </span>
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Explore
            </NavLink>
            <NavLink
              to="/saved"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Heart size={15} />
              Saved
              {user && savedCount > 0 && <span className="nav-badge">{savedCount}</span>}
            </NavLink>
            <NavLink
              to="/messages"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <MessageSquare size={15} />
              Messages
              {user && unreadCount > 0 && <span className="nav-badge">{unreadCount}</span>}
            </NavLink>
          </nav>

          <div className="nav-actions">
            <Link to="/post" className="btn btn-primary btn-sm">
              <Plus size={16} strokeWidth={2.5} />
              Post Flat / Room
            </Link>
            {user ? (
              <>
                <Link to="/profile" className="avatar-chip" title="Profile & Preferences">
                  <span
                    className="avatar-circle"
                    style={{ backgroundColor: user.avatar_color || '#C8553D' }}
                  >
                    {initials(user.name)}
                  </span>
                  <span>{user.name.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <Link to="/auth" className="btn btn-outline btn-sm">
                Sign in
              </Link>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {open && (
        <div className="mobile-drawer">
          <Link to="/" className="btn btn-outline" onClick={() => setOpen(false)}>
            Explore Flats &amp; Flatmates
          </Link>
          <Link to="/post" className="btn btn-primary" onClick={() => setOpen(false)}>
            <Plus size={16} /> Post Flat / Room
          </Link>
          <Link to="/saved" className="btn btn-outline" onClick={() => setOpen(false)}>
            <Heart size={16} /> Saved {user && savedCount > 0 ? `(${savedCount})` : ''}
          </Link>
          <Link to="/messages" className="btn btn-outline" onClick={() => setOpen(false)}>
            <MessageSquare size={16} /> Messages {user && unreadCount > 0 ? `(${unreadCount})` : ''}
          </Link>
          {user ? (
            <>
              <Link to="/profile" className="btn btn-outline" onClick={() => setOpen(false)}>
                <User size={16} /> {user.name} (Profile)
              </Link>
              <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                <LogOut size={16} /> Sign out
              </button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-ink" onClick={() => setOpen(false)}>
              Sign in / Create Account
            </Link>
          )}
        </div>
      )}
    </>
  );
}
