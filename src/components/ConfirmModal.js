// components/ConfirmModal.js — Designer + client final agreement screen
import { motion, AnimatePresence } from 'framer-motion';



function getFadeLabel(v) {
  return v < 0.25 ? 'Low Fade' : v < 0.5 ? 'Mid Fade' : v < 0.75 ? 'High Fade' : 'Skin Fade';
}
function getCurlLabel(v) {
  return v < 0.3 ? 'Straight' : v < 0.6 ? 'Wavy' : 'Curly';
}

export default function ConfirmModal({ settings, onConfirm, onClose, visible }) {
  if (!visible) return null;

  const stats = [
    { label: 'Fade Style', value: getFadeLabel(settings.fadeHeight) },
    { label: 'Top Length', value: `${settings.topLength.toFixed(1)}×` },
    { label: 'Side Length', value: `${Math.round(settings.sideLength * 100)}%` },
    { label: 'Volume', value: `${Math.round(settings.volume * 100)}%` },
    { label: 'Texture', value: getCurlLabel(settings.curliness) },
    { label: 'Hair Color', value: <span style={{ display:'inline-flex', alignItems:'center', gap:6 }}><span style={{ width:14, height:14, borderRadius:'50%', background: settings.hairColor, display:'inline-block', border:'1px solid rgba(255,255,255,0.2)' }} />Selected</span> },
  ];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-card"
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-icon">✂️</div>
            <h2 className="modal-title">Confirm This Look?</h2>
            <p className="modal-sub">
              Both the designer and client should review the style below. Once confirmed, this look will be saved as the agreed final style.
            </p>

            <div className="modal-style-preview">
              {stats.map((s) => (
                <div className="style-stat" key={s.label}>
                  <div className="style-stat-label">{s.label}</div>
                  <div className="style-stat-value">{s.value}</div>
                </div>
              ))}
            </div>

            <div className="modal-actions">
              <button
                className="btn-secondary"
                style={{ background: 'transparent', fontSize: '15px', fontWeight: 600 }}
                onClick={onClose}
                id="modal-cancel-btn"
              >
                ← Go Back
              </button>
              <button
                className="btn-primary"
                style={{ border: 'none', fontSize: '15px' }}
                onClick={onConfirm}
                id="modal-confirm-btn"
              >
                ✓ We Agree — Confirm
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
