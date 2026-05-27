// pages/AdminPage.js — Production admin dashboard
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AdminSidebar from '../components/AdminSidebar';
import { SessionsChart, DurationChart, ConfirmPie } from '../components/UsageChart';
import { useApp } from '../context/AppContext';
import { saveMember, deleteMember, deleteStyle } from '../utils/storage';

// ─── Dashboard Tab ────────────────────────────────────────────
function DashboardTab({ sessions, members, styles }) {
  const confirmed = sessions.filter(s => s.confirmed).length;
  const avgDuration = sessions.length
    ? (sessions.reduce((a, s) => a + (s.duration || 0), 0) / sessions.length).toFixed(1)
    : 0;

  const kpis = [
    { label: 'Total Sessions', value: sessions.length, delta: '+12% this week', color: 'var(--gold)' },
    { label: 'Active Members', value: members.filter(m => m.status === 'active').length, delta: '+2 this month', color: 'var(--info)' },
    { label: 'Saved Styles', value: styles.length, delta: `${confirmed} confirmed`, color: 'var(--success)' },
    { label: 'Avg Duration', value: `${avgDuration}m`, delta: 'Per session', color: 'var(--gold-light)' },
  ];

  return (
    <div>
      <div className="kpi-grid">
        {kpis.map((k) => (
          <div className="kpi-card" key={k.label}>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value" style={{ color: k.color }}>{k.value}</div>
            <div className="kpi-delta">{k.delta}</div>
          </div>
        ))}
      </div>
      <div className="chart-grid">
        <SessionsChart sessions={sessions} />
        <ConfirmPie sessions={sessions} />
        <DurationChart sessions={sessions} />
      </div>
    </div>
  );
}

// ─── Members Tab ──────────────────────────────────────────────
function MembersTab({ members, onUpdate }) {
  const [search, setSearch] = useState('');
  const [editMember, setEditMember] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'Client' });

  const filtered = members.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.email.toLowerCase().includes(search.toLowerCase())
  );

  const openEdit = (m) => {
    setForm({ ...m });
    setEditMember(m.id);
    setShowForm(true);
  };

  const openAdd = () => {
    setForm({ name: '', email: '', role: 'Client' });
    setEditMember(null);
    setShowForm(true);
  };

  const handleSave = () => {
    const updated = saveMember(editMember ? { ...form, id: editMember } : form);
    onUpdate(updated);
    setShowForm(false);
  };

  const handleDelete = (id) => {
    if (window.confirm('Delete this member?')) {
      const updated = deleteMember(id);
      onUpdate(updated);
    }
  };

  return (
    <div>
      <div className="table-card">
        <div className="table-header">
          <span style={{ fontWeight: 600, fontSize: 16 }}>Members ({members.length})</span>
          <div style={{ display: 'flex', gap: 12 }}>
            <input
              className="search-input"
              placeholder="Search members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              id="member-search-input"
            />
            <button className="btn-primary" style={{ padding: '8px 20px', fontSize: 14, border: 'none' }} onClick={openAdd} id="btn-add-member">
              + Add Member
            </button>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Sessions</th>
                <th>Joined</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td style={{ fontWeight: 600 }}>{m.name}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{m.email}</td>
                  <td>
                    <span className={`badge badge-${m.role.toLowerCase()}`}>{m.role}</span>
                  </td>
                  <td style={{ color: 'var(--gold)' }}>{m.sessions}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{m.joinedAt}</td>
                  <td>
                    <span className={`badge badge-${m.status}`}>{m.status}</span>
                  </td>
                  <td>
                    <button className="table-action-btn" onClick={() => openEdit(m)}>Edit</button>
                    <button className="table-action-btn danger" onClick={() => handleDelete(m.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No members found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowForm(false)}>
            <motion.div
              className="modal-card"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{ textAlign: 'left' }}
            >
              <h2 className="modal-title" style={{ fontSize: 22, marginBottom: 24 }}>
                {editMember ? 'Edit Member' : 'Add Member'}
              </h2>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" id="form-member-name" />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" id="form-member-email" />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} id="form-member-role">
                  <option>Designer</option>
                  <option>Client</option>
                </select>
              </div>
              {editMember && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              )}
              <div className="modal-actions" style={{ marginTop: 24 }}>
                <button className="btn-secondary" style={{ flex: 1, background: 'transparent', fontSize: 14 }} onClick={() => setShowForm(false)}>Cancel</button>
                <button className="btn-primary" style={{ flex: 1, border: 'none', fontSize: 14 }} onClick={handleSave} id="form-save-member">Save Member</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Styles Tab ───────────────────────────────────────────────
