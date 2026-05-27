// components/HairARCanvas.js
// AR webcam view: webcam feed + Canvas 2D hair overlay using MediaPipe (CDN)
import { useEffect, useRef, useCallback } from 'react';
import { drawHairOverlay } from '../utils/hairDrawing';

export default function HairARCanvas({ settings, onStatusChange, active, onFaceMetrics }) {
  const videoRef    = useRef(null);
  const canvasRef   = useRef(null);
  const faceMeshRef = useRef(null);
  const cameraRef   = useRef(null);
  const settingsRef = useRef(settings);      // keep ref so callbacks always see latest
  const animFrameRef = useRef(null);

  // Keep settingsRef in sync every render
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  const stopAll = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (cameraRef.current) { try { cameraRef.current.stop(); } catch(_) {} }
    cameraRef.current = null;
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      videoRef.current.srcObject = null;
    }
    // Clear canvas
    const c = canvasRef.current;
    if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height);
    onStatusChange?.('idle');
  }, [onStatusChange]);

  useEffect(() => {
    if (!active) { stopAll(); return; }

    let cancelled = false;
    onStatusChange?.('loading');

    const init = async () => {
      try {
        // Wait for MediaPipe global to be available (loaded via CDN in index.html)
        let attempts = 0;
        while ((!window.FaceMesh || !window.Camera) && attempts < 30) {
          await new Promise(r => setTimeout(r, 500));
          attempts++;
        }
        if (!window.FaceMesh || !window.Camera) throw new Error('MediaPipe not loaded from CDN');
        if (cancelled) return;

        // ── MediaPipe FaceMesh ────────────────────────────────────
        const faceMesh = new window.FaceMesh({
          locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4/${file}`,
        });
        faceMesh.setOptions({
          maxNumFaces: 1,
          refineLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        faceMesh.onResults((results) => {
          if (cancelled) return;
          const canvas = canvasRef.current;
          const video  = videoRef.current;
          if (!canvas || !video) return;

          // Match canvas size to video
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width  = video.videoWidth  || 640;
            canvas.height = video.videoHeight || 480;
          }

          if (results.multiFaceLandmarks?.length > 0) {
            drawHairOverlay(canvas, results.multiFaceLandmarks[0], settingsRef.current);
            onStatusChange?.('detected');
            onFaceMetrics?.(results.multiFaceLandmarks[0]);
          } else {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            onStatusChange?.('searching');
          }
        });

        faceMeshRef.current = faceMesh;

        // ── MediaPipe Camera util ─────────────────────────────────
        const camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            if (faceMeshRef.current && videoRef.current && !cancelled) {
              await faceMeshRef.current.send({ image: videoRef.current });
            }
          },
          width: 1280,
          height: 720,
        });

        cameraRef.current = camera;
        await camera.start();
        if (!cancelled) onStatusChange?.('searching');

      } catch (err) {
        if (!cancelled) {
          console.error('[HairARCanvas]', err);
          onStatusChange?.('error');
        }
      }
    };

    init();
    return () => { cancelled = true; stopAll(); };
  }, [active, onStatusChange, onFaceMetrics, stopAll]);

  return (
    <div
      style={{
        position: 'relative',
        width:  '100%',
        height: '100%',
        background: '#000',
        overflow: 'hidden',
        borderRadius: 'inherit',
      }}
    >
      {/* Webcam feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: 'scaleX(-1)',   // mirror for selfie view
          display: active ? 'block' : 'none',
        }}
      />

      {/* Hair overlay (Canvas drawn on top) */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          // Canvas is already mirrored in drawing logic
          pointerEvents: 'none',
          display: active ? 'block' : 'none',
        }}
      />

      {/* Placeholder when camera is off */}
      {!active && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            color: 'var(--text-muted)',
            background: 'linear-gradient(160deg, #0d0d1e, #181030)',
          }}
        >
          <div style={{ fontSize: 64, opacity: 0.3 }}>📷</div>
          <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-mid)' }}>Camera is off</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center', maxWidth: 220 }}>
            Enable camera below to see hair styles applied on your face in real time
          </p>
        </div>
      )}
    </div>
  );
}
