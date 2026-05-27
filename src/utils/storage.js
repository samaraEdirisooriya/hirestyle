// utils/storage.js — LocalStorage CRUD (swap for Firebase by replacing these functions)

const KEYS = {
  STYLES: 'hirestyle_saved_styles',
  MEMBERS: 'hirestyle_members',
  SESSIONS: 'hirestyle_sessions',
};

// ─── Saved Styles ────────────────────────────────────────────────────────────

export const getSavedStyles = () => {
  try {
    return JSON.parse(localStorage.getItem(KEYS.STYLES)) || [];
  } catch {
    return [];
  }
};

export const saveStyle = (style) => {
  const styles = getSavedStyles();
  const newStyle = {
    id: Date.now().toString(),
    createdAt: new Date().toISOString(),
    ...style,
  };
  styles.unshift(newStyle);
  localStorage.setItem(KEYS.STYLES, JSON.stringify(styles));
  return newStyle;
};

export const deleteStyle = (id) => {
  const styles = getSavedStyles().filter((s) => s.id !== id);
  localStorage.setItem(KEYS.STYLES, JSON.stringify(styles));
};

// ─── Members ─────────────────────────────────────────────────────────────────

const DEFAULT_MEMBERS = [
  { id: '1', name: 'Alex Kim', role: 'Designer', email: 'alex@hirestyle.com', sessions: 42, joinedAt: '2024-01-10', status: 'active' },
  { id: '2', name: 'Jamie Lee', role: 'Designer', email: 'jamie@hirestyle.com', sessions: 38, joinedAt: '2024-02-14', status: 'active' },
  { id: '3', name: 'Chris Park', role: 'Client', email: 'chris@mail.com', sessions: 5, joinedAt: '2024-03-22', status: 'active' },
  { id: '4', name: 'Sam Yoon', role: 'Client', email: 'sam@mail.com', sessions: 3, joinedAt: '2024-04-01', status: 'inactive' },
  { id: '5', name: 'Taylor Chen', role: 'Designer', email: 'taylor@hirestyle.com', sessions: 61, joinedAt: '2023-12-05', status: 'active' },
  { id: '6', name: 'Morgan Davis', role: 'Client', email: 'morgan@mail.com', sessions: 8, joinedAt: '2024-05-18', status: 'active' },
];

export const getMembers = () => {
  try {
    const stored = JSON.parse(localStorage.getItem(KEYS.MEMBERS));
    return stored || DEFAULT_MEMBERS;
  } catch {
    return DEFAULT_MEMBERS;
  }
};

export const saveMember = (member) => {
  const members = getMembers();
  if (member.id) {
    const idx = members.findIndex((m) => m.id === member.id);
    if (idx >= 0) members[idx] = member;
  } else {
    members.unshift({ ...member, id: Date.now().toString(), joinedAt: new Date().toISOString().split('T')[0], sessions: 0, status: 'active' });
  }
  localStorage.setItem(KEYS.MEMBERS, JSON.stringify(members));
  return members;
};

export const deleteMember = (id) => {
  const members = getMembers().filter((m) => m.id !== id);
  localStorage.setItem(KEYS.MEMBERS, JSON.stringify(members));
  return members;
};

// ─── Sessions ─────────────────────────────────────────────────────────────────

export const logSession = (data) => {
  const sessions = getSessions();
  sessions.unshift({ id: Date.now().toString(), timestamp: new Date().toISOString(), ...data });
  if (sessions.length > 200) sessions.splice(200);
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
};

export const getSessions = () => {
  try {
    return JSON.parse(localStorage.getItem(KEYS.SESSIONS)) || generateDemoSessions();
  } catch {
    return generateDemoSessions();
  }
};

function generateDemoSessions() {
  const sessions = [];
  const now = Date.now();
  for (let i = 0; i < 60; i++) {
    const daysAgo = Math.floor(i / 3);
    sessions.push({
      id: `demo_${i}`,
      timestamp: new Date(now - daysAgo * 86400000).toISOString(),
      duration: Math.floor(Math.random() * 15 + 3),
      stylesSaved: Math.floor(Math.random() * 3),
      confirmed: Math.random() > 0.3,
    });
  }
  return sessions;
}
