'use client';

import { useState, useEffect, useRef } from 'react';

const COLORS = [
  { name: 'Parchment', bg: '#f5efe0', accent: '#8b6914' },
  { name: 'Sage', bg: '#e8ede4', accent: '#3d6b4f' },
  { name: 'Blush', bg: '#f0e4e4', accent: '#8b3a3a' },
  { name: 'Slate', bg: '#e2e7ed', accent: '#2d4a6b' },
  { name: 'Lavender', bg: '#ece8f0', accent: '#5a3d7a' },
  { name: 'Dusk', bg: '#1a1a2e', accent: '#c8a97e', dark: true },
];

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function PasswordModal({ onConfirm, onClose, mode }) {
  const [val, setVal] = useState('');
  const ref = useRef();
  useEffect(() => ref.current?.focus(), []);
  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <p style={styles.modalTitle}>{mode === 'set' ? '🔐 Set a password' : '🔓 Enter password'}</p>
        <input
          ref={ref}
          type="password"
          placeholder={mode === 'set' ? 'Choose password…' : 'Password…'}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && val && onConfirm(val)}
          style={styles.modalInput}
        />
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
          <button style={styles.btnGhost} onClick={onClose}>Cancel</button>
          <button style={styles.btnPrimary} onClick={() => val && onConfirm(val)}>
            {mode === 'set' ? 'Lock it' : 'Unlock'}
          </button>
        </div>
      </div>
    </div>
  );
}

