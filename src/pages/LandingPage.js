// pages/LandingPage.js — Brand hero + feature showcase
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const features = [
  {
    icon: '🎯',
    title: '468-Point Face Tracking',
    desc: 'MediaPipe AI maps your face in real time — 60fps precision with any webcam.',
  },
  {
    icon: '🔄',
    title: '360° 3D Preview',
    desc: 'Drag to rotate around the head from any angle. See the fade from behind.',
  },
  {
    icon: '✂️',
    title: 'Fade & Taper Control',
    desc: 'Low fade to skin fade in one slider. See the blending live before cutting.',
  },
  {
    icon: '📏',
    title: 'Length & Volume',
    desc: 'Adjust top length, side length, and volume with instant 3D feedback.',
  },
  {
    icon: '🤝',
    title: 'Client Agreement',
    desc: 'Both designer and client confirm the final look on screen — no surprises.',
  },
  {
    icon: '📊',
    title: 'Admin Dashboard',
    desc: 'Member management, usage analytics, and saved style library with full data control.',
  },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] } },
};

export default function LandingPage() {
  return (
    <div className="landing">
      <div className="landing-bg" />

      {/* Nav */}
      <nav className="landing-nav">
        <div className="landing-logo">
          <div className="logo-icon">✂</div>
          <span className="logo-text">HireStyle</span>
        </div>
        <ul className="nav-links">
          <li><a href="#features">Features</a></li>
          <li><Link to="/admin">Admin</Link></li>
        </ul>
        <Link to="/designer" className="nav-cta" id="nav-start-btn">
          Start Session
        </Link>
      </nav>

      {/* Hero */}
      <motion.section
        className="landing-hero"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
      >
        <div className="hero-badge">
          <span>🤖</span> Powered by MediaPipe AI + Three.js
        </div>

        <h1 className="hero-title">
          Design Hair Styles<br />
          <span>in 3D, Live.</span>
        </h1>

        <p className="hero-sub">
          Real-time 3D hair visualization on a tracked face model.
          Adjust fades, lengths, and volumes — then confirm the look with your client before making a single cut.
        </p>

        <div className="hero-actions">
          <Link to="/designer" id="hero-start-btn">
            <button className="btn-primary">
              🚀  Start 3D Session
            </button>
          </Link>
          <Link to="/admin" id="hero-admin-btn">
            <button className="btn-secondary">
              Admin Dashboard
            </button>
          </Link>
        </div>

        {/* Stats row */}
        <motion.div
          style={{ display: 'flex', gap: 48, marginTop: 20 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          {[
            { val: '468', label: 'Face Points' },
            { val: '360°', label: 'Orbit View' },
            { val: '60fps', label: 'Real-time' },
          ].map((s) => (
            <div key={s.label} style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: 'var(--gold)' }}>{s.val}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </motion.div>
      </motion.section>

      {/* Feature grid */}
      <motion.section
        id="features"
        className="features-grid"
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-80px' }}
      >
        {features.map((f) => (
          <motion.div key={f.title} className="feature-card" variants={item}>
            <div className="feature-icon">{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </motion.div>
        ))}
      </motion.section>
    </div>
  );
}