function StylesTab({ styles, onDelete }) {
  const [search, setSearch] = useState('');
  const filtered = styles.filter(s => (s.name || '').toLowerCase().includes(search.toLowerCase()));

  const HAIR_PREVIEW_COLORS = {
    '#111111': '⚫', '#3d2314': '🟤', '#6b3a2a': '🟤', '#8b3a2a': '🔴',
    '#c67c3a': '🟠', '#d4a56a': '🟡', '#e8dfd0': '⬜', '#a0a0b0': '⬜',
    '#8b2020': '🔴', '#5a5a6a': '⚫',
  };

  return (
    <div>
      <div className="table-header" style={{ background: 'var(--surface-1)', borderRadius: 14, padding: '16px 20px', marginBottom: 16, border: '1px solid var(--border)' }}>
        <span style={{ fontWeight: 600, fontSize: 16 }}>Saved Styles ({styles.length})</span>
        <input
          className="search-input"
          placeholder="Search styles..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          id="styles-search-input"
        />
      </div>
      {filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: 64, color: 'var(--text-muted)' }}>
          No saved styles yet. Start a design session to save styles.
        </div>
      )}
      <div className="styles-grid">
        {filtered.map((s) => (
          <div key={s.id} className="style-card">
            <div className="style-card-preview" style={{ background: `linear-gradient(135deg, #0f0f22, ${s.hairColor || '#3d2314'}22)` }}>
              <span style={{ fontSize: 52 }}>{HAIR_PREVIEW_COLORS[s.hairColor] || '✂️'}</span>
            </div>
            <div className="style-card-body">
              <div className="style-card-name">{s.name || 'Untitled Style'}</div>
              <div className="style-card-date">{new Date(s.createdAt).toLocaleDateString()}</div>
              <div className="style-card-stats">
                <span className="style-stat-pill">Fade {Math.round(s.fadeHeight * 100)}%</span>
                <span className="style-stat-pill">Vol {Math.round(s.volume * 100)}%</span>
                {s.confirmed && <span className="style-stat-pill" style={{ color: 'var(--success)' }}>✓ Confirmed</span>}
              </div>
              <button
                className="table-action-btn danger"
                style={{ marginTop: 12, width: '100%' }}
                onClick={() => { deleteStyle(s.id); onDelete(s.id); }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Usage Stats Tab ──────────────────────────────────────────
function UsageTab({ sessions }) {
  const totalMinutes = sessions.reduce((a, s) => a + (s.duration || 0), 0);
  const confirmedCount = sessions.filter(s => s.confirmed).length;
  const avgStyles = sessions.length
    ? (sessions.reduce((a, s) => a + (s.stylesSaved || 0), 0) / sessions.length).toFixed(1)
    : 0;

  return (
    <div>
      <div className="kpi-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Session Time', value: `${totalMinutes}m`, color: 'var(--gold)' },
          { label: 'Styles Per Session', value: avgStyles, color: 'var(--info)' },
          { label: 'Confirmed Styles', value: confirmedCount, color: 'var(--success)' },
          { label: 'Confirm Rate', value: `${sessions.length ? Math.round(confirmedCount / sessions.length * 100) : 0}%`, color: 'var(--gold-light)' },
        ].map(k => (
          <div className="kpi-card" key={k.label}>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value" style={{ color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>
      <div className="chart-grid">
        <SessionsChart sessions={sessions} />
        <DurationChart sessions={sessions} />
        <ConfirmPie sessions={sessions} />
      </div>
    </div>
  );
}

// ─── AI Settings ──────────────────────────────────────────────
function AISettingsCard() {
  const load = () => { try { return JSON.parse(localStorage.getItem('hirestyle_ai_config') || '{}'); } catch { return {}; } };
  const [cfg, setCfg] = useState(load);
  const [saved, setSaved] = useState(false);
  const upd = (k, v) => setCfg(c => ({ ...c, [k]: v }));

  const save = () => {
    localStorage.setItem('hirestyle_ai_config', JSON.stringify(cfg));
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  };

  const SERVICES = [
    { id: 'gemini',      label: '✨ Google Gemini (Flash Image)', url: 'https://aistudio.google.com/', hint: 'Exquisite photorealism. Requires Google AI Studio key.' },
    { id: 'cloudflare',  label: '☁️ Cloudflare Workers (Free)', url: 'https://dash.cloudflare.com/', hint: '10,000 neurons/day free. Needs your Worker URL.' },
    { id: 'huggingface', label: '🤗 HuggingFace (Free)', url: 'https://huggingface.co/settings/tokens', hint: 'Free — 1000 req/month. ~20–60s/image.' },
    { id: 'segmind',     label: '⚡ Segmind (100 free/month)', url: 'https://cloud.segmind.com', hint: 'Free tier available. ~5–10s/image.' },
    { id: 'replicate',   label: '🚀 Replicate (~$0.01/img)', url: 'https://replicate.com/account/api-tokens', hint: 'Paid but cheapest. Best quality.' },
  ];
  const activeId = cfg.service || 'gemini';

  return (
    <div className="table-card" style={{ padding: 28, marginTop: 16 }}>
      <h3 style={{ fontWeight: 600, marginBottom: 6 }}>✨ AI Hair Generation</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20, lineHeight: 1.65 }}>
        Choose an AI service to generate photorealistic hair previews. All have free options.
      </p>

      <div className="form-group">
        <label className="form-label">Select Service</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {SERVICES.map(s => (
            <div key={s.id} onClick={() => upd('service', s.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
                borderRadius: 10, cursor: 'pointer', transition: 'all 0.2s',
                border: `1px solid ${activeId === s.id ? 'var(--border-glow)' : 'var(--border)'}`,
                background: activeId === s.id ? 'var(--gold-dim)' : 'var(--surface-2)',
              }}>
              <div style={{
                width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                border: `2px solid ${activeId === s.id ? 'var(--gold)' : 'var(--border)'}`,
                background: activeId === s.id ? 'var(--gold)' : 'none',
              }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{s.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.hint}</div>
              </div>
              <a href={s.url} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()}
                style={{ fontSize: 11, color: 'var(--gold)', textDecoration: 'underline' }}>
                Get key →
              </a>
            </div>
          ))}
        </div>
      </div>

      <div className="form-group" style={{ marginTop: 16 }}>
        <label className="form-label">
           {activeId === 'cloudflare' ? 'Worker URL' : 'API Key'}
        </label>
        {activeId === 'gemini' && (
          <input className="form-input" type="password" id="settings-gemini-key"
            placeholder="AIzaSy..."
            value={cfg.geminiKey || ''} onChange={e => upd('geminiKey', e.target.value)} />
        )}
        {activeId === 'cloudflare' && (
          <input className="form-input" type="text" id="settings-cloudflare-url"
            placeholder="https://hairstyle-worker.<your-username>.workers.dev"
            value={cfg.cloudflareUrl || ''} onChange={e => upd('cloudflareUrl', e.target.value)} />
        )}
        {activeId === 'huggingface' && (
          <input className="form-input" type="password" id="settings-hf-token"
            placeholder="hf_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            value={cfg.hfToken || ''} onChange={e => upd('hfToken', e.target.value)} />
        )}
        {activeId === 'replicate' && (
          <input className="form-input" type="password" id="settings-replicate-key"
            placeholder="r8_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            value={cfg.replicateKey || ''} onChange={e => upd('replicateKey', e.target.value)} />
        )}
        {activeId === 'segmind' && (
          <input className="form-input" type="password" id="settings-segmind-key"
            placeholder="SG-xxxxxxxxxxxxxxxxxxxx"
            value={cfg.segmindKey || ''} onChange={e => upd('segmindKey', e.target.value)} />
        )}
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
          Stored locally in your browser only. Never sent anywhere except the chosen AI service.
        </p>
      </div>

      <button className="btn-primary" style={{ border: 'none', padding: '12px 28px', fontSize: 15 }}
        onClick={save} id="btn-save-ai-config">
        {saved ? '✓ Saved!' : '💾 Save AI Config'}
      </button>
    </div>
  );
}

// ─── Settings Tab ─────────────────────────────────────────────
function SettingsTab() {
  const [studioName, setStudioName] = useState(() => localStorage.getItem('hs_studio_name') || 'My Salon');
  const [saved, setSaved] = useState(false);

  const save = () => {
    localStorage.setItem('hs_studio_name', studioName);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div style={{ maxWidth: 520 }}>
      <div className="table-card" style={{ padding: 28 }}>
        <h3 style={{ fontWeight: 600, marginBottom: 24 }}>App Settings</h3>
        <div className="form-group">
          <label className="form-label">Studio / Salon Name</label>
          <input className="form-input" value={studioName} onChange={(e) => setStudioName(e.target.value)} id="settings-studio-name" />
        </div>
        <button
          className="btn-primary"
          style={{ border: 'none', padding: '12px 28px', fontSize: 15, marginTop: 8 }}
          onClick={save} id="btn-save-settings"
        >
          {saved ? '✓ Saved!' : 'Save Settings'}
        </button>
      </div>

      <AISettingsCard />

      <div className="table-card" style={{ padding: 28, marginTop: 16 }}>
        <h3 style={{ fontWeight: 600, marginBottom: 16 }}>Data Management</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>
          All data is stored locally in your browser. Use these controls to reset or export.
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            className="btn-secondary"
            style={{ fontSize: 14 }}
            onClick={() => {
              const data = {
                styles: JSON.parse(localStorage.getItem('hirestyle_saved_styles') || '[]'),
                members: JSON.parse(localStorage.getItem('hirestyle_members') || '[]'),
                sessions: JSON.parse(localStorage.getItem('hirestyle_sessions') || '[]'),
              };
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'hirestyle-export.json';
              a.click();
            }}
            id="btn-export-data"
          >
            📥 Export Data
          </button>
          <button
            className="table-action-btn danger"
            style={{ fontSize: 14, padding: '10px 16px' }}
            onClick={() => {
              if (window.confirm('Clear all data? This cannot be undone.')) {
                localStorage.removeItem('hirestyle_saved_styles');
                localStorage.removeItem('hirestyle_members');
                localStorage.removeItem('hirestyle_sessions');
                window.location.reload();
              }
            }}
            id="btn-clear-data"
          >
            🗑 Clear All Data
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Admin Page ──────────────────────────────────────────
export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { state, dispatch } = useApp();

  const handleMembersUpdate = (updated) => dispatch({ type: 'SET_MEMBERS', payload: updated });
  const handleStyleDelete = (id) => dispatch({ type: 'DELETE_STYLE', payload: id });

  const tabTitles = {
    dashboard: { title: 'Dashboard', subtitle: 'Overview of sessions, members, and performance' },
    members: { title: 'Members', subtitle: 'Manage designers and clients' },
    styles: { title: 'Saved Styles', subtitle: 'Browse and manage confirmed looks' },
    usage: { title: 'Usage Statistics', subtitle: 'Detailed analytics and session data' },
    settings: { title: 'Settings', subtitle: 'App configuration and data management' },
  };
  const { title, subtitle } = tabTitles[activeTab] || {};

  return (
    <div className="admin-layout">
      <AdminSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="admin-main">
        <div className="admin-header">
          <div>
            <div className="admin-title">{title}</div>
            <div className="admin-subtitle">{subtitle}</div>
          </div>
        </div>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {activeTab === 'dashboard' && (
            <DashboardTab sessions={state.sessions} members={state.members} styles={state.savedStyles} />
          )}
          {activeTab === 'members' && (
            <MembersTab members={state.members} onUpdate={handleMembersUpdate} />
          )}
          {activeTab === 'styles' && (
            <StylesTab styles={state.savedStyles} onDelete={handleStyleDelete} />
          )}
          {activeTab === 'usage' && (
            <UsageTab sessions={state.sessions} />
          )}
          {activeTab === 'settings' && <SettingsTab />}
        </motion.div>
      </main>
    </div>
  );
}
