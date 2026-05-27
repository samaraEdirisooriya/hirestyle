// components/AdminSidebar.js — Admin navigation sidebar
import { Link } from 'react-router-dom';

const navItems = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'members', icon: '👥', label: 'Members' },
  { id: 'styles', icon: '✂️', label: 'Saved Styles' },
  { id: 'usage', icon: '📈', label: 'Usage Stats' },
  { id: 'settings', icon: '⚙️', label: 'Settings' },
];

export default function AdminSidebar({ activeTab, setActiveTab }) {
  return (
    <aside className="admin-sidebar">
      <div className="sidebar-logo">
        <div className="landing-logo" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="logo-icon" style={{ width: 32, height: 32, fontSize: 15 }}>✂</div>
          <span className="logo-text" style={{ fontSize: 18 }}>HireStyle</span>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Admin Console</div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`sidebar-item ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
            id={`sidebar-${item.id}`}
          >
            <span className="sidebar-item-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <Link to="/designer" className="sidebar-item" style={{ display: 'flex', color: 'var(--gold)', border: '1px solid var(--border-glow)', borderRadius: 8, padding: '10px 14px' }}>
          <span className="sidebar-item-icon">▶</span>
          New Session
        </Link>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-muted)', fontSize: 13, marginTop: 12, padding: '0 4px' }}>
          ← Back to Home
        </Link>
      </div>
    </aside>
  );
}
