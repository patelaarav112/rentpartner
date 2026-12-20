import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, ExternalLink } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR, formatTimeAgo, initials } from '../utils/format';

export default function MessagesPage() {
  const { user, loading: authLoading, setUnreadCount } = useAuth();
  const { addToast } = useToast();
  const [threads, setThreads] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadThreads = useCallback(async () => {
    try {
      const data = await api('/inquiries');
      const list = data.threads || [];
      setThreads(list);
      setUnreadCount(data.unreadCount || 0);
      setActiveId((prev) => prev || list[0]?.id || null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast, setUnreadCount]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    loadThreads();
  }, [user, authLoading, loadThreads]);

  const activeThread = threads.find((t) => t.id === activeId) || null;

  const selectThread = async (thread) => {
    setActiveId(thread.id);
    if (thread.unread_count > 0) {
      try {
        const data = await api(`/inquiries/${thread.id}/read`, { method: 'POST' });
        setUnreadCount(data.unreadCount);
        setThreads((prev) =>
          prev.map((t) => (t.id === thread.id ? { ...t, unread_count: 0 } : t))
        );
      } catch {
        // ignore read error
      }
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!activeThread || !reply.trim()) return;
    setSending(true);
    try {
      const data = await api(`/inquiries/${activeThread.id}/reply`, {
        method: 'POST',
        body: { message: reply.trim() },
      });
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                unread_count: 0,
                last_message_at: data.message.created_at,
                messages: [...t.messages, data.message],
              }
            : t
        )
      );
      setReply('');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  if (!authLoading && !user) {
    return (
      <main className="page-shell container">
        <div className="empty-state" style={{ maxWidth: 540, margin: '2rem auto' }}>
          <MessageSquare size={34} color="var(--terracotta)" style={{ margin: '0 auto' }} />
          <h3>Your flatmate conversations, all in one place</h3>
          <p>Sign in to read inquiries on your listings and reply to potential roommates directly.</p>
          <Link to="/auth" className="btn btn-primary">Sign in</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell container animate-rise">
      <div style={{ marginBottom: '1.5rem' }}>
        <span className="eyebrow">Direct Inbox</span>
        <h1 className="font-display" style={{ margin: '0.3rem 0 0', fontSize: '2.1rem' }}>
          Messages
        </h1>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 420, borderRadius: 18 }} />
      ) : threads.length === 0 ? (
        <div className="empty-state">
          <MessageSquare size={34} color="var(--terracotta)" style={{ margin: '0 auto' }} />
          <h3>No conversations yet</h3>
          <p>Open any listing and send an intro message to start chatting about a move-in or flat visit.</p>
          <Link to="/" className="btn btn-primary">Explore Listings</Link>
        </div>
      ) : (
        <div className="messages-layout">
          <div className="thread-list">
            {threads.map((thread) => (
              <button
                key={thread.id}
                type="button"
                className={`thread-item ${thread.id === activeId ? 'active' : ''}`}
                onClick={() => selectThread(thread)}
              >
                <span
                  className="avatar-circle"
                  style={{ width: 40, height: 40, backgroundColor: thread.other_user.avatar_color }}
                >
                  {initials(thread.other_user.name)}
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.94rem' }}>{thread.other_user.name}</strong>
                    {thread.unread_count > 0 && (
                      <span className="nav-badge">{thread.unread_count}</span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--terracotta-dark)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {thread.listing_locality}, {thread.listing_city} · {formatINR(thread.listing_rent)}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>
                    {thread.messages[thread.messages.length - 1]?.message}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {activeThread && (
            <section className="chat-panel">
              <div className="chat-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                  <img
                    src={activeThread.listing_photo}
                    alt={activeThread.listing_title}
                    style={{ width: 52, height: 40, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{activeThread.other_user.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {activeThread.listing_title}
                    </div>
                  </div>
                </div>
                <Link to={`/listings/${activeThread.listing_id}`} className="btn btn-outline btn-sm">
                  View Flat <ExternalLink size={13} />
                </Link>
              </div>

              <div className="chat-messages">
                {activeThread.messages.map((m) => (
                  <div key={m.id} className={`msg-bubble ${m.is_mine ? 'mine' : ''}`}>
                    <div>{m.message}</div>
                    <span className="msg-meta">
                      {m.is_mine ? 'You' : activeThread.other_user.name.split(' ')[0]} · {formatTimeAgo(m.created_at)}
                    </span>
                  </div>
                ))}
              </div>

              <form className="chat-composer" onSubmit={handleReply}>
                <input
                  type="text"
                  className="input"
                  style={{ background: 'var(--chalk)' }}
                  placeholder="Write a reply…"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" style={{ height: 'auto', paddingInline: '1.15rem' }} disabled={sending || !reply.trim()}>
                  <Send size={14} /> Send
                </button>
              </form>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