function NoteCard({ note, onDelete, onUnlock, onToggleDone }) {
  const [revealed, setRevealed] = useState(false);
  const [askUnlock, setAskUnlock] = useState(false);
  const color = COLORS.find((c) => c.name === note.color) || COLORS[0];
  const isDark = color.dark;
  const textColor = isDark ? '#e8dcc8' : '#1a1410';
  const subColor = isDark ? '#9a8a72' : '#7a6a58';
  const now = Date.now();
  const reminderPast = note.reminder && new Date(note.reminder).getTime() < now;
  const reminderSoon =
    note.reminder &&
    !reminderPast &&
    new Date(note.reminder).getTime() - now < 3600000;

  return (
    <>
      {askUnlock && (
        <PasswordModal
          mode="unlock"
          onClose={() => setAskUnlock(false)}
          onConfirm={(pwd) => {
            if (pwd === note.password) {
              setRevealed(true);
              setAskUnlock(false);
            } else {
              alert('Wrong password ✗');
            }
          }}
        />
      )}
      <div
        style={{
          ...styles.card,
          background: color.bg,
          borderLeft: `3px solid ${color.accent}`,
          opacity: note.done ? 0.6 : 1,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            {note.locked && !revealed ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 20 }}>🔒</span>
                <span style={{ ...styles.noteText, color: subColor, fontStyle: 'italic' }}>
                  Locked note
                </span>
                <button
                  style={{ ...styles.chipBtn, background: color.accent, color: isDark ? '#1a1410' : '#fff' }}
                  onClick={() => setAskUnlock(true)}
                >
                  Reveal
                </button>
              </div>
            ) : (
              <p
                style={{
                  ...styles.noteText,
                  color: textColor,
                  textDecoration: note.done ? 'line-through' : 'none',
                }}
              >
                {note.text}
              </p>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10, alignItems: 'center' }}>
              <span style={{ ...styles.chip, color: subColor, fontFamily: 'DM Mono, monospace', fontSize: 11 }}>
                {timeAgo(note.id)}
              </span>
              {note.reminder && (
                <span
                  style={{
                    ...styles.chip,
                    background: reminderPast ? '#fee2e2' : reminderSoon ? '#fef3c7' : '#dcfce7',
                    color: reminderPast ? '#991b1b' : reminderSoon ? '#92400e' : '#166534',
                  }}
                >
                  {reminderPast ? '⏰ ' : '🔔 '}
                  {new Date(note.reminder).toLocaleString([], {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, marginLeft: 10, flexShrink: 0 }}>
            <button
              title={note.done ? 'Mark undone' : 'Mark done'}
              style={styles.iconBtn}
              onClick={() => onToggleDone(note.id)}
            >
              {note.done ? '↩' : '✓'}
            </button>
            <button title="Delete" style={{ ...styles.iconBtn, color: '#e05c5c' }} onClick={() => onDelete(note.id)}>
              ✕
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Home() {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState('');
  const [reminder, setReminder] = useState('');
  const [lockNote, setLockNote] = useState(false);
  const [colorName, setColorName] = useState('Parchment');
  const [filter, setFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [askPassword, setAskPassword] = useState(false);
  const [notifGranted, setNotifGranted] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = JSON.parse(localStorage.getItem('smartnotes_v2') || '[]');
    setNotes(saved);
    if ('Notification' in window && Notification.permission === 'granted') setNotifGranted(true);
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  useEffect(() => {
    if (mounted) localStorage.setItem('smartnotes_v2', JSON.stringify(notes));
  }, [notes, mounted]);

  // Reminder polling
  useEffect(() => {
    const interval = setInterval(() => {
      setNotes((prev) =>
        prev.map((note) => {
          if (note.reminder && !note.notified && !note.done) {
            const due = new Date(note.reminder).getTime();
            if (Date.now() >= due) {
              if (notifGranted && !note.locked) {
                new Notification('📝 Smart Notes Reminder', { body: note.text, icon: '/icon-192.png' });
              }
              return { ...note, notified: true };
            }
          }
          return note;
        })
      );
    }, 10000);
    return () => clearInterval(interval);
  }, [notifGranted]);

  const requestNotif = async () => {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      setNotifGranted(perm === 'granted');
    }
  };

  const handleAdd = (password) => {
    if (!text.trim()) return;
    const newNote = {
      id: Date.now(),
      text: text.trim(),
      reminder,
      locked: lockNote,
      password: lockNote ? password : null,
      color: colorName,
      notified: false,
      done: false,
    };
    setNotes((prev) => [newNote, ...prev]);
    setText('');
    setReminder('');
    setLockNote(false);
    setColorName('Parchment');
    setShowForm(false);
  };

  const deleteNote = (id) => setNotes((prev) => prev.filter((n) => n.id !== id));
  const toggleDone = (id) => setNotes((prev) => prev.map((n) => n.id === id ? { ...n, done: !n.done } : n));

  const filtered = notes.filter((n) => {
    if (filter === 'locked') return n.locked;
    if (filter === 'reminders') return !!n.reminder;
    if (filter === 'done') return n.done;
    return true;
  });

  if (!mounted) return null;

  return (
    <>
      <style>{globalStyles}</style>
      <div style={styles.page}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.headerInner}>
            <div>
              <h1 style={styles.logo}>Notes</h1>
              <p style={styles.tagline}>{notes.length} {notes.length === 1 ? 'note' : 'notes'} · quiet & yours</p>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {!notifGranted && (
                <button style={styles.notifBtn} onClick={requestNotif} title="Enable reminders">
                  🔔
                </button>
              )}
              <button style={styles.addBtn} onClick={() => setShowForm(!showForm)}>
                {showForm ? '✕' : '+ New'}
              </button>
            </div>
          </div>
        </header>

        {/* Compose Form */}
        {showForm && (
          <div style={styles.formCard}>
            <textarea
              placeholder="What's on your mind…"
              value={text}
              onChange={(e) => setText(e.target.value)}
              style={styles.textarea}
              autoFocus
              rows={4}
            />

            {/* Color picker */}
            <div style={styles.colorRow}>
              {COLORS.map((c) => (
                <button
                  key={c.name}
                  title={c.name}
                  onClick={() => setColorName(c.name)}
                  style={{
                    ...styles.colorDot,
                    background: c.bg,
                    border: colorName === c.name ? `2px solid ${c.accent}` : '2px solid transparent',
                    boxShadow: colorName === c.name ? `0 0 0 1px ${c.accent}` : 'none',
                  }}
                />
              ))}
            </div>

            <div style={styles.formRow}>
              <div style={styles.formField}>
                <label style={styles.label}>⏰ Reminder</label>
                <input
                  type="datetime-local"
                  value={reminder}
                  onChange={(e) => setReminder(e.target.value)}
                  style={styles.input}
                />
              </div>
              <div style={styles.formField}>
                <label style={styles.label}>🔒 Lock note</label>
                <div
                  style={{ ...styles.toggle, background: lockNote ? '#c8a97e' : '#3a3a4a' }}
                  onClick={() => setLockNote(!lockNote)}
                >
                  <div style={{ ...styles.toggleThumb, transform: lockNote ? 'translateX(22px)' : 'translateX(2px)' }} />
                </div>
              </div>
            </div>

            <button
              style={{ ...styles.btnPrimary, width: '100%', marginTop: 8 }}
              onClick={() => {
                if (!text.trim()) return;
                if (lockNote) setAskPassword(true);
                else handleAdd(null);
              }}
            >
              Save Note
            </button>
          </div>
        )}

        {/* Filter tabs */}
        <div style={styles.filters}>
          {[
            { key: 'all', label: 'All' },
            { key: 'reminders', label: '⏰ Reminders' },
            { key: 'locked', label: '🔒 Locked' },
            { key: 'done', label: '✓ Done' },
          ].map((f) => (
            <button
              key={f.key}
              style={{ ...styles.filterBtn, ...(filter === f.key ? styles.filterBtnActive : {}) }}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Notes grid */}
        <main style={styles.grid}>
          {filtered.length === 0 && (
            <div style={styles.empty}>
              <span style={{ fontSize: 48, display: 'block', marginBottom: 12 }}>✦</span>
              <p style={{ margin: 0 }}>No notes here yet.</p>
            </div>
          )}
          {filtered.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onDelete={deleteNote}
              onToggleDone={toggleDone}
            />
          ))}
        </main>

        {/* Password modal for new locked note */}
        {askPassword && (
          <PasswordModal
            mode="set"
            onClose={() => setAskPassword(false)}
            onConfirm={(pwd) => {
              setAskPassword(false);
              handleAdd(pwd);
            }}
          />
        )}
      </div>
    </>
  );
}

/* ─── Styles ────────────────────────────────────────────────────── */

const globalStyles = `
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; }
  body {
    background: #0f0f13;
    color: #e8dcc8;
    font-family: 'Cormorant Garamond', Georgia, serif;
    -webkit-font-smoothing: antialiased;
  }
  textarea, input, button { font-family: inherit; }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: #3a3a4a; border-radius: 2px; }
  input[type="datetime-local"]::-webkit-calendar-picker-indicator { filter: invert(0.7); cursor: pointer; }

  @keyframes fadeSlideIn {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .note-enter { animation: fadeSlideIn 0.3s ease forwards; }
`;

const styles = {
  page: {
    minHeight: '100vh',
    maxWidth: 680,
    margin: '0 auto',
    padding: '0 16px 80px',
  },
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 10,
    background: 'rgba(15,15,19,0.92)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid #2a2a38',
    marginBottom: 24,
    padding: '20px 0 16px',
  },
  headerInner: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  logo: {
    fontFamily: 'Cormorant Garamond, serif',
    fontWeight: 300,
    fontSize: 42,
    letterSpacing: '-0.02em',
    color: '#c8a97e',
    lineHeight: 1,
  },
  tagline: {
    fontFamily: 'DM Mono, monospace',
    fontSize: 11,
    color: '#5a5a72',
    marginTop: 4,
    letterSpacing: '0.05em',
  },
  addBtn: {
    background: '#c8a97e',
    color: '#0f0f13',
    border: 'none',
    borderRadius: 24,
    padding: '10px 20px',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    letterSpacing: '0.02em',
    transition: 'opacity 0.15s',
    fontFamily: 'DM Mono, monospace',
  },
  notifBtn: {
    background: '#2a2a38',
    border: 'none',
    borderRadius: 24,
    padding: '10px 14px',
    fontSize: 16,
    cursor: 'pointer',
  },
  formCard: {
    background: '#1a1a26',
    border: '1px solid #2e2e42',
    borderRadius: 16,
    padding: '20px',
    marginBottom: 24,
    animation: 'fadeSlideIn 0.25s ease',
  },
  textarea: {
    width: '100%',
    background: 'transparent',
    border: 'none',
    outline: 'none',
    color: '#e8dcc8',
    fontSize: 20,
    fontWeight: 300,
    lineHeight: 1.7,
    resize: 'none',
    letterSpacing: '0.01em',
  },
  colorRow: {
    display: 'flex',
    gap: 10,
    margin: '14px 0',
    flexWrap: 'wrap',
  },
  colorDot: {
    width: 26,
    height: 26,
    borderRadius: '50%',
    cursor: 'pointer',
    transition: 'transform 0.15s',
  },
  formRow: {
    display: 'flex',
    gap: 16,
    flexWrap: 'wrap',
    marginTop: 12,
  },
  formField: {
    flex: 1,
    minWidth: 140,
  },
  label: {
    display: 'block',
    fontFamily: 'DM Mono, monospace',
    fontSize: 11,
    color: '#5a5a72',
    marginBottom: 6,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  },
  input: {
    width: '100%',
    background: '#0f0f13',
    border: '1px solid #2e2e42',
    borderRadius: 8,
    padding: '9px 12px',
    color: '#e8dcc8',
    fontSize: 14,
    outline: 'none',
    fontFamily: 'DM Mono, monospace',
  },
  toggle: {
    width: 48,
    height: 26,
    borderRadius: 13,
    cursor: 'pointer',
    position: 'relative',
    transition: 'background 0.2s',
    marginTop: 2,
  },
  toggleThumb: {
    position: 'absolute',
    top: 2,
    width: 22,
    height: 22,
    borderRadius: '50%',
    background: '#fff',
    transition: 'transform 0.2s',
  },
  filters: {
    display: 'flex',
    gap: 8,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  filterBtn: {
    background: 'transparent',
    border: '1px solid #2e2e42',
    borderRadius: 20,
    padding: '6px 14px',
    color: '#5a5a72',
    fontSize: 13,
    cursor: 'pointer',
    fontFamily: 'DM Mono, monospace',
    letterSpacing: '0.02em',
    transition: 'all 0.15s',
  },
  filterBtnActive: {
    background: '#c8a97e22',
    borderColor: '#c8a97e',
    color: '#c8a97e',
  },
  grid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  card: {
    borderRadius: 12,
    padding: '16px 18px',
    transition: 'opacity 0.2s',
    animation: 'fadeSlideIn 0.3s ease',
  },
  noteText: {
    fontSize: 18,
    fontWeight: 400,
    lineHeight: 1.6,
    letterSpacing: '0.01em',
    wordBreak: 'break-word',
  },
  chip: {
    padding: '2px 8px',
    borderRadius: 20,
    fontSize: 12,
    fontFamily: 'DM Mono, monospace',
    background: 'rgba(0,0,0,0.08)',
  },
  chipBtn: {
    border: 'none',
    borderRadius: 20,
    padding: '3px 10px',
    fontSize: 12,
    cursor: 'pointer',
    fontFamily: 'DM Mono, monospace',
    fontWeight: 600,
  },
  iconBtn: {
    background: 'rgba(0,0,0,0.12)',
    border: 'none',
    borderRadius: 8,
    width: 32,
    height: 32,
    cursor: 'pointer',
    fontSize: 14,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#5a5a72',
    transition: 'background 0.15s',
    flexShrink: 0,
  },
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    padding: 20,
  },
  modal: {
    background: '#1a1a26',
    border: '1px solid #2e2e42',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 360,
    animation: 'fadeSlideIn 0.2s ease',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 500,
    marginBottom: 16,
    color: '#e8dcc8',
  },
  modalInput: {
    width: '100%',
    background: '#0f0f13',
    border: '1px solid #2e2e42',
    borderRadius: 8,
    padding: '11px 14px',
    color: '#e8dcc8',
    fontSize: 16,
    outline: 'none',
    letterSpacing: '0.05em',
  },
  btnPrimary: {
    background: '#c8a97e',
    color: '#0f0f13',
    border: 'none',
    borderRadius: 10,
    padding: '12px 24px',
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    letterSpacing: '0.02em',
    fontFamily: 'DM Mono, monospace',
  },
  btnGhost: {
    background: 'transparent',
    color: '#5a5a72',
    border: '1px solid #2e2e42',
    borderRadius: 10,
    padding: '12px 20px',
    fontSize: 15,
    cursor: 'pointer',
    fontFamily: 'DM Mono, monospace',
  },
  empty: {
    textAlign: 'center',
    color: '#3a3a4a',
    padding: '60px 0',
    fontSize: 18,
    fontStyle: 'italic',
    fontWeight: 300,
  },
};
