import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CITIES } from '../utils/format';

export default function AuthPage() {
  const { login, register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    city: 'Bengaluru',
    occupation: '',
    diet: 'veg',
    smoking: 'non-smoker',
    pets: 'pet-friendly',
    sleep_schedule: 'flexible',
    cleanliness: 'balanced',
  });

  const set = (key, value) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(form.email, form.password);
        addToast(`Welcome back, ${user.name.split(' ')[0]}!`, 'success');
      } else {
        const user = await register(form);
        addToast(`Welcome to RentPartner, ${user.name.split(' ')[0]}!`, 'success');
      }
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login('aarav@demo.rentpartner.in', 'demo1234');
      addToast(`Signed in as demo member ${user.name}!`, 'success');
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-shell container animate-rise">
      <div className="auth-wrap">
        <div style={{ textAlign: 'center', marginBottom: '1.6rem' }}>
          <span className="eyebrow">
            <Sparkles size={13} /> RentPartner Account
          </span>
          <h1 className="font-display" style={{ margin: '0.4rem 0 0.35rem', fontSize: '2.1rem' }}>
            {mode === 'login' ? 'Welcome back' : 'Create your flatmate profile'}
          </h1>
          <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
            Save shortlisted rooms, unlock compatibility match %, and message flatmates directly.
          </p>
        </div>

        <div className="surface-card" style={{ borderColor: 'var(--ink)', boxShadow: '6px 6px 0 var(--terracotta)' }}>
          <div className="intent-tabs" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', marginBottom: '1.25rem' }}>
            <button
              type="button"
              className={`intent-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`intent-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  className="input"
                  required
                  placeholder="e.g., Siddharth Verma"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="input"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
              />
            </div>

            {mode === 'register' && (
              <>
                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="auth-role">I am a…</label>
                    <select id="auth-role" className="select" value={form.role} onChange={(e) => set('role', e.target.value)}>
                      <option value="student">Student</option>
                      <option value="worker">Working Professional</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="auth-city">Primary City</label>
                    <select id="auth-city" className="select" value={form.city} onChange={(e) => set('city', e.target.value)}>
                      {CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="auth-occ">College / Workplace (Optional)</label>
                  <input
                    id="auth-occ"
                    className="input"
                    placeholder="e.g., B.Tech at PES / Software Engineer"
                    value={form.occupation}
                    onChange={(e) => set('occupation', e.target.value)}
                  />
                </div>

                <div style={{ borderTop: '1px solid var(--rule)', paddingTop: '0.85rem' }}>
                  <div className="eyebrow" style={{ marginBottom: '0.6rem' }}>
                    Lifestyle (powers your Match %)
                  </div>
                  <div className="form-grid-2">
                    <div className="field">
                      <label htmlFor="auth-diet">Diet</label>
                      <select id="auth-diet" className="select" value={form.diet} onChange={(e) => set('diet', e.target.value)}>
                        <option value="veg">Vegetarian</option>
                        <option value="eggetarian">Eggetarian</option>
                        <option value="non-veg">Non-veg</option>
                        <option value="any">Flexible</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="auth-smoke">Smoking</label>
                      <select id="auth-smoke" className="select" value={form.smoking} onChange={(e) => set('smoking', e.target.value)}>
                        <option value="non-smoker">Non-smoker</option>
                        <option value="occasional">Occasional</option>
                        <option value="smoker">Smoker</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="auth-pets">Pets</label>
                      <select id="auth-pets" className="select" value={form.pets} onChange={(e) => set('pets', e.target.value)}>
                        <option value="pet-friendly">Pet-friendly</option>
                        <option value="no-pets">Prefer no pets</option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="auth-sleep">Sleep Schedule</label>
                      <select id="auth-sleep" className="select" value={form.sleep_schedule} onChange={(e) => set('sleep_schedule', e.target.value)}>
                        <option value="flexible">Flexible</option>
                        <option value="early-bird">Early Bird</option>
                        <option value="night-owl">Night Owl</option>
                      </select>
                    </div>
                  </div>
                </div>
              </>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '0.4rem' }}>
              {submitting ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight size={16} />
            </button>
          </form>

          {mode === 'login' && (
            <div style={{ marginTop: '1.25rem', paddingTop: '1.1rem', borderTop: '1px dashed var(--rule-strong)' }}>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginBottom: '0.6rem' }}>
                Want to explore everything immediately? Try the seeded demo account:
              </div>
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%' }}
                onClick={handleDemoLogin}
                disabled={submitting}
              >
                Continue as Demo Member (Aarav · Bengaluru)
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
