import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HAIR_STYLES, CATEGORIES, HAIR_COLORS } from '../data/hairStyles';
import { generatePreview, buildPrompt, getAIConfig } from '../utils/ai';
import { saveStyle, logSession } from '../utils/storage';
import { useApp } from '../context/AppContext';
import ConfirmModal from '../components/ConfirmModal';

const sessionStart = Date.now();

const DEFAULT = {
  fadeHeight: 0.45,
  topLength: 1.2,
  sideLength: 0.4,
  volume: 0.5,
  curliness: 0.1,
  hairColor: '#1a0e08',
  hairColorName: 'Dark Brown',
};

// ══════════════════════════════════════════════════════════════════
// STEP 1 — Photo Upload
// ══════════════════════════════════════════════════════════════════
function StepUpload({ onPhotoReady }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const processFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => onPhotoReady(e.target.result);
    reader.readAsDataURL(file);
  };

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 32, padding: 40,
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>📸</div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, marginBottom: 8 }}>
          Upload Your Photo
        </h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 15, maxWidth: 420, lineHeight: 1.7 }}>
          Upload a clear front-facing portrait. Hair styles will be previewed seamlessly on your face using 3D depth AI.
        </p>
      </div>

      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); processFile(e.dataTransfer.files[0]); }}
        onClick={() => inputRef.current.click()}
        style={{
          width: '100%', maxWidth: 480, height: 240,
          border: `2px dashed ${dragging ? 'var(--gold)' : 'var(--border)'}`,
          borderRadius: 'var(--radius-xl)',
          background: dragging ? 'var(--gold-dim)' : 'var(--surface-1)',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 12, cursor: 'pointer',
          transition: 'all 0.2s',
        }}
      >
        <div style={{ fontSize: 40 }}>⬆️</div>
        <div style={{ fontWeight: 600, fontSize: 16 }}>
          {dragging ? 'Drop it here!' : 'Drag & Drop or Click'}
        </div>
        <input
          ref={inputRef} type="file" accept="image/*"
          style={{ display: 'none' }}
          onChange={e => processFile(e.target.files[0])}
          id="photo-file-input"
        />
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// Reusable Slider
// ══════════════════════════════════════════════════════════════════
function SliderControl({ label, left, right, min, max, step, value, onChange, fmt }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>{label}</span>
        <span style={{
          fontSize: 11, fontWeight: 700, color: 'var(--gold)',
          background: 'var(--gold-dim)', padding: '2px 8px', borderRadius: 100,
        }}>{fmt(value)}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="custom-slider"
        style={{ background: `linear-gradient(to right,var(--gold) 0%,var(--gold) ${pct}%,var(--surface-3) ${pct}%,var(--surface-3) 100%)` }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{left}</span>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{right}</span>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// STEP 2 — Try-On Dashboard (Image Pack Grid + Styling)
// ══════════════════════════════════════════════════════════════════
function VirtualTryOn({ photo }) {
  const { dispatch } = useApp();
  const [activeCategory, setActiveCategory] = useState('Men');
  const [activeStyle, setActiveStyle] = useState(HAIR_STYLES[0]);
  const [settings, setSettings] = useState({ ...DEFAULT, hairColor: HAIR_STYLES[0].defaultColor });
  
  const [aiResults, setAiResults] = useState({ front: null, left: null, right: null, back: null });
  const [generating, setGenerating] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [toast, setToast] = useState(null);
  
  const aiConfig = getAIConfig();
  const upd = key => val => setSettings(s => ({ ...s, [key]: val }));
  const showToast = msg => { setToast(msg); setTimeout(() => setToast(null), 3500); };

  // Update settings when user clicks a new style thumbnail
  const handleStyleSelect = (s) => {
      setActiveStyle(s);
      setSettings(prev => ({ ...prev, hairColor: s.defaultColor }));
  };

  const generateImagePack = async () => {
    setGenerating(true);
    // Clear old results
    // We intentionally nullify out so the UI shows loading skeleton for the full pack
    setAiResults({ front: null, left: null, right: null, back: null });
    
    try {
      const config = aiConfig;
      
      showToast('Generating AI Image Pack...');
      
      // Fire 4 parallel requests for the Image Pack
      const [front, left, right, back] = await Promise.allSettled([
        generatePreview({ imageBase64: photo, style: activeStyle, settings, config, angle: 'front' }),
        generatePreview({ imageBase64: photo, style: activeStyle, settings, config, angle: 'left' }),
        generatePreview({ imageBase64: photo, style: activeStyle, settings, config, angle: 'right' }),
        generatePreview({ imageBase64: photo, style: activeStyle, settings, config, angle: 'back' }),
      ]);

      setAiResults({
        front: front.status === 'fulfilled' ? front.value : false, // false on error
        left:  left.status  === 'fulfilled' ? left.value  : false,
        right: right.status === 'fulfilled' ? right.value : false,
        back:  back.status  === 'fulfilled' ? back.value  : false,
      });

      if (front.status === 'rejected') showToast(`❌ Front error: ${front.reason.message}`);
      else showToast('✅ Image Pack ready!');
      
    } catch (err) {
      showToast(`❌ ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = () => {
    const mainImg = aiResults.front || photo;
    const saved = saveStyle({ ...settings, name: `${activeStyle.name} Try-On`, styleId: activeStyle.id, aiResult: mainImg });
    dispatch({ type: 'ADD_STYLE', payload: saved });
    showToast('💾 Saved to library!');
  };

  const filteredStyles = activeCategory === 'All'
    ? HAIR_STYLES
    : HAIR_STYLES.filter(s => s.category === activeCategory);

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      
      {/* ── Left Sidebar: Style Browser ──────────────────────────── */}
      <div style={{
        width: 300, flexShrink: 0, borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', background: 'var(--surface-1)', overflow: 'hidden',
      }}>
         <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
             <h3 style={{ fontSize: 16, margin: 0, fontWeight: 700 }}>Style Browser</h3>
         </div>
         
         <div style={{ display: 'flex', gap: 8, padding: '12px 16px', overflowX: 'auto', borderBottom: '1px solid var(--border)' }}>
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              style={{
                padding: '6px 14px', borderRadius: 100, fontSize: 12, fontWeight: 600,
                border: activeCategory === cat ? 'none' : '1px solid var(--border)',
                background: activeCategory === cat ? 'linear-gradient(135deg,var(--gold),#b8894e)' : 'var(--surface-2)',
                color: activeCategory === cat ? 'var(--bg-deep)' : 'var(--text-muted)',
                cursor: 'pointer', whiteSpace: 'nowrap',
              }}
            >
              {cat}
            </button>
          ))}
         </div>

         <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignContent: 'start' }}>
             {filteredStyles.map(s => (
                <motion.div 
                    key={s.id} 
                    whileHover={{ scale: 1.02 }}
                    onClick={() => handleStyleSelect(s)}
                    style={{
                        background: activeStyle.id === s.id ? 'var(--gold-dim)' : 'var(--surface-2)',
                        border: `2px solid ${activeStyle.id === s.id ? 'var(--gold)' : 'transparent'}`,
                        borderRadius: 12, cursor: 'pointer', overflow: 'hidden', textAlign: 'center'
                    }}
                >
                    <div style={{ width: '100%', aspectRatio: '1', background: '#111', overflow: 'hidden' }}>
                      <img src={s.thumbnail} alt={s.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ padding: '8px 4px', fontSize: 12, fontWeight: 700 }}>{s.name}</div>
                </motion.div>
             ))}
         </div>
      </div>

      {/* ── Main Area: Image Pack Grid ───────────────────────────── */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        position: 'relative', background: '#08080f', overflowY: 'auto', padding: 24
      }}>
         <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
               <h2 style={{ fontSize: 24, margin: '0 0 4px', fontWeight: 700 }}>AI Image Pack</h2>
               <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>4-Angle Try-On Grid for "{activeStyle.name}"</p>
            </div>
            {!aiConfig.hfToken && !aiConfig.replicateKey && !aiConfig.segmindKey && aiConfig.service !== 'cloudflare' && (
              <div style={{ color: 'var(--gold-light)', fontSize: 12, padding: '8px 12px', border: '1px solid var(--gold)', borderRadius: 8 }}>
                AI Model not configured
              </div>
            )}
         </div>

         <div style={{
             display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', 
             gap: 16, flex: 1, minHeight: 600
         }}>
             {['front', 'left', 'right', 'back'].map(angle => {
                 const resultImg = aiResults[angle];
                 
                 return (
                     <div key={angle} style={{
                         background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: 16,
                         position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'
                     }}>
                         <div style={{
                             position: 'absolute', top: 12, left: 12, background: 'rgba(0,0,0,0.6)', 
                             padding: '4px 10px', borderRadius: 100, fontSize: 11, fontWeight: 700,
                             textTransform: 'uppercase', zIndex: 10
                         }}>
                             {angle}
                         </div>

                         {resultImg ? (
                            <img src={resultImg} alt={angle} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                         ) : resultImg === false ? (
                            <div style={{ color: 'var(--error)' }}>Failed</div>
                         ) : generating ? (
                            <div className="spinner" style={{ width: 30, height: 30, borderWidth: 3 }} />
                         ) : (
                            <img src={photo} alt="base" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.3 }} />
                         )}
                     </div>
                 )
             })}
         </div>

         <div style={{ display: 'flex', gap: 16, marginTop: 24 }}>
            <button
                onClick={generateImagePack}
                disabled={generating}
                style={{
                  background: generating ? 'var(--surface-3)' : 'linear-gradient(135deg,#5588e0,#3366cc)',
                  color: 'var(--cream)', fontSize: 16, fontWeight: 700,
                  padding: '16px 24px', borderRadius: 12, border: 'none', cursor: generating ? 'not-allowed' : 'pointer',
                  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}
              >
                {generating ? 'Generating 4x Pack...' : '✨ Generate Image Pack'}
              </button>

              {(Object.values(aiResults).some(Boolean)) && (
                 <button onClick={handleSave} style={{
                    background: 'var(--surface-2)', border: '1px solid var(--gold)',
                    color: 'var(--gold)', fontSize: 16, fontWeight: 700,
                    padding: '16px 24px', borderRadius: 12, cursor: 'pointer',
                 }}>
                     💾 Save Look
                 </button>
              )}
         </div>
      </div>

      {/* ── Right Panel: Sliders ──────────────────────────── */}
      <div style={{
        width: 300, flexShrink: 0, borderLeft: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', background: 'var(--surface-1)', overflowY: 'auto'
      }}>
         <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
             <h3 style={{ fontSize: 16, margin: 0, fontWeight: 700 }}>Customization</h3>
         </div>

         <div style={{ padding: 20 }}>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 14 }}>
                📏 Length & Volume
              </div>
              <SliderControl label="Length" left="Short" right="Very long"
                min={0.2} max={3} step={0.05} value={settings.topLength}
                onChange={upd('topLength')}
                fmt={v => v<0.6?'S':v<1.2?'M':v<1.8?'L':'XL'}
              />
              <SliderControl label="Volume / Poof" left="Flat" right="Voluminous"
                min={0} max={1} step={0.01} value={settings.volume}
                onChange={upd('volume')} fmt={v => `${Math.round(v*100)}%`}
              />
              <SliderControl label="Texture" left="Straight" right="Curly"
                min={0} max={1} step={0.01} value={settings.curliness}
                onChange={upd('curliness')}
                fmt={v => v<0.3?'Straight':v<0.6?'Wavy':'Curly'}
              />

              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--text-muted)', margin: '24px 0 14px' }}>
                🎨 Hair Color
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8, marginBottom: 16 }}>
                {HAIR_COLORS.map(c => (
                  <button key={c.hex} title={c.name} onClick={() => { upd('hairColor')(c.hex); upd('hairColorName')(c.name); }}
                    style={{
                      aspectRatio: '1', width: '100%', borderRadius: '50%', background: c.hex,
                      border: settings.hairColor === c.hex ? '3px solid var(--cream)' : '3px solid transparent',
                      boxShadow: settings.hairColor === c.hex ? `0 0 0 2px var(--gold)` : 'none',
                      cursor: 'pointer', transform: settings.hairColor === c.hex ? 'scale(1.15)' : 'scale(1)',
                    }}
                  />
                ))}
              </div>
         </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div className="toast" initial={{ opacity:0,y:20 }} animate={{ opacity:1,y:0 }} exit={{ opacity:0,y:20 }}>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════
// MAIN DesignerPage
// ══════════════════════════════════════════════════════════════════
export default function DesignerPage() {
  const [step, setStep]   = useState(1);
  const [photo, setPhoto] = useState(null);

  const steps = [
    { num: 1, label: 'Upload Photo' },
    { num: 2, label: 'Try-On Dashboard' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-base)', overflow: 'hidden' }}>

      {/* ── Header ──────────────────────────────────────────── */}
      <header style={{
        display: 'flex', alignItems: 'center', height: 60, flexShrink: 0,
        padding: '0 24px', borderBottom: '1px solid var(--border)',
        background: 'rgba(10,10,24,0.95)', backdropFilter: 'blur(16px)',
        gap: 16,
      }}>
        <Link to="/" style={{ color: 'var(--text-muted)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 5 }}>
          ← Home
        </Link>
        <div style={{ width: 1, height: 18, background: 'var(--border)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="logo-icon" style={{ width: 28, height: 28, fontSize: 13, borderRadius: 7 }}>✂</div>
          <span style={{ fontSize: 15, fontWeight: 700 }}>HireStyle</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginLeft: 'auto', marginRight: 'auto' }}>
          {steps.map((s, i) => (
            <div key={s.num} style={{ display: 'flex', alignItems: 'center' }}>
              <div
                onClick={() => step > s.num && setStep(s.num)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '4px 12px', borderRadius: 100,
                  background: step === s.num ? 'var(--gold-dim)' : 'none',
                  border: step === s.num ? '1px solid var(--border-glow)' : '1px solid transparent',
                  cursor: step > s.num ? 'pointer' : 'default',
                  transition: 'all 0.2s',
                }}
              >
                <div style={{
                  width: 22, height: 22, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: step > s.num ? 'var(--success)' : step === s.num ? 'var(--gold)' : 'var(--surface-3)',
                  fontSize: 11, fontWeight: 700,
                  color: step >= s.num ? 'var(--bg-deep)' : 'var(--text-muted)',
                }}>
                  {step > s.num ? '✓' : s.num}
                </div>
                <span style={{
                  fontSize: 13, fontWeight: step === s.num ? 700 : 500,
                  color: step === s.num ? 'var(--cream)' : 'var(--text-muted)',
                }}>
                  {s.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div style={{ width: 32, height: 1, background: step > s.num ? 'var(--gold)' : 'var(--border)' }} />
              )}
            </div>
          ))}
        </div>

        <Link to="/admin" style={{ color: 'var(--text-muted)', fontSize: 13, fontWeight: 600, padding: '6px 14px', border: '1px solid var(--border)', borderRadius: 100 }}>
          Admin →
        </Link>
      </header>

      {/* ── Step content ────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          style={{ flex: 1, display: 'flex', overflow: 'hidden' }}
        >
          {step === 1 && <StepUpload onPhotoReady={photo => { setPhoto(photo); setStep(2); }} />}
          {step === 2 && <VirtualTryOn photo={photo} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
